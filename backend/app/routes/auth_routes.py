"""
auth_routes.py — Authentication API Endpoints
Handles officer login, registration (admin), and profile retrieval.
"""

from fastapi import APIRouter, HTTPException, status, Depends
from datetime import timedelta
from loguru import logger
from bson import ObjectId

from app.models import OfficerLogin, OfficerCreate, OfficerResponse, TokenResponse, MessageResponse
from app.auth import (
    hash_password, authenticate_officer,
    create_access_token, get_current_officer, get_current_admin
)
from app.database import officers_collection
from app.config import settings

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def officer_to_response(officer: dict) -> OfficerResponse:
    """Convert MongoDB document to OfficerResponse (removes sensitive fields)."""
    return OfficerResponse(
        officer_id=officer["officer_id"],
        name=officer["name"],
        badge_number=officer["badge_number"],
        department=officer["department"],
        role=officer["role"],
        created_at=officer["created_at"],
    )


@router.post("/login", response_model=TokenResponse, summary="Officer Login")
async def login(credentials: OfficerLogin):
    """
    Authenticate a police officer and return JWT access token.

    - **officer_id**: Officer's ID number (e.g., OFF001)
    - **password**: Officer's password
    """
    officer = await authenticate_officer(credentials.officer_id, credentials.password)

    if not officer:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Officer ID or Password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Create JWT token
    access_token = create_access_token(
        data={"sub": officer["officer_id"], "role": officer["role"]},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )

    logger.info(f"Officer {officer['officer_id']} logged in successfully")

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        officer=officer_to_response(officer)
    )


@router.get("/me", response_model=OfficerResponse, summary="Get Current Officer Profile")
async def get_profile(current_officer: dict = Depends(get_current_officer)):
    """Get the currently authenticated officer's profile."""
    return officer_to_response(current_officer)


@router.post("/register", response_model=OfficerResponse, summary="Register New Officer (Admin Only)")
async def register_officer(
    officer_data: OfficerCreate,
    current_admin: dict = Depends(get_current_admin)
):
    """
    Register a new police officer account.
    **Requires Admin authentication.**
    """
    # Check if officer_id already exists
    existing = await officers_collection.find_one({"officer_id": officer_data.officer_id})
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Officer ID '{officer_data.officer_id}' is already registered"
        )

    from datetime import datetime

    # Create officer document for MongoDB
    new_officer = {
        "officer_id": officer_data.officer_id,
        "name": officer_data.name,
        "badge_number": officer_data.badge_number,
        "department": officer_data.department,
        "role": officer_data.role.value,
        "hashed_password": hash_password(officer_data.password),
        "created_at": datetime.utcnow(),
        "created_by": current_admin["officer_id"],
    }

    result = await officers_collection.insert_one(new_officer)
    new_officer["_id"] = result.inserted_id

    logger.info(f"New officer registered: {officer_data.officer_id} by admin {current_admin['officer_id']}")

    return officer_to_response(new_officer)


@router.get("/officers", summary="List All Officers (Admin Only)")
async def list_officers(
    current_admin: dict = Depends(get_current_admin)
):
    """List all registered officers. Admin only."""
    officers = await officers_collection.find(
        {}, {"hashed_password": 0}  # Exclude password field
    ).to_list(length=100)

    return [officer_to_response(o) for o in officers]

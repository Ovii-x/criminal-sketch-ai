"""
auth.py — Authentication & Authorization
Handles:
- Password hashing with bcrypt
- JWT token creation and validation
- Dependency injection for protected routes
"""

from datetime import datetime, timedelta
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from loguru import logger

from app.config import settings
from app.database import officers_collection

# ─────────────────────────────────────────────
# Password Hashing
# ─────────────────────────────────────────────

# bcrypt context — industry standard for password hashing
# Never store plain text passwords!
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain_password: str) -> str:
    """Convert plain text password to bcrypt hash."""
    return pwd_context.hash(plain_password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Check if plain password matches stored hash."""
    return pwd_context.verify(plain_password, hashed_password)


# ─────────────────────────────────────────────
# JWT Token Management
# ─────────────────────────────────────────────

# OAuth2 scheme — extracts Bearer token from Authorization header
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    """
    Create a signed JWT token containing officer info.
    Token expires after ACCESS_TOKEN_EXPIRE_MINUTES (default 8 hours).
    """
    to_encode = data.copy()

    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({"exp": expire})

    # Sign the token with our SECRET_KEY
    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )
    return encoded_jwt


# ─────────────────────────────────────────────
# Route Protection Dependencies
# ─────────────────────────────────────────────

async def get_current_officer(token: str = Depends(oauth2_scheme)) -> dict:
    """
    FastAPI dependency — validates JWT and returns current officer.
    Usage: async def my_route(officer = Depends(get_current_officer))
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired token. Please login again.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        # Decode and verify the JWT signature
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        officer_id: str = payload.get("sub")

        if officer_id is None:
            raise credentials_exception

    except JWTError as e:
        logger.warning(f"JWT decode error: {e}")
        raise credentials_exception

    # Fetch officer from database to ensure account still exists
    officer = await officers_collection.find_one({"officer_id": officer_id})

    if officer is None:
        raise credentials_exception

    return officer


async def get_current_admin(
    current_officer: dict = Depends(get_current_officer)
) -> dict:
    """
    Dependency for admin-only routes.
    Must be called AFTER get_current_officer.
    """
    if current_officer.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required for this action."
        )
    return current_officer


async def authenticate_officer(officer_id: str, password: str) -> Optional[dict]:
    """
    Verify officer credentials.
    Returns officer dict if valid, None if invalid.
    """
    officer = await officers_collection.find_one({"officer_id": officer_id})

    if not officer:
        logger.warning(f"Login attempt with unknown officer_id: {officer_id}")
        return None

    if not verify_password(password, officer["hashed_password"]):
        logger.warning(f"Wrong password for officer: {officer_id}")
        return None

    logger.info(f"Officer {officer_id} authenticated successfully")
    return officer

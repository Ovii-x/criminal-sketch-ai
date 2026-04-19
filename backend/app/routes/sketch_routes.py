"""
sketch_routes.py — Criminal Sketch CRUD API Endpoints
Generate, retrieve, search, and manage criminal sketches.
"""

from fastapi import APIRouter, HTTPException, Depends, Query
from typing import Optional
from datetime import datetime
from bson import ObjectId
from loguru import logger

from app.models import SketchCreate, SketchResponse, SketchListResponse, MessageResponse
from app.auth import get_current_officer, get_current_admin
from app.database import sketches_collection, officers_collection
from app.services.sketch_service import generate_face_sketch

router = APIRouter(prefix="/api/sketch", tags=["Criminal Sketches"])


def doc_to_sketch_response(doc: dict) -> SketchResponse:
    """Convert MongoDB document to SketchResponse schema."""
    from app.models import FacialFeatures
    return SketchResponse(
        id=str(doc["_id"]),
        case_id=doc["case_id"],
        incident_type=doc.get("incident_type"),
        officer_id=doc["officer_id"],
        officer_name=doc["officer_name"],
        features=FacialFeatures(**doc["features"]),
        image_url=doc["image_url"],
        ai_prompt=doc["ai_prompt"],
        additional_notes=doc.get("additional_notes"),
        created_at=doc["created_at"],
        status=doc.get("status", "completed"),
    )


@router.post("/generate", response_model=SketchResponse, summary="Generate New Criminal Sketch")
async def generate_sketch(
    sketch_data: SketchCreate,
    current_officer: dict = Depends(get_current_officer)
):
    """
    Generate a new AI criminal sketch.

    1. Takes case details and facial features
    2. Runs Stable Diffusion to generate realistic face
    3. Saves to database with officer info
    4. Returns sketch with image URL
    """
    logger.info(f"Sketch generation requested by {current_officer['officer_id']} "
                f"for case {sketch_data.case_id}")

    # Generate face image using Stable Diffusion
    try:
        generation_result = await generate_face_sketch(
            features=sketch_data.features,
            case_id=sketch_data.case_id
        )
    except Exception as e:
        logger.error(f"Sketch generation failed: {e}")
        raise HTTPException(
            status_code=500,
            detail=f"AI sketch generation failed. Check server logs. Error: {str(e)}"
        )

    # Save sketch record to MongoDB
    sketch_doc = {
        "case_id": sketch_data.case_id,
        "incident_type": sketch_data.incident_type,
        "officer_id": current_officer["officer_id"],
        "officer_name": current_officer["name"],
        "features": sketch_data.features.dict(),
        "image_url": generation_result["image_url"],
        "image_path": generation_result["image_path"],
        "ai_prompt": generation_result["prompt"],
        "additional_notes": sketch_data.additional_notes,
        "generation_time_seconds": generation_result["generation_time_seconds"],
        "created_at": datetime.utcnow(),
        "status": "completed",
    }

    result = await sketches_collection.insert_one(sketch_doc)
    sketch_doc["_id"] = result.inserted_id

    logger.info(f"✅ Sketch saved to database with ID: {result.inserted_id}")

    return doc_to_sketch_response(sketch_doc)


@router.get("/", response_model=SketchListResponse, summary="List All Sketches")
async def list_sketches(
    page: int = Query(1, ge=1, description="Page number"),
    per_page: int = Query(10, ge=1, le=50, description="Results per page"),
    current_officer: dict = Depends(get_current_officer)
):
    """
    Get paginated list of all criminal sketches.
    Officers see all sketches (for collaborative investigation).
    """
    skip = (page - 1) * per_page

    total = await sketches_collection.count_documents({})
    docs = await sketches_collection.find({}) \
        .sort("created_at", -1) \
        .skip(skip) \
        .limit(per_page) \
        .to_list(length=per_page)

    sketches = [doc_to_sketch_response(doc) for doc in docs]

    return SketchListResponse(
        total=total,
        page=page,
        per_page=per_page,
        sketches=sketches
    )


@router.get("/search", response_model=SketchListResponse, summary="Search Sketches")
async def search_sketches(
    case_id: Optional[str] = Query(None, description="Search by case ID"),
    officer_id: Optional[str] = Query(None, description="Filter by officer ID"),
    date_from: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    date_to: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    incident_type: Optional[str] = Query(None, description="Filter by incident type"),
    page: int = Query(1, ge=1),
    per_page: int = Query(10, ge=1, le=50),
    current_officer: dict = Depends(get_current_officer)
):
    """
    Search criminal sketches by various filters.

    Examples:
    - Search by case: /api/sketch/search?case_id=CASE-2024-001
    - Search by officer: /api/sketch/search?officer_id=OFF001
    - Search by date: /api/sketch/search?date_from=2024-01-01&date_to=2024-12-31
    """
    query = {}

    if case_id:
        # Case-insensitive partial match
        query["case_id"] = {"$regex": case_id, "$options": "i"}

    if officer_id:
        query["officer_id"] = officer_id

    if incident_type:
        query["incident_type"] = {"$regex": incident_type, "$options": "i"}

    if date_from or date_to:
        date_filter = {}
        if date_from:
            try:
                date_filter["$gte"] = datetime.fromisoformat(date_from)
            except ValueError:
                raise HTTPException(400, "Invalid date_from format. Use YYYY-MM-DD")
        if date_to:
            try:
                date_filter["$lte"] = datetime.fromisoformat(date_to + "T23:59:59")
            except ValueError:
                raise HTTPException(400, "Invalid date_to format. Use YYYY-MM-DD")
        query["created_at"] = date_filter

    skip = (page - 1) * per_page
    total = await sketches_collection.count_documents(query)
    docs = await sketches_collection.find(query) \
        .sort("created_at", -1) \
        .skip(skip) \
        .limit(per_page) \
        .to_list(length=per_page)

    return SketchListResponse(
        total=total,
        page=page,
        per_page=per_page,
        sketches=[doc_to_sketch_response(doc) for doc in docs]
    )


@router.get("/{sketch_id}", response_model=SketchResponse, summary="Get Single Sketch")
async def get_sketch(
    sketch_id: str,
    current_officer: dict = Depends(get_current_officer)
):
    """Get a single criminal sketch by its ID."""
    try:
        obj_id = ObjectId(sketch_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid sketch ID format")

    doc = await sketches_collection.find_one({"_id": obj_id})

    if not doc:
        raise HTTPException(status_code=404, detail=f"Sketch {sketch_id} not found")

    return doc_to_sketch_response(doc)


@router.delete("/{sketch_id}", response_model=MessageResponse, summary="Delete Sketch (Admin Only)")
async def delete_sketch(
    sketch_id: str,
    current_admin: dict = Depends(get_current_admin)
):
    """Delete a sketch record. Admin only."""
    try:
        obj_id = ObjectId(sketch_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid sketch ID format")

    result = await sketches_collection.delete_one({"_id": obj_id})

    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Sketch not found")

    logger.info(f"Sketch {sketch_id} deleted by admin {current_admin['officer_id']}")

    return MessageResponse(message=f"Sketch {sketch_id} deleted successfully")

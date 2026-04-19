"""
models.py — Pydantic Data Models (Schemas)
These define the shape of data going IN and OUT of the API.
Pydantic automatically validates types and gives clear error messages.
"""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ─────────────────────────────────────────────
# Enums
# ─────────────────────────────────────────────

class OfficerRole(str, Enum):
    """Police role hierarchy"""
    OFFICER = "officer"
    ADMIN = "admin"
    SUPERVISOR = "supervisor"


class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"
    UNKNOWN = "unknown"


# ─────────────────────────────────────────────
# Authentication Schemas
# ─────────────────────────────────────────────

class OfficerLogin(BaseModel):
    """Data needed to log in"""
    officer_id: str = Field(..., example="OFF001")
    password: str = Field(..., example="officer123")


class OfficerCreate(BaseModel):
    """Data needed to create a new officer account (Admin only)"""
    officer_id: str = Field(..., min_length=3, example="OFF003")
    name: str = Field(..., min_length=2, example="Constable Raj Sharma")
    password: str = Field(..., min_length=8)
    badge_number: str = Field(..., example="MH-2024-789")
    department: str = Field(..., example="Mumbai Crime Branch")
    role: OfficerRole = OfficerRole.OFFICER


class OfficerResponse(BaseModel):
    """Data returned about an officer (password excluded)"""
    officer_id: str
    name: str
    badge_number: str
    department: str
    role: OfficerRole
    created_at: datetime


class TokenResponse(BaseModel):
    """JWT token returned after successful login"""
    access_token: str
    token_type: str = "bearer"
    officer: OfficerResponse


# ─────────────────────────────────────────────
# Facial Feature Schema
# ─────────────────────────────────────────────

class FacialFeatures(BaseModel):
    """
    Structured facial features extracted from voice description.
    All fields are optional because not all may be mentioned.
    """
    age_range: Optional[str] = Field(None, example="35-45")
    gender: Optional[str] = Field(None, example="male")
    skin_tone: Optional[str] = Field(None, example="medium brown")
    face_shape: Optional[str] = Field(None, example="square")
    hair_color: Optional[str] = Field(None, example="black")
    hair_style: Optional[str] = Field(None, example="short cropped")
    eye_color: Optional[str] = Field(None, example="dark brown")
    eye_shape: Optional[str] = Field(None, example="narrow")
    nose_shape: Optional[str] = Field(None, example="broad flat")
    lips: Optional[str] = Field(None, example="thin")
    beard: Optional[str] = Field(None, example="thick black beard")
    mustache: Optional[str] = Field(None, example="none")
    scars: Optional[str] = Field(None, example="scar on left cheek")
    tattoos: Optional[str] = Field(None, example="none")
    glasses: Optional[str] = Field(None, example="wearing glasses")
    build: Optional[str] = Field(None, example="heavy set")
    distinctive_features: Optional[str] = Field(None, example="missing front tooth")
    raw_description: Optional[str] = None  # Original transcribed text


# ─────────────────────────────────────────────
# Sketch Schemas
# ─────────────────────────────────────────────

class SketchCreate(BaseModel):
    """
    Request body to generate a new sketch.
    Officer provides case details + features.
    """
    case_id: str = Field(..., example="CASE-2024-001")
    incident_type: Optional[str] = Field(None, example="Armed Robbery")
    features: FacialFeatures
    additional_notes: Optional[str] = Field(None, example="Suspect seen near railway station")


class SketchResponse(BaseModel):
    """Data returned for a single sketch record"""
    id: str
    case_id: str
    incident_type: Optional[str]
    officer_id: str
    officer_name: str
    features: FacialFeatures
    image_url: str           # URL to access the generated image
    ai_prompt: str           # The prompt that was sent to Stable Diffusion
    additional_notes: Optional[str]
    created_at: datetime
    status: str = "completed"


class SketchListResponse(BaseModel):
    """Paginated list of sketches"""
    total: int
    page: int
    per_page: int
    sketches: List[SketchResponse]


# ─────────────────────────────────────────────
# Voice Processing Schemas
# ─────────────────────────────────────────────

class TranscriptionResponse(BaseModel):
    """Result of converting audio to text"""
    transcript: str
    confidence: Optional[float] = None
    language: str = "en"
    duration_seconds: Optional[float] = None


class FeatureExtractionResponse(BaseModel):
    """Result of extracting features from text"""
    features: FacialFeatures
    extraction_confidence: float   # 0.0 to 1.0
    missing_features: List[str]    # Features not mentioned in description


# ─────────────────────────────────────────────
# General Response
# ─────────────────────────────────────────────

class MessageResponse(BaseModel):
    """Simple success/error message"""
    message: str
    success: bool = True

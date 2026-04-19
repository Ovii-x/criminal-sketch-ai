"""
voice_routes.py — Voice Processing API Endpoints
1. /transcribe  → Upload audio → Get text transcript
2. /extract     → Send text → Get structured facial features
"""

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Form
from loguru import logger

from app.models import TranscriptionResponse, FeatureExtractionResponse
from app.auth import get_current_officer
from app.services.voice_service import transcribe_audio
from app.services.nlp_service import extract_facial_features
from app.config import settings

router = APIRouter(prefix="/api/voice", tags=["Voice Processing"])


@router.post("/transcribe", response_model=TranscriptionResponse, summary="Convert Audio to Text")
async def transcribe(
    audio: UploadFile = File(..., description="Audio file (WAV, MP3, WebM, OGG)"),
    current_officer: dict = Depends(get_current_officer)
):
    """
    Upload audio recording → returns transcribed text.

    Accepts: WAV, MP3, WebM, OGG, M4A
    Max size: 25MB (configurable in .env)
    """
    # Validate file size
    content = await audio.read()
    size_mb = len(content) / (1024 * 1024)

    if size_mb > settings.MAX_AUDIO_SIZE_MB:
        raise HTTPException(
            status_code=400,
            detail=f"Audio file too large ({size_mb:.1f}MB). Max: {settings.MAX_AUDIO_SIZE_MB}MB"
        )

    # Validate file type
    allowed_types = ["audio/wav", "audio/mp3", "audio/mpeg", "audio/webm",
                     "audio/ogg", "audio/m4a", "audio/x-m4a", "application/octet-stream"]

    if audio.content_type and audio.content_type not in allowed_types:
        logger.warning(f"Unusual audio content type: {audio.content_type} — proceeding anyway")

    logger.info(f"Officer {current_officer['officer_id']} uploading audio: "
                f"{audio.filename} ({size_mb:.2f}MB)")

    # Run Whisper transcription
    result = await transcribe_audio(content, audio.filename or "recording.webm")

    return TranscriptionResponse(
        transcript=result["transcript"],
        confidence=result.get("confidence"),
        language=result.get("language", "en"),
        duration_seconds=result.get("duration_seconds"),
    )


@router.post("/extract", response_model=FeatureExtractionResponse, summary="Extract Facial Features from Text")
async def extract_features(
    transcript: str = Form(..., description="Transcribed text description of suspect"),
    current_officer: dict = Depends(get_current_officer)
):
    """
    Send transcribed text → returns structured facial features.

    Parses descriptions like:
    "Male in his 30s with dark skin, short black hair, square jaw..."
    """
    if not transcript.strip():
        raise HTTPException(status_code=400, detail="Transcript cannot be empty")

    if len(transcript) < 10:
        raise HTTPException(
            status_code=400,
            detail="Description too short. Please provide more detail about the suspect."
        )

    logger.info(f"Extracting features for officer {current_officer['officer_id']}")

    result = await extract_facial_features(transcript)

    return FeatureExtractionResponse(
        features=result["features"],
        extraction_confidence=result["extraction_confidence"],
        missing_features=result["missing_features"],
    )


@router.post("/process", summary="Full Pipeline: Audio → Features (Single Step)")
async def full_pipeline(
    audio: UploadFile = File(...),
    current_officer: dict = Depends(get_current_officer)
):
    """
    Convenience endpoint: upload audio → get both transcript AND features in one call.
    """
    content = await audio.read()

    # Step 1: Transcribe
    transcription = await transcribe_audio(content, audio.filename or "recording.webm")

    # Step 2: Extract features
    extraction = await extract_facial_features(transcription["transcript"])

    return {
        "transcription": TranscriptionResponse(
            transcript=transcription["transcript"],
            language=transcription.get("language", "en"),
            duration_seconds=transcription.get("duration_seconds"),
        ),
        "extraction": FeatureExtractionResponse(
            features=extraction["features"],
            extraction_confidence=extraction["extraction_confidence"],
            missing_features=extraction["missing_features"],
        )
    }

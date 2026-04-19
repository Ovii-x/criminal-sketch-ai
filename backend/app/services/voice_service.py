"""
voice_service.py — Speech-to-Text using OpenAI Whisper
Whisper is an open-source ASR model that runs locally (no API key needed).
It transcribes police officer's audio description into text.
"""

import whisper
import tempfile
import os
import time
from loguru import logger
from app.config import settings


# Global model variable — loaded once at startup to avoid reloading
_whisper_model = None


def load_whisper_model():
    """
    Load Whisper model into memory.
    Called once at startup. Models range from 'tiny' (fast) to 'large' (accurate).
    First run will download the model (~140MB for 'base').
    """
    global _whisper_model

    if _whisper_model is not None:
        return _whisper_model

    if settings.MOCK_AI:
        logger.info("MOCK_AI=true — Whisper not loaded (using mock transcription)")
        return None

    logger.info(f"Loading Whisper model: '{settings.WHISPER_MODEL}'...")
    logger.info("First run will download model weights. Please wait...")

    start = time.time()
    _whisper_model = whisper.load_model(settings.WHISPER_MODEL)
    elapsed = time.time() - start

    logger.info(f"✅ Whisper '{settings.WHISPER_MODEL}' loaded in {elapsed:.1f}s")
    return _whisper_model


async def transcribe_audio(audio_bytes: bytes, filename: str) -> dict:
    """
    Convert audio file bytes → transcribed text.

    Args:
        audio_bytes: Raw audio file data (WAV, MP3, WebM, etc.)
        filename: Original filename (for format detection)

    Returns:
        dict with 'transcript', 'language', 'duration_seconds'
    """

    # MOCK MODE — Return fake transcript for development
    if settings.MOCK_AI:
        logger.info("MOCK: Returning mock transcription")
        return {
            "transcript": "The suspect is a male in his mid thirties, around 35 to 40 years old. "
                          "He has a dark brown complexion with a square face shape. "
                          "His hair is black and cut short. He has dark brown eyes and a broad flat nose. "
                          "He has a thick black beard and no mustache. "
                          "There is a visible scar on his left cheek. He appeared to be medium build.",
            "language": "en",
            "duration_seconds": 12.5,
            "confidence": 0.92
        }

    # Load model (uses cached version after first call)
    model = load_whisper_model()

    # Save audio bytes to a temporary file
    # Whisper needs a file path, not bytes
    suffix = os.path.splitext(filename)[1] or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp_file:
        tmp_file.write(audio_bytes)
        tmp_path = tmp_file.name

    try:
        logger.info(f"Transcribing audio file: {filename} ({len(audio_bytes)} bytes)")
        start = time.time()

        # Whisper transcription
        # fp16=False ensures CPU compatibility
        result = model.transcribe(
            tmp_path,
            fp16=False,      # Use float32 for CPU compatibility
            language="en",   # Assume English; remove for auto-detect
            task="transcribe"
        )

        elapsed = time.time() - start
        logger.info(f"✅ Transcription complete in {elapsed:.1f}s")

        return {
            "transcript": result["text"].strip(),
            "language": result.get("language", "en"),
            "duration_seconds": elapsed,
            "confidence": 0.9  # Whisper doesn't expose per-segment confidence easily
        }

    except Exception as e:
        logger.error(f"Whisper transcription failed: {e}")
        raise RuntimeError(f"Speech-to-text failed: {str(e)}")

    finally:
        # Always clean up temporary file
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)

"""
sketch_service.py — AI Face Generation using Stable Diffusion
Converts structured FacialFeatures → realistic human face image.

Pipeline:
1. Build detailed text prompt from features
2. Run Stable Diffusion inference
3. Post-process and save image
4. Return file path / URL

GPU is optional — falls back to CPU automatically (slower).
MOCK_AI mode returns a placeholder image instantly.
"""

import os
import uuid
import time
from pathlib import Path
from loguru import logger
from PIL import Image, ImageDraw, ImageFont
import io
import base64

from app.config import settings
from app.models import FacialFeatures


# Global pipeline variable — loaded once at startup
_sd_pipeline = None


def load_sd_pipeline():
    """
    Load Stable Diffusion pipeline.
    Downloads model on first run (~4GB for SD v1.5).
    Detects GPU automatically.
    """
    global _sd_pipeline

    if _sd_pipeline is not None:
        return _sd_pipeline

    if settings.MOCK_AI:
        logger.info("MOCK_AI=true — Stable Diffusion not loaded")
        return None

    try:
        import torch
        from diffusers import StableDiffusionPipeline

        logger.info(f"Loading Stable Diffusion: {settings.SD_MODEL}")
        logger.info("This will download ~4GB on first run. Please wait...")

        # Detect GPU or fall back to CPU
        device = "cuda" if torch.cuda.is_available() else "cpu"
        torch_dtype = torch.float16 if device == "cuda" else torch.float32

        logger.info(f"Using device: {device.upper()}")
        if device == "cpu":
            logger.warning("CPU mode detected. Image generation may take 2-5 minutes.")

        # Load pipeline
        _sd_pipeline = StableDiffusionPipeline.from_pretrained(
            settings.SD_MODEL,
            torch_dtype=torch_dtype,
            safety_checker=None,       # Disable for police forensic use
            requires_safety_checker=False
        )
        _sd_pipeline = _sd_pipeline.to(device)

        # Enable memory optimization for low-VRAM GPUs
        if device == "cuda":
            _sd_pipeline.enable_attention_slicing()

        logger.info(f"✅ Stable Diffusion loaded on {device.upper()}")
        return _sd_pipeline

    except Exception as e:
        logger.error(f"Failed to load Stable Diffusion: {e}")
        logger.error("Try setting MOCK_AI=true in .env for development")
        raise


def build_sd_prompt(features: FacialFeatures) -> tuple[str, str]:
    """
    Convert FacialFeatures into a detailed Stable Diffusion prompt.
    Returns (positive_prompt, negative_prompt)

    Good prompts are SPECIFIC and use photography/art terminology.
    """
    parts = []

    # Base quality modifiers — critical for realistic output
    parts.append("highly detailed police forensic facial composite sketch")
    parts.append("photorealistic portrait, professional forensic art")
    parts.append("neutral background, front-facing, straight posture")

    # Gender
    if features.gender:
        parts.append(f"{features.gender}")

    # Age
    if features.age_range:
        parts.append(f"{features.age_range} years old")

    # Skin tone
    if features.skin_tone:
        parts.append(f"{features.skin_tone} skin")

    # Face shape
    if features.face_shape:
        parts.append(f"{features.face_shape} face shape")

    # Hair
    hair_desc = []
    if features.hair_style:
        hair_desc.append(features.hair_style)
    if features.hair_color:
        hair_desc.append(features.hair_color)
    if hair_desc:
        parts.append(f"{'  '.join(hair_desc)} hair")

    # Eyes
    eye_desc = []
    if features.eye_shape:
        eye_desc.append(features.eye_shape)
    if features.eye_color:
        eye_desc.append(features.eye_color)
    if eye_desc:
        parts.append(f"{'  '.join(eye_desc)} eyes")

    # Nose
    if features.nose_shape:
        parts.append(f"{features.nose_shape} nose")

    # Facial hair
    if features.beard and features.beard not in ["none", "clean shaved"]:
        parts.append(features.beard)

    # Distinctive features
    if features.scars:
        parts.append(features.scars)
    if features.glasses:
        parts.append(features.glasses)
    if features.distinctive_features:
        parts.append(features.distinctive_features)

    # Style modifiers
    parts.append("sharp focus, 8k resolution, hyperrealistic")
    parts.append("studio lighting, neutral expression, direct eye contact")

    positive_prompt = ", ".join(parts)

    # Negative prompt — what to AVOID in the image
    negative_prompt = (
        "cartoon, anime, painting, illustration, sketch, drawing, unrealistic, "
        "deformed, distorted, ugly, bad anatomy, blurry, low quality, "
        "watermark, signature, text, logo, smiling, happy expression, "
        "sunglasses (unless specified), accessories (unless specified)"
    )

    logger.info(f"Generated prompt: {positive_prompt[:200]}...")
    return positive_prompt, negative_prompt


def _create_mock_image(features: FacialFeatures, case_id: str) -> Image.Image:
    """
    Create a placeholder image for MOCK_AI mode.
    Shows a grey silhouette with features listed as text.
    """
    width, height = settings.IMAGE_WIDTH, settings.IMAGE_HEIGHT
    img = Image.new("RGB", (width, height), color=(45, 45, 60))
    draw = ImageDraw.Draw(img)

    # Draw head silhouette
    head_x, head_y = width // 2, height // 2 - 30
    draw.ellipse([head_x-100, head_y-120, head_x+100, head_y+110], fill=(80, 80, 100))

    # Draw neck and shoulders
    draw.rectangle([head_x-30, head_y+100, head_x+30, head_y+150], fill=(80, 80, 100))
    draw.ellipse([head_x-120, head_y+100, head_x+120, head_y+250], fill=(60, 60, 80))

    # Draw eyes
    draw.ellipse([head_x-50, head_y-30, head_x-20, head_y-10], fill=(30, 30, 40))
    draw.ellipse([head_x+20, head_y-30, head_x+50, head_y-10], fill=(30, 30, 40))

    # Title
    draw.text((10, 10), f"CASE: {case_id}", fill=(200, 200, 60))
    draw.text((10, 35), "AI SKETCH [MOCK MODE]", fill=(180, 60, 60))

    # Features text
    feature_lines = [
        f"Gender: {features.gender or 'Unknown'}",
        f"Age: {features.age_range or 'Unknown'}",
        f"Skin: {features.skin_tone or 'Unknown'}",
        f"Hair: {features.hair_color or 'Unknown'}",
        f"Eyes: {features.eye_color or 'Unknown'}",
        f"Beard: {features.beard or 'None'}",
    ]
    y = height - len(feature_lines) * 22 - 10
    for line in feature_lines:
        draw.text((10, y), line, fill=(220, 220, 220))
        y += 22

    return img


async def generate_face_sketch(features: FacialFeatures, case_id: str) -> dict:
    """
    Main function: FacialFeatures → saved image file.

    Returns:
        dict with 'image_path', 'image_url', 'prompt', 'generation_time'
    """
    # Ensure storage directory exists
    storage_path = Path(settings.SKETCH_STORAGE_PATH)
    storage_path.mkdir(parents=True, exist_ok=True)

    # Generate unique filename
    file_id = str(uuid.uuid4())[:8]
    filename = f"sketch_{case_id.replace('-', '_')}_{file_id}.png"
    file_path = storage_path / filename

    positive_prompt, negative_prompt = build_sd_prompt(features)

    start_time = time.time()

    if settings.MOCK_AI:
        # MOCK MODE — Generate placeholder instantly
        logger.info("MOCK: Generating placeholder sketch image")
        img = _create_mock_image(features, case_id)
        img.save(str(file_path), "PNG")
        generation_time = 0.1

    else:
        # REAL MODE — Run Stable Diffusion
        pipeline = load_sd_pipeline()

        import torch
        logger.info(f"Starting Stable Diffusion inference for case {case_id}...")

        with torch.no_grad():
            result = pipeline(
                prompt=positive_prompt,
                negative_prompt=negative_prompt,
                width=settings.IMAGE_WIDTH,
                height=settings.IMAGE_HEIGHT,
                num_inference_steps=settings.INFERENCE_STEPS,
                guidance_scale=settings.GUIDANCE_SCALE,
                num_images_per_prompt=1,
            )

        image = result.images[0]
        image.save(str(file_path), "PNG")
        generation_time = time.time() - start_time
        logger.info(f"✅ Sketch generated in {generation_time:.1f}s → {filename}")

    return {
        "image_path": str(file_path),
        "image_url": f"/static/sketches/{filename}",
        "prompt": positive_prompt,
        "generation_time_seconds": round(generation_time, 2),
        "filename": filename,
    }

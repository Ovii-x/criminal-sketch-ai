"""
main.py — FastAPI Application Entry Point
Initializes the app, registers routes, configures CORS and static files.

Run with:
    uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
"""

import os
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from loguru import logger

from app.config import settings
from app.database import connect_to_mongo, close_mongo_connection
from app.routes.auth_routes import router as auth_router
from app.routes.voice_routes import router as voice_router
from app.routes.sketch_routes import router as sketch_router


# ─────────────────────────────────────────────
# Logging Setup
# ─────────────────────────────────────────────

# Create logs directory
Path("logs").mkdir(exist_ok=True)

# Configure loguru — logs to console AND file
logger.add(
    "logs/app.log",
    rotation="10 MB",          # Rotate when file exceeds 10MB
    retention="30 days",       # Keep logs for 30 days
    level="INFO",
    format="{time:YYYY-MM-DD HH:mm:ss} | {level} | {module}:{function} | {message}"
)


# ─────────────────────────────────────────────
# Application Lifecycle (Startup / Shutdown)
# ─────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Code here runs at startup (before yield) and shutdown (after yield).
    Used to connect to DB and pre-load AI models.
    """
    logger.info("=" * 60)
    logger.info(f"🚔 {settings.APP_NAME} v{settings.APP_VERSION} Starting...")
    logger.info("=" * 60)

    # Connect to MongoDB
    await connect_to_mongo()

    # Create static file directory for sketch images
    sketch_dir = Path(settings.SKETCH_STORAGE_PATH)
    sketch_dir.mkdir(parents=True, exist_ok=True)
    logger.info(f"Sketch storage: {sketch_dir.resolve()}")

    # Pre-load AI models (optional — done lazily if MOCK_AI=true)
    if not settings.MOCK_AI:
        logger.info("Pre-loading AI models...")
        try:
            from app.services.voice_service import load_whisper_model
            load_whisper_model()
        except Exception as e:
            logger.warning(f"Whisper pre-load failed (will retry on first request): {e}")

        try:
            from app.services.sketch_service import load_sd_pipeline
            load_sd_pipeline()
        except Exception as e:
            logger.warning(f"Stable Diffusion pre-load failed: {e}")
    else:
        logger.info("⚠️  MOCK_AI=true — AI models NOT loaded. Using placeholder responses.")

    logger.info("✅ Server ready!")
    logger.info(f"📖 API Docs: http://localhost:8000/docs")
    logger.info(f"🌐 Frontend: http://localhost:3000")
    logger.info("=" * 60)

    yield  # Server is running

    # Shutdown
    logger.info("Shutting down server...")
    await close_mongo_connection()


# ─────────────────────────────────────────────
# Create FastAPI App
# ─────────────────────────────────────────────

app = FastAPI(
    title="Criminal Sketch AI System",
    description="""
## 🚔 AI Voice-Based Criminal Sketch Generation System

Police officer describes suspect by voice → AI generates realistic facial sketch.

### Features:
- 🎙️ Voice-to-text via OpenAI Whisper
- 🧠 NLP facial feature extraction
- 🖼️ Stable Diffusion realistic face generation
- 🔐 JWT-based police authentication
- 🗄️ MongoDB case management

### Authentication:
Use the `/api/auth/login` endpoint to get a JWT token, then click **Authorize** above.
""",
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs",           # Swagger UI
    redoc_url="/redoc",         # ReDoc alternative
)


# ─────────────────────────────────────────────
# CORS Configuration
# ─────────────────────────────────────────────

# Allow React frontend to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.get_allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─────────────────────────────────────────────
# Static Files (generated sketch images)
# ─────────────────────────────────────────────

# Ensure directory exists before mounting
Path(settings.SKETCH_STORAGE_PATH).mkdir(parents=True, exist_ok=True)

app.mount(
    "/static/sketches",
    StaticFiles(directory=settings.SKETCH_STORAGE_PATH),
    name="sketches"
)


# ─────────────────────────────────────────────
# Register API Routes
# ─────────────────────────────────────────────

app.include_router(auth_router)
app.include_router(voice_router)
app.include_router(sketch_router)


# ─────────────────────────────────────────────
# Health Check
# ─────────────────────────────────────────────

@app.get("/", tags=["Health"])
async def root():
    """Health check endpoint."""
    return {
        "status": "online",
        "system": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "http://localhost:8000/docs",
        "mock_ai": settings.MOCK_AI,
    }


@app.get("/health", tags=["Health"])
async def health_check():
    """Detailed health check for monitoring."""
    from app.database import client
    try:
        await client.admin.command("ping")
        db_status = "connected"
    except Exception:
        db_status = "disconnected"

    return {
        "api": "healthy",
        "database": db_status,
        "mock_ai": settings.MOCK_AI,
        "whisper_model": settings.WHISPER_MODEL,
        "sd_model": settings.SD_MODEL,
    }

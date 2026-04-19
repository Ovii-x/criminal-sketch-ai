"""
database.py — MongoDB Connection Manager
Uses Motor (async MongoDB driver) so FastAPI can handle
database operations without blocking the event loop.
"""

import motor.motor_asyncio
from loguru import logger
from app.config import settings


# Create async MongoDB client
# This single client is reused across all requests (connection pool)
client = motor.motor_asyncio.AsyncIOMotorClient(settings.MONGO_URI)

# Reference to our specific database
db = client[settings.MONGO_DB_NAME]

# Collection references — like tables in SQL
officers_collection = db["officers"]          # Police officer accounts
sketches_collection = db["sketches"]          # Generated criminal sketches
cases_collection = db["cases"]               # Case information


async def connect_to_mongo():
    """
    Called at application startup.
    Creates required indexes for fast searching.
    """
    try:
        # Verify connection by pinging the server
        await client.admin.command("ping")
        logger.info(f"✅ Connected to MongoDB: {settings.MONGO_DB_NAME}")

        # Create indexes for fast queries
        # Unique index on officer_id — like a primary key
        await officers_collection.create_index("officer_id", unique=True)

        # Index for searching sketches by case_id and officer
        await sketches_collection.create_index("case_id")
        await sketches_collection.create_index("officer_id")
        await sketches_collection.create_index("created_at")  # For date-range searches

        logger.info("✅ Database indexes created successfully")

    except Exception as e:
        logger.error(f"❌ MongoDB connection failed: {e}")
        logger.error("Make sure MongoDB is running: mongod --dbpath /data/db")
        raise


async def close_mongo_connection():
    """
    Called at application shutdown.
    Properly closes the connection pool.
    """
    client.close()
    logger.info("MongoDB connection closed")

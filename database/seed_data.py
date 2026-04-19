"""
seed_data.py — Generate Sample Data for Development & Testing
Run this ONCE after setting up MongoDB to populate the database.

Usage:
    cd database
    python seed_data.py

Creates:
    - 3 officer accounts (2 officers + 1 admin)
    - 5 sample sketch records
"""

import asyncio
import sys
import os
from datetime import datetime, timedelta

# Add backend to path so we can import app modules
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from motor.motor_asyncio import AsyncIOMotorClient
from passlib.context import CryptContext

# ─────────────────────────────────────────────
# Configuration
# ─────────────────────────────────────────────

MONGO_URI = "mongodb://localhost:27017"
DB_NAME = "criminal_sketch_db"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


# ─────────────────────────────────────────────
# Sample Data
# ─────────────────────────────────────────────

SAMPLE_OFFICERS = [
    {
        "officer_id": "OFF001",
        "name": "Inspector Arjun Mehta",
        "badge_number": "MH-2024-001",
        "department": "Mumbai Crime Branch",
        "role": "officer",
        "hashed_password": hash_password("officer123"),
        "created_at": datetime.utcnow(),
    },
    {
        "officer_id": "OFF002",
        "name": "Sub-Inspector Priya Sharma",
        "badge_number": "MH-2024-002",
        "department": "Pune CID",
        "role": "officer",
        "hashed_password": hash_password("officer456"),
        "created_at": datetime.utcnow(),
    },
    {
        "officer_id": "ADM001",
        "name": "DCP Rajan Kumar",
        "badge_number": "MH-2024-ADM",
        "department": "Maharashtra Police HQ",
        "role": "admin",
        "hashed_password": hash_password("admin@123"),
        "created_at": datetime.utcnow(),
    },
]

SAMPLE_SKETCHES = [
    {
        "case_id": "CASE-2024-001",
        "incident_type": "Armed Robbery",
        "officer_id": "OFF001",
        "officer_name": "Inspector Arjun Mehta",
        "features": {
            "gender": "male",
            "age_range": "30-40",
            "skin_tone": "medium / wheatish",
            "face_shape": "square",
            "hair_color": "black",
            "hair_style": "short cropped",
            "eye_color": "dark brown",
            "eye_shape": "narrow / small",
            "nose_shape": "broad / flat",
            "beard": "thick beard",
            "mustache": None,
            "scars": "Scar on left cheek",
            "tattoos": None,
            "glasses": None,
            "build": "heavy set",
            "distinctive_features": None,
            "raw_description": "Male suspect in his mid thirties with wheatish skin, "
                               "square face, short black hair, thick beard, scar on left cheek.",
        },
        "image_url": "/static/sketches/sample_sketch_1.png",
        "image_path": "./static/sketches/sample_sketch_1.png",
        "ai_prompt": "photorealistic police forensic sketch, male, 30-40 years old, "
                     "medium/wheatish skin, square face shape, short black hair, "
                     "dark brown narrow eyes, broad flat nose, thick beard, scar on left cheek",
        "additional_notes": "Suspect seen near CST station around 11 PM",
        "generation_time_seconds": 45.2,
        "created_at": datetime.utcnow() - timedelta(days=5),
        "status": "completed",
    },
    {
        "case_id": "CASE-2024-002",
        "incident_type": "Chain Snatching",
        "officer_id": "OFF002",
        "officer_name": "Sub-Inspector Priya Sharma",
        "features": {
            "gender": "male",
            "age_range": "18-25",
            "skin_tone": "dark brown",
            "face_shape": "oval",
            "hair_color": "black",
            "hair_style": "medium length",
            "eye_color": "dark brown",
            "eye_shape": None,
            "nose_shape": "medium",
            "beard": "light / stubble",
            "mustache": None,
            "scars": None,
            "tattoos": None,
            "glasses": None,
            "build": None,
            "distinctive_features": "missing front tooth",
            "raw_description": "Young male around 20, dark skin, medium hair, stubble, "
                               "missing front tooth.",
        },
        "image_url": "/static/sketches/sample_sketch_2.png",
        "image_path": "./static/sketches/sample_sketch_2.png",
        "ai_prompt": "photorealistic police forensic sketch, male, 18-25 years old, "
                     "dark brown skin, oval face, medium black hair, dark brown eyes, "
                     "light stubble, missing front tooth",
        "additional_notes": "Fled on bicycle towards Dadar",
        "generation_time_seconds": 52.7,
        "created_at": datetime.utcnow() - timedelta(days=3),
        "status": "completed",
    },
    {
        "case_id": "CASE-2024-003",
        "incident_type": "Burglary",
        "officer_id": "OFF001",
        "officer_name": "Inspector Arjun Mehta",
        "features": {
            "gender": "male",
            "age_range": "45-55",
            "skin_tone": "fair / light",
            "face_shape": "round",
            "hair_color": "grey / white",
            "hair_style": "short cropped",
            "eye_color": "brown",
            "eye_shape": "deep set",
            "nose_shape": "sharp / pointed",
            "beard": "none",
            "mustache": None,
            "scars": None,
            "tattoos": None,
            "glasses": "wearing glasses",
            "build": None,
            "distinctive_features": None,
            "raw_description": "Older male around 50, fair skin, grey hair, deep set eyes, "
                               "pointed nose, wearing glasses.",
        },
        "image_url": "/static/sketches/sample_sketch_3.png",
        "image_path": "./static/sketches/sample_sketch_3.png",
        "ai_prompt": "photorealistic police forensic sketch, male, 45-55 years old, "
                     "fair light skin, round face, short grey hair, brown deep set eyes, "
                     "sharp pointed nose, wearing glasses",
        "additional_notes": "Entered through back window. Neighbor reported seeing him around 2 AM.",
        "generation_time_seconds": 38.1,
        "created_at": datetime.utcnow() - timedelta(days=1),
        "status": "completed",
    },
    {
        "case_id": "CASE-2024-004",
        "incident_type": "Assault",
        "officer_id": "OFF002",
        "officer_name": "Sub-Inspector Priya Sharma",
        "features": {
            "gender": "male",
            "age_range": "25-35",
            "skin_tone": "medium / wheatish",
            "face_shape": "oblong / rectangular",
            "hair_color": "black",
            "hair_style": "short cropped",
            "eye_color": "dark brown",
            "eye_shape": None,
            "nose_shape": "medium",
            "beard": "goatee",
            "mustache": None,
            "scars": None,
            "tattoos": "tattoo on neck",
            "glasses": None,
            "build": None,
            "distinctive_features": "tattoo on neck",
            "raw_description": "Male late twenties, medium skin, long face, short black hair, "
                               "goatee beard, tattoo visible on neck.",
        },
        "image_url": "/static/sketches/sample_sketch_4.png",
        "image_path": "./static/sketches/sample_sketch_4.png",
        "ai_prompt": "photorealistic police forensic sketch, male, 25-35 years old, "
                     "medium wheatish skin, oblong face, short black hair, dark brown eyes, "
                     "goatee beard, tattoo on neck",
        "additional_notes": None,
        "generation_time_seconds": 49.3,
        "created_at": datetime.utcnow() - timedelta(hours=12),
        "status": "completed",
    },
    {
        "case_id": "CASE-2024-005",
        "incident_type": "Vehicle Theft",
        "officer_id": "OFF001",
        "officer_name": "Inspector Arjun Mehta",
        "features": {
            "gender": "male",
            "age_range": "35-45",
            "skin_tone": "dark brown",
            "face_shape": "diamond",
            "hair_color": "black",
            "hair_style": "bald",
            "eye_color": "dark brown",
            "eye_shape": "large / wide",
            "nose_shape": "broad / flat",
            "beard": "clean shaved",
            "mustache": None,
            "scars": None,
            "tattoos": None,
            "glasses": None,
            "build": None,
            "distinctive_features": None,
            "raw_description": "Bald male around 40, dark skin, diamond face shape, "
                               "large eyes, clean shaved.",
        },
        "image_url": "/static/sketches/sample_sketch_5.png",
        "image_path": "./static/sketches/sample_sketch_5.png",
        "ai_prompt": "photorealistic police forensic sketch, male, 35-45 years old, "
                     "dark brown skin, diamond face, bald, dark brown large eyes, "
                     "broad flat nose, clean shaved",
        "additional_notes": "Seen on CCTV at parking lot entrance",
        "generation_time_seconds": 41.8,
        "created_at": datetime.utcnow() - timedelta(hours=2),
        "status": "completed",
    },
]


# ─────────────────────────────────────────────
# Seed Function
# ─────────────────────────────────────────────

async def seed_database():
    """Main seeding function."""
    print("\n" + "=" * 60)
    print("🚔 Criminal Sketch AI — Database Seeder")
    print("=" * 60)

    client = AsyncIOMotorClient(MONGO_URI)
    db = client[DB_NAME]

    # ── Officers ──
    print("\n📋 Creating officer accounts...")
    officers_col = db["officers"]

    for officer in SAMPLE_OFFICERS:
        existing = await officers_col.find_one({"officer_id": officer["officer_id"]})
        if existing:
            print(f"  ⚠️  Officer {officer['officer_id']} already exists — skipping")
        else:
            await officers_col.insert_one(officer)
            print(f"  ✅ Created: {officer['officer_id']} — {officer['name']} ({officer['role']})")

    # ── Indexes ──
    await officers_col.create_index("officer_id", unique=True)

    # ── Sketches ──
    print("\n🖼️  Creating sample sketch records...")
    sketches_col = db["sketches"]

    for sketch in SAMPLE_SKETCHES:
        existing = await sketches_col.find_one({"case_id": sketch["case_id"]})
        if existing:
            print(f"  ⚠️  Case {sketch['case_id']} already exists — skipping")
        else:
            await sketches_col.insert_one(sketch)
            print(f"  ✅ Created: {sketch['case_id']} — {sketch['incident_type']}")

    await sketches_col.create_index("case_id")
    await sketches_col.create_index("officer_id")
    await sketches_col.create_index("created_at")

    client.close()

    print("\n" + "=" * 60)
    print("✅ Database seeded successfully!")
    print("=" * 60)
    print("\n🔑 LOGIN CREDENTIALS:")
    print("┌─────────────┬──────────────┬──────────────┐")
    print("│ Officer ID  │ Password     │ Role         │")
    print("├─────────────┼──────────────┼──────────────┤")
    print("│ OFF001      │ officer123   │ Officer      │")
    print("│ OFF002      │ officer456   │ Officer      │")
    print("│ ADM001      │ admin@123    │ Admin        │")
    print("└─────────────┴──────────────┴──────────────┘")
    print("\n🌐 Visit: http://localhost:3000\n")


if __name__ == "__main__":
    asyncio.run(seed_database())

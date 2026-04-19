# 🚔 AI Voice-Based Criminal Sketch Generation System
### Final Year IT Project — Law Enforcement Technology

---

## 📋 Project Overview

An intelligent police tool that converts a spoken verbal description of a suspect into a realistic AI-generated facial sketch. Officers log in, describe the suspect by voice, and the system automatically extracts facial features via NLP and generates a photo-realistic face using Stable Diffusion.

**Developed for:** Information Technology Final Year Project  
**Domain:** AI + Law Enforcement Technology  
**Type:** Full-Stack Web Application with AI Integration

---

## 🎯 Core Features

| Feature | Description |
|---|---|
| 🔐 Secure Login | JWT-based police officer authentication |
| 🎙️ Voice Input | Browser microphone → Whisper STT |
| 🧠 NLP Extraction | Extracts age, gender, face shape, eyes, hair, etc. |
| 🖼️ AI Face Generation | Stable Diffusion realistic face rendering |
| 🗄️ Case Database | MongoDB with case ID, officer, timestamp |
| 🔍 Search System | Search by case ID, officer, date range |
| 📥 Download Sketch | Export as PNG |
| 📊 Admin Dashboard | Manage officers and cases |

---

## 🛠️ Tech Stack

```
Backend  : Python 3.10+ | FastAPI | Uvicorn
Frontend : React 18 | Tailwind CSS | Axios
AI       : OpenAI Whisper | spaCy NLP | Stable Diffusion (diffusers)
Database : MongoDB 6.0 | Motor (async driver)
Auth     : JWT (python-jose) | bcrypt
```

---

## 📁 Project Structure

```
criminal-sketch-ai/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # FastAPI entry point
│   │   ├── config.py            # Settings & env vars
│   │   ├── auth.py              # JWT + bcrypt auth
│   │   ├── models.py            # Pydantic schemas
│   │   ├── database.py          # MongoDB connection
│   │   ├── routes/
│   │   │   ├── __init__.py
│   │   │   ├── auth_routes.py   # Login/Register endpoints
│   │   │   ├── sketch_routes.py # Sketch CRUD endpoints
│   │   │   └── voice_routes.py  # Voice processing endpoints
│   │   └── services/
│   │       ├── __init__.py
│   │       ├── voice_service.py # Whisper STT
│   │       ├── nlp_service.py   # spaCy feature extraction
│   │       └── sketch_service.py# Stable Diffusion generation
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── index.js
│   │   ├── App.js
│   │   ├── api/
│   │   │   └── axios.js         # API client config
│   │   ├── context/
│   │   │   └── AuthContext.js   # Auth state management
│   │   ├── pages/
│   │   │   ├── Login.js         # Police login page
│   │   │   ├── Dashboard.js     # Main officer dashboard
│   │   │   ├── NewSketch.js     # Voice + sketch generation
│   │   │   ├── History.js       # Past sketches
│   │   │   └── AdminPanel.js    # Admin management
│   │   └── components/
│   │       ├── Navbar.js
│   │       ├── SketchCard.js
│   │       ├── VoiceRecorder.js
│   │       └── FeatureDisplay.js
│   ├── package.json
│   └── .env.example
├── database/
│   └── seed_data.py             # Sample data generator
├── README.md
└── .gitignore
```

---

## ⚙️ Installation Guide

### Step 1 — Prerequisites

Install the following software:

| Software | Version | Download |
|---|---|---|
| Python | 3.10+ | https://python.org |
| Node.js | 18+ | https://nodejs.org |
| MongoDB | 6.0 | https://mongodb.com/try/download/community |
| Git | Latest | https://git-scm.com |
| VS Code | Latest | https://code.visualstudio.com |

**VS Code Extensions (recommended):**
- Python
- ES7+ React Snippets
- MongoDB for VS Code
- REST Client

---

### Step 2 — Clone / Setup Project

```bash
# If using Git:
git clone <your-repo-url>
cd criminal-sketch-ai

# Or just open the project folder in VS Code
```

---

### Step 3 — Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Download spaCy language model
python -m spacy download en_core_web_sm

# Copy environment file
cp .env.example .env
# Edit .env with your settings
```

**If you have NO GPU (CPU-only mode):**
```bash
# The system auto-detects CPU and uses lightweight generation
# Stable Diffusion will run slower (~2-5 min per image on CPU)
# Consider using the mock mode for development:
# Set MOCK_AI=true in .env for instant placeholder images
```

---

### Step 4 — Frontend Setup

```bash
cd frontend

# Install Node packages
npm install

# Copy environment file
cp .env.example .env
```

---

### Step 5 — Start MongoDB

```bash
# Windows (if installed as service, it auto-starts)
# Or start manually:
mongod --dbpath C:\data\db

# Mac/Linux
sudo systemctl start mongod
# Or:
mongod --dbpath ~/data/db
```

---

### Step 6 — Seed Sample Data

```bash
cd database
python seed_data.py
```

This creates:
- 2 sample officer accounts
- 1 admin account
- 5 sample sketch records

---

### Step 7 — Start Servers

**Terminal 1 — Backend:**
```bash
cd backend
source venv/bin/activate   # or venv\Scripts\activate on Windows
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm start
```

---

## 🌐 Access URLs

| Service | URL |
|---|---|
| Frontend Dashboard | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Documentation | http://localhost:8000/docs |
| MongoDB | mongodb://localhost:27017 |

---

## 🔑 Sample Login Credentials

| Role | Officer ID | Password |
|---|---|---|
| Officer | OFF001 | officer123 |
| Officer | OFF002 | officer456 |
| Admin | ADM001 | admin@123 |

---

## 📖 API Documentation

Visit **http://localhost:8000/docs** for full Swagger UI documentation.

Key endpoints:
```
POST /api/auth/login          - Officer login
POST /api/voice/transcribe    - Upload audio → text
POST /api/voice/extract       - Text → facial features
POST /api/sketch/generate     - Features → AI face image
GET  /api/sketch/             - List all sketches
GET  /api/sketch/{id}         - Get single sketch
GET  /api/sketch/search       - Search sketches
DELETE /api/sketch/{id}       - Delete sketch (admin)
```

---

## 🔮 Future Scope

1. **Face Matching** — Compare generated sketch against criminal database using FaceNet
2. **Mobile App** — React Native version for field officers
3. **Multi-language Voice** — Hindi, Tamil, Marathi support via Whisper multilingual
4. **Cloud Deployment** — AWS/GCP hosting with GPU instances
5. **Age Progression** — Show how suspect may look in 10/20 years
6. **Witness Portal** — Web link for witnesses to describe remotely
7. **Body Sketch** — Full body generation including clothing
8. **Integration** — Connect to national criminal database APIs

---

## 📝 Viva Preparation

**Q: Why FastAPI over Django/Flask?**  
A: FastAPI provides async support (critical for AI model inference), automatic Swagger docs, and Pydantic validation — ideal for AI-heavy microservices.

**Q: Why Whisper for speech recognition?**  
A: OpenAI Whisper is free, open-source, runs offline, supports multiple languages, and achieves near-human accuracy — perfect for police use without internet dependency.

**Q: How does NLP extract features?**  
A: spaCy parses the transcribed text using Named Entity Recognition, dependency parsing, and custom rule-based matching patterns to extract age ranges, colors, shapes, and descriptors.

**Q: Why Stable Diffusion over GAN?**  
A: Stable Diffusion (Latent Diffusion) produces higher fidelity, text-conditioned faces with better feature control. It supports detailed prompts like "40 year old male, square jaw, brown eyes" directly.

**Q: Is this production-ready?**  
A: The architecture is production-grade. For real deployment, add HTTPS, a CDN for images, Redis for caching, and use a dedicated GPU server.

---

## 📦 Deployment Notes

For production deployment:
```bash
# Backend
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker

# Frontend
npm run build
# Serve with Nginx or Vercel

# MongoDB Atlas (cloud)
# Update MONGO_URI in .env
```

---

## 👨‍💻 Developer Notes

- All AI models download automatically on first run (~2-4 GB)
- Set `MOCK_AI=true` in `.env` for development without downloading models
- Logs are stored in `backend/logs/app.log`
- Image files are stored in `backend/static/sketches/`

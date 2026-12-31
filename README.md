# StudySync AI

**AI-Powered Intelligent Study Scheduling & Learning Analytics Platform**

StudySync AI is a full-stack educational productivity web application built with **React + Vite + Tailwind CSS** on the frontend and **Python + FastAPI + SQLAlchemy + Scikit-learn + Pandas** on the backend.

## Features

- **Landing Page & Auth**: Commercial SaaS landing page, student registration & login, JWT authentication, bcrypt password hashing, role-based access control (`student` and `admin`), and secure password recovery.
- **Student Dashboard**: Real-time overview cards, today's schedule, weekly study activity chart, subject-wise performance, learning progress bars, upcoming tasks/exams, and AI recommendations.
- **Subject & Topic Management**: Create/edit/delete subjects with priorities and colors; manage chapters, topics, difficulty, estimated duration, and completion tracking.
- **Intelligent Study Planner**: Priority- and exam-aware automatic timetable generation with conflict detection, daily hour limits, 10-minute focus breaks, and daily/weekly/calendar views.
- **Task & Assignment Management**: Full CRUD with types, priorities, due dates, overdue detection, and status filters.
- **Smart Exam Preparation**: Exam countdowns, syllabus tracking, interactive revision checklists, and one-click pre-exam revision session generation.
- **Academic Performance Analytics**: Record exam marks and view subject averages, monthly trends, strengths, and improvement suggestions.
- **AI Performance Prediction**: Ridge regression score estimation when at least 3 historical records exist, with expected range, confidence level, and transparent disclaimers.
- **AI Learning Gap Detector & Productivity Analyzer**: Detects incomplete difficult topics, weak subjects, missed sessions, and time allocation imbalances.
- **AI Study Assistant**: Conversational assistant powered by Gemini API when `GEMINI_API_KEY` is configured, with a reliable rule-based fallback.
- **Study Goals & Notifications**: Track academic milestones and receive in-app reminders for upcoming exams, tasks, and today's sessions.
- **Administrator Console**: Platform-wide statistics, student account activation/management, and academic category management.

## Local Development Setup

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Swagger API docs are available at `http://localhost:8000/docs`.

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 3. Running Backend Tests

```bash
cd backend
.venv\Scripts\python.exe -m pytest -v
```

## Environment Variables

See `.env.example` for all configuration options:
- `SECRET_KEY`: Strong random secret for JWT signing.
- `DATABASE_URL`: `sqlite:///./studysync.db` for local dev, or `postgresql+psycopg://...` for production.
- `CORS_ORIGINS`: Comma-separated allowed frontend origins.
- `GEMINI_API_KEY`: Optional Google Gemini API key (rule-based fallback works without it).
- `VITE_API_URL`: Frontend API base URL (e.g., `https://your-backend.onrender.com/api/v1`).

## Deployment

- **Frontend (Vercel)**: Deploy `frontend/` with `npm run build` and output directory `dist`. `frontend/vercel.json` handles SPA routing. Set `VITE_API_URL` to your deployed backend URL.
- **Backend (Render)**: Deploy `backend/` using `backend/render.yaml`. Attach a persistent PostgreSQL database and set `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS`, and optional `GEMINI_API_KEY`.


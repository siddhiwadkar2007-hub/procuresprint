# ProcureSprint — Government Innovation & Startup Procurement Platform

ProcureSprint is a full-stack web platform connecting government departments with startups offering innovative solutions through a transparent 6-stage workflow:

**Challenge Identification → AI-based Startup Matching → Expert Evaluation → Controlled Pilot Testing → KPI & Evidence Validation → Scale-up Decision**

## Tech Stack
- **Frontend:** React.js (Vite), React Router, Tailwind CSS, Axios, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js, JWT Authentication, bcryptjs, Multer
- **Database:** MySQL (`procuresprint_db`)
- **AI Matching:** Pure Node.js TF-IDF + Cosine Similarity + Keyword & Category Matching

## Setup & Run Instructions

### 1. MySQL Configuration
Ensure MySQL / MariaDB (e.g., XAMPP MySQL on port `3306`) is running.
Configure `backend/.env` (see `backend/.env.example`):
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=procuresprint_db
JWT_SECRET=your_secret_key
FRONTEND_URL=http://localhost:5173
```

### 2. Install Dependencies & Initialize Database
```bash
# Backend
cd backend
npm install
npm run db:init

# Frontend
cd ../frontend
npm install
```

### 3. Run Development Servers
```bash
# Terminal 1 (Backend API on port 5000)
cd backend
npm run dev

# Terminal 2 (Frontend Vite on port 5173)
cd frontend
npm run dev
```
Open `http://localhost:5173` in your browser.

## Demo Login Credentials
- **Government:** `gov.urban@procuresprint.gov.in` / `GovPass@123` (also `gov.water@procuresprint.gov.in`)
- **Startup:** `founder@traffixai.in` / `Startup@123` (also `founder@aquasense.in`, `founder@docuflow.in`)
- **Expert:** `expert.tech@procuresprint.in` / `Expert@123` (also `expert.infra@procuresprint.in`)
- **Admin (Separate Admin Login):** `admin@procuresprint.gov.in` / `Admin@123`

## Prototype Scope & Governance Notes
- AI matching is advisory decision support only; final startup selection remains with authorized government users and experts.
- Controlled pilots are tracked via structured milestones, startup-submitted evidence, and expert KPI validation (no automated funding or external procurement integration).
- Successful pilot validation supports departmental decisions and does not automatically guarantee a commercial contract.

# FormFlow

FormFlow is a full-stack, Typeform-inspired conversational form-building, conditional workflow, contact management, landing page, and analytics platform built with **Next.js (TypeScript)**, **FastAPI (Python)**, **SQLAlchemy**, **Alembic**, and **SQLite**.

---

## Implemented Platform Modules

### 1. Authentication, Registration, Overview & Dashboard (`/login`, `/overview`, `/`)
- Workspace authentication (`POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`) with per-workspace RBAC (`owner`, `admin`, `editor`, `viewer`) and cross-workspace isolation
- **Forgot Password with 6-digit OTP** (`POST /api/auth/forgot-password`, `POST /api/auth/verify-otp`, `POST /api/auth/reset-password`) with optional SMTP delivery and transparent local `dev_preview` fallback when SMTP is unconfigured
- Executive Overview (`/overview`) and Forms Dashboard (`/`) with real database KPIs, grid/list views, live search, status filter (`All`, `Published`, `Draft`), sorting, rename/duplicate/publish/delete actions, and **Form Assistant** (`POST /api/ai/assist`) using local deterministic domain templates (no paid AI API keys required)

### 2. Three-Panel Form Builder (`/forms/[id]/edit`)
- **Top Navigation & Toolbar**: `Content`, `Workflow`, `Connect`, `Results`, inline title editing with debounced autosave + retry indicator, `Add content`, `Design`, `Preview`, `Settings`, and `Publish` / `Share`
- **Left Panel**: Welcome screen toggle & editor, multi-page management (`Add page`, inline rename, delete page), drag-and-drop question ordering (`@dnd-kit`), duplicate/delete actions, and Endings (`Thank you screen`)
- **Center Canvas**: Themed conversational canvas with inline question title/description editing, brand logo & background image support, and live answer preview
- **Right Panel**: Type switcher, page assignment, required toggle, type-specific settings, conditional logic shortcut, and collaboration notes/comments

### 3. Add Content Modal & 21 Question Types
- **Text**: Short Text, Long Text
- **Choices**: Multiple Choice, Checkboxes, Dropdown, Picture Choice, Yes/No
- **Contact & Numbers**: Email, Phone Number, Website, Address, Number, Date
- **Rating & Ranking**: Rating (star/number), Opinion Scale, Net Promoter Score (NPS), Ranking
- **Structure & Legal**: Legal / Consent, Statement
- **Advanced**: Matrix, File Upload (local disk storage under `backend/uploads/` with extension/MIME allowlist and 5 MB limit)

### 4. Conditional Logic & Visual Workflow Engine (`Workflow` tab)
- Forward-only conditional branching (`equals`, `not_equals`, `contains`, `greater_than`, `less_than`, `is_answered`, `is_empty`)
- Actions: Jump to question, Skip to Thank-You screen, Redirect to URL
- Cycle/backward-jump validation and server-side path evaluation so skipped `required` questions are not rejected on submit

### 5. Design & Customization (`Design` modal)
- Background color, text color, button/accent color, button text color, typography (`Inter`, `Plus Jakarta Sans`, `Lora`, `JetBrains Mono`), font size, alignment, form width, button radius style, brand logo URL, and background image URL

### 6. Public Respondent Experience (`/form/[shareId]`)
- Unauthenticated full-screen conversational experience with optional Welcome screen, progress bar, question numbering, Framer Motion transitions, keyboard shortcuts, Back navigation along visited logic history, client + server validation, file upload, and Thank-You / Redirect ending

### 7. Results, Analytics & CSV Export (`/forms/[id]/results`)
- Total responses, completion rate, accurate UTC-normalized relative timestamps (`Just now`, `5m ago`, etc.), question-wise summaries (including NPS score & promoters/passives/detractors), searchable submissions table, slide-over response detail drawer with prev/next navigation, and RFC-4180 CSV export

### 8. Contacts, Automations, Integrations, Pages, Insights & Team
- **Contacts (`/contacts`)**: Contact & Contact List CRUD, duplicate email protection, search/consent filtering, CSV import & export, and automatic contact sync on form submissions (respecting form `collect_contact` and `consent_required` policies)
- **Automations (`/automations`)**: Triggers (`form_submission`, `contact_created`, `scheduled_time`), multi-step actions (`internal_notification`, `update_contact`, `add_to_list`, `send_webhook`, `delay`), manual run, execution history, and retry support
- **Integrations (`/integrations`)**: Webhooks and Generic REST API with real HTTP delivery/logs; HubSpot and Salesforce with honest `Unconfigured` status when external credentials are absent and encrypted server-side credential storage
- **Landing Pages (`/pages` & `/p/[slug]`)**: Block-based page builder (`Hero`, `Text`, `Image`, `Form Embed`, `CTA`), desktop/mobile preview, and publishable `/p/[slug]` public pages
- **Insights (`/insights`)**: Cross-form database analytics with date window filtering, daily submission trend chart, and form comparison table
- **Team (`/team`)**: Workspace profile and team member directory CRUD

---

## Technology Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, `@dnd-kit/core` + `@dnd-kit/sortable`, Framer Motion, Lucide React, Axios
- **Backend**: Python 3.14, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2, `email-validator`, `python-multipart`, Uvicorn
- **Database**: SQLite (`PRAGMA foreign_keys=ON` for app connections; `PRAGMA foreign_keys=OFF` during Alembic SQLite batch DDL migrations)
- **Testing**: `pytest` + `httpx` (backend), `vitest` + React Testing Library (frontend)

---

## Environment Variables

**Backend (`backend/.env`):**
```env
APP_NAME=FormFlow
DATABASE_URL=sqlite:///./formflow.db
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000"]
ENVIRONMENT=development
UPLOAD_DIR=./uploads
MAX_UPLOAD_BYTES=5242880
CREDENTIAL_SECRET=formflow-local-dev-secret-change-in-prod
RATE_LIMIT_BACKEND=auto
REDIS_URL=
RATE_LIMIT_REDIS_TIMEOUT=0.5
RATE_LIMIT_FAIL_OPEN=true
ALLOW_DESTRUCTIVE_MIGRATIONS=0
AI_PROVIDER_API_KEY=
AI_PROVIDER_NAME=
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=
SMTP_USE_TLS=true
```

**Frontend (`frontend/.env.local`):**
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

---

## Setup, Migrations, Seed & Tests

### Backend
```powershell
cd backend
.venv\Scripts\alembic.exe upgrade head
.venv\Scripts\python.exe -m app.seed
.venv\Scripts\uvicorn.exe main:app --reload --port 8000
```

### Frontend
```powershell
cd frontend
npm install
npm run dev
```
> **Note:** Development runs with isolated `.next-dev/` output (`next dev --turbopack`) and a single-instance PID lock ([scripts/dev.mjs](frontend/scripts/dev.mjs)) so concurrent `npm run build` (`.next/`) never collides with `npm run dev`. Use `npm run dev:webpack` if you need webpack dev mode explicitly.

### Verification Commands
```powershell
# Backend tests
cd backend; .venv\Scripts\pytest.exe -v

# Frontend typecheck, tests, and production build
cd frontend; npm run typecheck; npm test; npm run build
```

---

## Production Deployment Architecture

- **Frontend (`frontend/`)**: Deployed on **Vercel** (`Root Directory: frontend`), configured via `NEXT_PUBLIC_API_URL=https://<backend-host>/api` and [frontend/vercel.json](frontend/vercel.json).
- **Backend (`backend/`)**: Deployed on **Render** using [render.yaml](render.yaml) (or any Python ASGI host using [backend/Procfile](backend/Procfile)) with managed PostgreSQL (`postgres://`/`postgresql://` URLs automatically normalized to `postgresql+psycopg://`), Alembic migrations (`alembic upgrade head`), and idempotent seeding (`python -m app.seed`).
- **Production Environment Templates**: See [backend/.env.production.example](backend/.env.production.example) and [frontend/.env.production.example](frontend/.env.production.example).

### Production Notes & Limitations
- Setting `ENVIRONMENT=production` automatically enables `Secure` and `SameSite=None` cookies for cross-origin Vercel/Render HTTPS requests, alongside bearer-token auth for Safari/third-party-cookie-restricted browsers and authenticated CSV downloads.
- Setting `TRUSTED_HOSTS` enables FastAPI `TrustedHostMiddleware`.
- Free-tier Render web services spin down after inactivity (cold-start latency ~30–50s) and use ephemeral container disk for uploaded files (`UPLOAD_DIR=/tmp/formflow-uploads`) unless external object storage is mounted.
- External HubSpot CRM, Salesforce, and SMTP providers remain `Unconfigured` until live credentials are added in environment/integration settings.

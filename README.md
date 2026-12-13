<div align="center">

# FormFlow

**Conversational form builder, spatial 3D showcase, workflow engine, and analytics workspace.**

[![Live App](https://img.shields.io/badge/Live_App-Vercel-111111?style=flat-square&logo=vercel&logoColor=white)](https://formflow-studio-tau.vercel.app)
[![Backend API](https://img.shields.io/badge/API-Render_FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)](https://formflow-api-mtd9.onrender.com/api/health)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs&logoColor=white)](#technology-stack)
[![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)](#technology-stack)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python_3.12-05998B?style=flat-square&logo=python&logoColor=white)](#technology-stack)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL_%2B_SQLite-SQLAlchemy_2.0-336791?style=flat-square&logo=postgresql&logoColor=white)](#database-schema)

<br />

<a href="https://formflow-studio-tau.vercel.app">Live Application</a>
&nbsp;&middot;&nbsp;
<a href="https://formflow-studio-tau.vercel.app/form/custfeed">Public Demo Form</a>
&nbsp;&middot;&nbsp;
<a href="https://formflow-api-mtd9.onrender.com/api/health">API Health</a>
&nbsp;&middot;&nbsp;
<a href="#local-setup">Local Setup</a>
&nbsp;&middot;&nbsp;
<a href="#api-reference">API Reference</a>

</div>

---

FormFlow is a full-stack, Typeform-inspired conversational form platform built with **Next.js 15**, **React Three Fiber / WebGL**, **FastAPI**, and **SQLAlchemy + Alembic**. It pairs a spatial 3D architectural landing experience with a persistent three-panel form builder, branching workflow engine, unauthenticated conversational respondent player, real-time analytics with formula-safe CSV export, CRM/webhook integrations, event-idempotent automations, and workspace/team authentication.

---

## Visual Showcase

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/landing-hero.png">
        <img src="docs/screenshots/landing-hero.png" alt="FormFlow 3D editorial landing hero" />
      </a>
      <p align="center"><sub><strong>Spatial Landing &amp; GLSL Hero</strong> — Pointer-reactive topographic WebGL field and typographic entrance (<code>/</code>).</sub></p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/landing-atlas.png">
        <img src="docs/screenshots/landing-atlas.png" alt="FormFlow 3D Architectural Atlas" />
      </a>
      <p align="center"><sub><strong>Architectural Atlas</strong> — Interactive 3D orbital stage linking Create, Experience, Connect, and Understand.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/dashboard.png">
        <img src="docs/screenshots/dashboard.png" alt="FormFlow workspace dashboard" />
      </a>
      <p align="center"><sub><strong>Workspace Dashboard</strong> — Live response counts, status filtering, sorting, grid/list views, duplicate &amp; rename (<code>/dashboard</code>).</sub></p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/builder.png">
        <img src="docs/screenshots/builder.png" alt="FormFlow three-panel form builder" />
      </a>
      <p align="center"><sub><strong>Three-Panel Form Builder</strong> — Drag-and-drop question ordering, live stage preview, theme tokens, and debounced autosave (<code>/forms/[id]/edit</code>).</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/workflow.png">
        <img src="docs/screenshots/workflow.png" alt="FormFlow conditional branching workflow editor" />
      </a>
      <p align="center"><sub><strong>Branching Workflow Canvas</strong> — Multi-rule conditional jumps, end-screen routing, and URL redirects with cycle prevention.</sub></p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/respondent.png">
        <img src="docs/screenshots/respondent.png" alt="FormFlow conversational public form player" />
      </a>
      <p align="center"><sub><strong>Public Respondent Experience</strong> — Keyboard-first single-question stage, file uploads, and idempotent submission (<code>/form/[shareId]</code>).</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/results.png">
        <img src="docs/screenshots/results.png" alt="FormFlow results and analytics console" />
      </a>
      <p align="center"><sub><strong>Results &amp; Analytics</strong> — Completion metrics, per-question distributions, individual inspection, and sanitized CSV export (<code>/forms/[id]/results</code>).</sub></p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/landing-demo.png">
        <img src="docs/screenshots/landing-demo.png" alt="FormFlow embedded landing page form demo" />
      </a>
      <p align="center"><sub><strong>Interactive Demo &amp; Landing Pages</strong> — Live embedded respondent flow and publishable hosted pages (<code>/p/[slug]</code>).</sub></p>
    </td>
  </tr>
</table>

---

## Core Capabilities

| Module | What is Implemented | Route(s) |
|---|---|---|
| **3D Editorial Showcase** | Custom WebGL / GLSL contour stage, scroll-driven blueprint assembly, interactive 4-destination orbital Atlas, and live interactive form preview. | `/` |
| **Workspace & Overview** | Workspace telemetry cards, recent activity charts, form search, status filters, sorting, grid/list toggle, rename, duplicate, publish/unpublish, and delete confirmation. | `/overview`, `/dashboard`, `/insights` |
| **Three-Panel Form Builder** | Drag-and-drop question reordering (`@dnd-kit`), multi-page support, Welcome & Thank You configuration, design theme customization, comments, live preview, and debounced autosave. | `/forms/[id]/edit` |
| **21 Question Types** | `short_text`, `long_text`, `multiple_choice`, `dropdown`, `email`, `number`, `yes_no`, `rating`, `phone`, `website`, `date`, `opinion_scale`, `nps`, `checkbox`, `picture_choice`, `legal`, `statement`, `file_upload`, `address`, `ranking`, and `matrix`. | Builder & `/form/[shareId]` |
| **Conditional Logic** | Rule evaluation across `equals`, `not_equals`, `contains`, `greater_than`, `less_than`, `is_answered`, and `is_empty` targeting `jump_to_question`, `skip_to_end`, or `redirect_url`. | Workflow tab & `/form/[shareId]` |
| **Public Respondent Stage** | Zero-auth responsive player with keyboard navigation, client/server validation, bounded file uploads, duplicate submission prevention via `client_submission_id`, and custom themes. | `/form/[shareId]` |
| **Results & CSV Export** | Response counts, completion rate, per-question answer breakdown, response detail drawer, and CWE-1236 formula-safe CSV export. | `/forms/[id]/results` |
| **Contacts & Lists** | Workspace contact directory, list segmentation, CSV import/export, and automatic synchronization from form submissions. | `/contacts` |
| **Automations Engine** | Triggered and manual multi-step workflows with partial-unique `trigger_event_id` idempotency, execution logs, and retry handling. | `/automations` |
| **Integrations** | Outbound HTTP webhooks / generic REST endpoints with SSRF validation, retry backoff, delivery logs, AEAD-sealed credentials, and truthful `Unconfigured` states for HubSpot/Salesforce/SMTP until credentials are supplied. | `/integrations` |
| **Hosted Landing Pages** | Publishable landing pages (`/p/[slug]`) with configurable blocks and sanitized URL validation. | `/pages`, `/p/[slug]` |
| **Auth, OTP & Team** | Registration, login/logout (`HttpOnly` session cookies + Bearer fallback), 6-digit OTP password reset, profile updates, workspace settings, and role-based member management (`owner`, `admin`, `editor`, `viewer`). | `/login`, `/team` |

---

## Architecture Overview

```mermaid
flowchart TD
    U["Browser Client (Creator & Respondent)"] --> FE["Next.js 15 App Router + React 19 + R3F WebGL (Vercel)"]
    FE -->|REST JSON / Multipart + Cookies or Bearer Token| API["FastAPI 2.0 Router Layer (/api)"]
    API --> SEC["Auth & Security Layer (PBKDF2, Sessions, SSRF, AEAD, Rate Limiter)"]
    SEC --> SVC["Domain Services (Forms, Questions, Logic, Responses, Automations, Integrations, Auth)"]
    SVC --> REPO["Repositories & SQLAlchemy 2.0 ORM"]
    REPO --> DB[("PostgreSQL in Production / SQLite in Local Dev")]
    SEC -->|"auto or redis backend"| REDIS[("Optional Redis RESP2 Sliding Window")]
    SVC -->|Validated Outbound HTTP| HOOK["Webhooks & External REST Endpoints"]
    API -->|Local / Ephemeral Storage| FS["UPLOAD_DIR File Store"]
```

Backend execution follows a strict layered split (`api -> services -> repositories -> models`) in `backend/app/`, keeping HTTP parsing, validation, business transactions, and SQL queries cleanly separated.

---

## Technology Stack

| Layer | Technologies | Notes |
|---|---|---|
| **Frontend Framework** | Next.js `15`, React `19`, TypeScript `5.8`, Tailwind CSS `4` | App Router across 14 pages (`frontend/app/`) |
| **3D & Motion** | Three.js `0.187`, `@react-three/fiber`, `@react-three/drei`, Framer Motion `12`, GSAP `3.15` | Graceful fallback when WebGL is unavailable |
| **UI & Interactions** | `@dnd-kit/core`, `@dnd-kit/sortable`, `lucide-react`, `axios` | Custom Swiss-editorial token system (`lib/tokens.ts`) |
| **Backend API** | Python `3.12`, FastAPI `>=0.115`, Pydantic `>=2.9`, pydantic-settings, Uvicorn | Modular routers mounted under `/api` |
| **Persistence & Migrations** | SQLAlchemy `>=2.0.35`, Alembic `>=1.13.3`, `psycopg[binary]` | 5 versioned migrations; SQLite dev & PostgreSQL prod |
| **Testing & Quality** | `pytest`, `httpx`, Vitest `3`, Testing Library, Playwright `1.66`, ESLint, `tsc` | Backend API/concurrency specs + frontend unit + E2E |

---

## Repository Structure

```text
FormFlow/
├── backend/
│   ├── alembic/
│   │   └── versions/                 # 5 sequential schema & idempotency migrations
│   ├── app/
│   │   ├── api/                      # auth, forms, questions, public, results, uploads, contacts, automations, integrations, pages, workspace
│   │   ├── core/                     # config, database, security, rate_limit, alembic_safety, exceptions, types
│   │   ├── models/                   # 10 SQLAlchemy model modules (22 tables)
│   │   ├── repositories/             # form, question, and response query repositories
│   │   ├── schemas/                  # Pydantic v2 request/response contracts
│   │   ├── services/                 # Domain, logic, validation, auth, AI assist, and integration services
│   │   └── seed.py                   # Idempotent demo workspace and sample form seeder
│   ├── tests/                        # pytest API, platform, concurrency, security, and migration safety tests
│   ├── main.py                       # FastAPI entrypoint, CORS/TrustedHost middleware, /api/health
│   ├── Procfile                      # Web process start command
│   └── requirements.txt
├── frontend/
│   ├── app/                          # Next.js 15 App Router pages (14 routes)
│   ├── components/
│   │   ├── auth/                     # Auth context & session state
│   │   ├── builder/                  # 3-panel builder, AddContentModal, DesignModal, WorkflowEditor, ShareModal, AIAssistModal
│   │   ├── common/                   # ToastProvider, ConfirmDialog, MagneticButton, GlassPanel, TransitionManager
│   │   ├── dashboard/                # DashboardClient, FormCard, CreateFormModal, RenameFormModal
│   │   ├── landing/                  # LandingUniverseClient, ThreeWorldStages, InteractiveFormDemo
│   │   ├── layout/                   # WorkspaceShell & WorkspaceSidebar
│   │   ├── questions/                # Shared renderer for all 21 question types
│   │   ├── respondent/               # ConversationalFormPlayer
│   │   ├── results/                  # ResultsClient (charts, table, modal, CSV export)
│   │   ├── three/                    # SceneCanvas, CameraController, InteractiveWorld, ParticleField, ScrollScene
│   │   └── ui/                       # Button, Card, Input, Badge, MetricCard, EmptyState, Skeleton
│   ├── e2e/                          # Playwright end-to-end specifications
│   ├── lib/                          # API client, validation, logic engine, questionTypes registry, formatting
│   ├── scripts/                      # Dev cleanup/startup and isolated E2E test runner
│   ├── services/                     # authService, formsService, platformService
│   ├── types/                        # Shared TypeScript interfaces
│   └── __tests__/                    # Vitest component & logic tests
├── docs/screenshots/                 # Verified application screenshots used in this README
├── reports/                          # Engineering audit, reliability, acceptance, and deployment reports
├── render.yaml                       # Render Web Service + free PostgreSQL blueprint
└── README.md
```

---

## Local Setup

### Prerequisites

- **Python** `3.12+` (with `venv`)
- **Node.js** `20+` and **npm**
- **Git**

### 1. Clone the repository

```bash
git clone https://github.com/vanshrana2006/FormFlow.git
cd FormFlow
```

### 2. Start the Backend (FastAPI + SQLite)

**Windows (PowerShell):**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
alembic upgrade head
python -m app.seed
uvicorn main:app --reload --port 8000
```

**macOS / Linux:**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
alembic upgrade head
python -m app.seed
uvicorn main:app --reload --port 8000
```

Verify the backend health check at `http://localhost:8000/api/health` (`{"status":"ok","app":"FormFlow"}`). Interactive OpenAPI documentation is available at `http://localhost:8000/docs`.

### 3. Start the Frontend (Next.js 15)

In a separate terminal from the repository root:

```bash
cd frontend
npm install
```

Create `.env.local` from the example:

- PowerShell: `Copy-Item .env.example .env.local`
- macOS / Linux: `cp .env.example .env.local`

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000`. The seeded workspace loads immediately, and sign-in/registration flows can be accessed at `http://localhost:3000/login`.

---

## Environment Variables

<details>
<summary><strong>Backend (<code>backend/.env</code>) and Frontend (<code>frontend/.env.local</code>) Reference</strong></summary>

#### Backend (`backend/app/core/config.py`)

| Variable | Default / Example | Description |
|---|---|---|
| `APP_NAME` | `FormFlow` | Application identifier |
| `ENVIRONMENT` | `development` / `production` | Controls strict SSRF private-IP blocking & host guards |
| `DATABASE_URL` | `sqlite:///./formflow.db` | SQLAlchemy URL (`postgres://` / `postgresql://` normalized to `postgresql+psycopg://`) |
| `SECRET_KEY` | `<random-64-char-hex>` | Master fallback secret for signing & credential sealing |
| `CREDENTIAL_SECRET` | `<random-64-char-hex>` | Dedicated key used by `seal_secret` / `unseal_secret` when set |
| `FRONTEND_URL` | `http://localhost:3000` | Allowed frontend origin appended to CORS list |
| `BACKEND_URL` | `http://localhost:8000` | Canonical backend base URL |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated origins (also accepts legacy `CORS_ORIGINS`) |
| `TRUSTED_HOSTS` | `` | Optional comma-separated hosts enabling `TrustedHostMiddleware` |
| `COOKIE_SECURE` | `false` (dev) / `true` (prod) | Sets `Secure` attribute on `HttpOnly` session cookies |
| `COOKIE_SAMESITE` | `lax` (dev) / `none` (prod) | Cross-site cookie mode (`none` required for Vercel + Render cross-origin cookies) |
| `UPLOAD_DIR` | `./uploads` (dev) / `/tmp/formflow-uploads` (prod) | Directory for uploaded respondent assets |
| `MAX_UPLOAD_BYTES` | `5242880` | Maximum per-file upload size in bytes (`5 MB`) |
| `RATE_LIMIT_BACKEND` | `auto` | Rate-limit store mode (`auto`, `memory`, `redis`) |
| `REDIS_URL` | `` | Optional Redis connection URL for multi-worker sliding-window limits |
| `RATE_LIMIT_REDIS_TIMEOUT` | `0.5` | Redis socket timeout in seconds |
| `RATE_LIMIT_FAIL_OPEN` | `true` | Falls back safely when Redis is unreachable if enabled |
| `ALLOW_DESTRUCTIVE_MIGRATIONS` | `0` | Safety guard checked by `alembic_safety.py` for protected DB targets |
| `AI_PROVIDER_API_KEY` | `` | Optional key for external AI assist (not required for core features) |
| `AI_PROVIDER_NAME` | `local` | AI service provider identifier (`local` deterministic templates by default) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_USE_TLS` | Optional | Optional SMTP settings for OTP password-reset emails & SMTP integrations |

#### Frontend (`frontend/.env.local`)

| Variable | Default / Example | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api` | Base URL for all backend REST requests |

</details>

---

## Database Schema

FormFlow manages **22 relational tables** across **5 Alembic migrations** (head revision: `d4e8b2c1a9f0`). All models reside in `backend/app/models/`.

```mermaid
erDiagram
    WORKSPACES ||--o{ WORKSPACE_MEMBERS : has
    USERS ||--o{ USER_SESSIONS : owns
    WORKSPACES ||--o{ USER_SESSIONS : scopes
    USERS ||--o{ PASSWORD_RESET_OTPS : requests
    USERS ||--o{ WORKSPACE_MEMBERS : maps_to

    WORKSPACES ||--o{ FORMS : contains
    FORMS ||--o{ FORM_PAGES : has
    FORMS ||--o{ QUESTIONS : defines
    FORM_PAGES ||--o{ QUESTIONS : groups
    QUESTIONS ||--o{ QUESTION_OPTIONS : offers
    FORMS ||--o{ LOGIC_RULES : routes
    QUESTIONS ||--o{ LOGIC_RULES : triggers
    FORMS ||--o{ FORM_COMMENTS : annotates
    QUESTIONS ||--o{ FORM_COMMENTS : references

    FORMS ||--o{ RESPONSES : collects
    RESPONSES ||--o{ ANSWERS : stores
    QUESTIONS ||--o{ ANSWERS : answered_by
    FORMS ||--o{ UPLOADED_ASSETS : owns

    WORKSPACES ||--o{ CONTACTS : manages
    FORMS ||--o{ CONTACTS : sources
    WORKSPACES ||--o{ CONTACT_LISTS : segments
    CONTACT_LISTS ||--o{ CONTACT_LIST_MEMBERS : includes
    CONTACTS ||--o{ CONTACT_LIST_MEMBERS : joins

    WORKSPACES ||--o{ AUTOMATIONS : configures
    AUTOMATIONS ||--o{ AUTOMATION_EXECUTIONS : logs

    WORKSPACES ||--o{ INTEGRATIONS : connects
    INTEGRATIONS ||--o{ INTEGRATION_LOGS : records

    WORKSPACES ||--o{ LANDING_PAGES : hosts
```

Notable database invariants:
- `responses` enforces a unique constraint `uq_responses_form_client_sub` on `(form_id, client_submission_id)` to stop duplicate submissions.
- `answers` enforces `uq_answers_response_question` on `(response_id, question_id)`.
- `automation_executions` uses a partial unique index `uq_auto_exec_event_attempt` on `(automation_id, trigger_event_id, attempts)` (`WHERE trigger_event_id IS NOT NULL`) for concurrent submission idempotency while preserving manual runs.

---

## API Reference

All routers are mounted under `/api` in `backend/main.py`. Protected endpoints require an active `HttpOnly` session cookie or `Authorization: Bearer <token>` header; workspace editors and owners guard write operations via `require_editor` / `require_owner`.

<details>
<summary><strong>Complete Endpoint Inventory (by FastAPI router)</strong></summary>

| Router | Method & Path | Purpose |
|---|---|---|
| **Health** | `GET /api/health` | Service liveness probe (`{"status":"ok","app":"FormFlow"}`) |
| **Auth** | `POST /api/auth/register` &middot; `POST /api/auth/login` &middot; `POST /api/auth/logout` &middot; `GET /api/auth/me` | Account registration, login, session revocation, and current actor context |
| **Auth / OTP** | `POST /api/auth/forgot-password` &middot; `POST /api/auth/verify-otp` &middot; `POST /api/auth/reset-password` | Salted SHA-256 6-digit OTP issuance, verification, and password reset |
| **Account** | `PATCH /api/auth/profile` &middot; `POST /api/auth/change-password` | Profile update and authenticated password rotation |
| **Forms** | `GET /api/forms` &middot; `POST /api/forms` &middot; `GET /api/forms/{form_id}` &middot; `PATCH /api/forms/{form_id}` &middot; `DELETE /api/forms/{form_id}` | Form CRUD with search/status filtering |
| **Form Lifecycle** | `POST /api/forms/{form_id}/duplicate` &middot; `POST /api/forms/{form_id}/publish` &middot; `POST /api/forms/{form_id}/unpublish` | Clone form graph, generate `share_id`, toggle publication |
| **Pages / Logic / Comments** | `POST/PATCH/DELETE /api/forms/{form_id}/pages[/{page_id}]` &middot; `.../logic-rules[/{rule_id}]` &middot; `.../comments[/{comment_id}]` &middot; `PATCH .../comments/{comment_id}/resolve` | Multi-page layout, conditional branching rules, and builder review notes |
| **Questions** | `POST /api/forms/{form_id}/questions` &middot; `PATCH /api/questions/{question_id}` &middot; `DELETE /api/questions/{question_id}` &middot; `PUT /api/forms/{form_id}/questions/reorder` | Question CRUD, option updates, settings sanitization, and drag-and-drop position persistence |
| **Public Respondent** | `GET /api/public/forms/{share_id}` &middot; `POST /api/public/forms/{share_id}/responses` &middot; `POST /api/public/forms/{share_id}/upload` | Unauthenticated published form loading, bounded file upload, and validated response submission |
| **Results & Analytics** | `GET /api/forms/{form_id}/responses` &middot; `GET /api/forms/{form_id}/responses/export` &middot; `GET /api/forms/{form_id}/responses/{response_id}` &middot; `GET /api/forms/{form_id}/analytics` | Response listing, detail inspection, aggregated distributions, and CWE-1236-safe CSV export |
| **Uploads** | `POST /api/uploads` &middot; `GET /api/uploads/{asset_id}` | Authenticated builder uploads and safe path-contained asset serving |
| **Contacts** | `GET/POST /api/contacts` &middot; `GET/PATCH/DELETE /api/contacts/{contact_id}` &middot; `GET /api/contacts/export` &middot; `POST /api/contacts/import` &middot; `GET/POST/PATCH/DELETE /api/contacts/lists[/{list_id}]` | Contact CRM, segmentation lists, CSV import, and sanitized export |
| **Automations** | `GET/POST /api/automations` &middot; `PATCH/DELETE /api/automations/{automation_id}` &middot; `POST /api/automations/{automation_id}/run` &middot; `GET /api/automations/{automation_id}/executions` &middot; `POST /api/automation-executions/{execution_id}/retry` | Automation rule CRUD, manual execution, event-idempotent execution logs, and retries |
| **Integrations** | `GET /api/integrations` &middot; `PATCH /api/integrations/{integration_id}` &middot; `POST /api/integrations/{integration_id}/test` &middot; `GET /api/integrations/{integration_id}/logs` | Encrypted credential storage, live webhook probe, and delivery logs |
| **Landing Pages** | `GET/POST /api/pages` &middot; `GET/PATCH/DELETE /api/pages/{page_id}` &middot; `GET /api/public/pages/{slug}` | Hosted workspace landing pages and public resolution |
| **Workspace, Insights & AI** | `GET/PATCH /api/workspace` &middot; `GET/POST/PATCH/DELETE /api/workspace/members[/{member_id}]` &middot; `GET /api/insights` &middot; `POST /api/ai/assist` | Workspace settings, RBAC team membership, cross-form insights, and local rule-based form assistant |

</details>

---

## Testing

All suites operate against isolated temporary test databases without modifying `backend/formflow.db`.

### Backend (`pytest`)

```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v     # Windows
# or: pytest -v
```

### Frontend Unit, Lint, Typecheck & Build

```bash
cd frontend
npm run typecheck    # tsc --noEmit
npm run lint         # next lint
npm test             # vitest run
npm run build        # production Next.js build
```

### End-to-End (`Playwright`)

`frontend/scripts/run-e2e.mjs` starts an isolated backend database and runs Playwright across multi-viewport desktop (`1920x1080`, `1440x900`, `1280x800`), tablet (`768x1024`), and mobile (`390x844`, `360x800`) flows:

```bash
cd frontend
npm run test:e2e
```

---

## Production Deployment Architecture

FormFlow is deployed using a split static/edge + stateful API architecture:

- **Frontend (`Vercel` — `formflow-studio`)**:
  - Hosts the Next.js 15 / React 19 application (`frontend/vercel.json`) with `NEXT_PUBLIC_API_URL` targeting the Render API (`https://formflow-api-mtd9.onrender.com/api`).
- **Backend & Database (`Render` — `render.yaml`)**:
  - Runs FastAPI (`uvicorn main:app --host 0.0.0.0 --port $PORT`) after executing `alembic upgrade head && python -m app.seed`.
  - Connects to managed **Render PostgreSQL** (`formflow-db`) with `postgres://` URLs normalized automatically for SQLAlchemy + `psycopg`.
  - Enforces production `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, strict `CORS_ALLOWED_ORIGINS`, `TRUSTED_HOSTS`, and `/tmp/formflow-uploads` upload storage.

---

## Security & Engineering Decisions

- **Authentication & Sessions (`auth_service.py`)**: Passwords use PBKDF2-HMAC-SHA256 (`120,000` iterations) with per-user salts and constant-time digest verification. Sessions are persisted in `user_sessions`, keyed by SHA-256 token digests, and transported via `HttpOnly` cookies with Bearer compatibility. Password reset OTPs store salted SHA-256 hashes with expiry and per-IP/account rate limits.
- **Encrypt-then-MAC Credential Sealing (`security.py`)**: Integration secrets (`v3:`) are sealed using domain-separated encryption and MAC keys (`formflow-enc:` / `formflow-mac:`), 16-byte random nonces, and HMAC-SHA256 verification before decryption (retaining `v1`/`v2` read compatibility).
- **SSRF Defense (`validate_outbound_url`)**: Webhook and REST URLs are restricted to `http`/`https`, reject cloud metadata hosts, decode hex/octal/integer-encoded IPv4 bypasses, and block private/loopback/link-local addresses in production.
- **Distributed-Ready Rate Limiting (`rate_limit.py`)**: Sliding-window limiters protect auth (`auth_login`, `auth_otp`, `auth_ip`) and public submission/upload routes (`public_submit`, `public_upload`). Uses a zero-dependency RESP2 Lua client when `REDIS_URL` is configured (`RATE_LIMIT_BACKEND=auto` or `redis`), falling back gracefully to bounded in-memory sliding windows locally.
- **CSV Formula Injection & Upload Containment**: Spreadsheet exports escape leading `=`, `+`, `@`, `\t`, `\r`, and non-numeric `-` cells (`sanitize_csv_cell`, CWE-1236). Uploads enforce extension + MIME allowlists (`5 MB` cap) and UUID storage paths with traversal checks.
- **Alembic Target Safety (`alembic_safety.py`)**: Preserves explicit caller-supplied `sqlalchemy.url` overrides and guards protected databases against accidental destructive migration operations unless `ALLOW_DESTRUCTIVE_MIGRATIONS=1` is set.

---

## Known Limitations

- **Render Free Cold Starts & Ephemeral Uploads**: Render Free Web Services sleep after ~15 minutes of inactivity (causing ~30–60s wakeup latency on the first cold request), and `/tmp/formflow-uploads` resets across container restarts unless external object storage is connected.
- **External Integrations Require Credentials**: HubSpot CRM, Salesforce, and SMTP email delivery display an explicit `Unconfigured` state until valid credentials/tokens are configured by the workspace owner; custom HTTP webhooks and generic REST integrations operate immediately against reachable URLs.
- **Optional Infrastructure Defaults**: Without `REDIS_URL` configured, rate limiting runs per-process in memory; AI form generation uses deterministic structured templates unless `AI_PROVIDER_API_KEY` is provided.
- **Windows Dev & E2E Tooling**: On Windows, `frontend/scripts/dev.mjs` cleans stale `.next-dev` cache locks before launching webpack dev mode, and Playwright browser automation requires standard host IPC permissions outside restricted sandboxes.

---

## Roadmap

### Implemented
- [x] Spatial 3D WebGL editorial landing page with 4-destination Atlas and interactive embedded form preview
- [x] Full authentication lifecycle (register, login, logout, salted OTP password reset, profile, RBAC workspace members)
- [x] Three-panel Typeform-style builder with 21 question types, drag-and-drop ordering, pages, themes, and autosave
- [x] Visual conditional logic rule editor (`jump_to_question`, `skip_to_end`, `redirect_url`)
- [x] Unauthenticated public form stage with file uploads and duplicate submission protection
- [x] Results analytics console with per-question summaries and formula-safe CSV exports
- [x] Event-idempotent automations, SSRF-protected webhooks, contacts CRM, and hosted landing pages
- [x] Production deployment on Vercel + Render Web Service + PostgreSQL

### Planned
- [ ] S3 / R2 object storage adapter for persistent production file uploads across ephemeral container restarts
- [ ] Custom domain mapping per workspace for `/form/[shareId]` and `/p/[slug]`
- [ ] Real-time WebSocket collaborative cursors & multi-editor conflict resolution inside the builder
- [ ] Native Slack and Google Sheets OAuth connectors

---

## Contributing & License

- **License**: No `LICENSE` file is currently included in this repository. All source code is provided for project review and evaluation unless an explicit open-source license is added by the repository owner.
- **Contributing**: For bug fixes or documentation improvements, fork the repository, run backend `pytest` and frontend `npm run lint && npm run typecheck && npm test` locally before opening a pull request against `main`, and never commit `.env` files or SQLite database artifacts.

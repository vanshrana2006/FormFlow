# FormFlow — Deep Codebase Audit Report

## 1. Repository & Stack Discovery

Audited first-party source code across `D:\TypeForm\frontend` and `D:\TypeForm\backend`:

- **Frontend (`D:\TypeForm\frontend`)**:
  - Next.js `15.5.29` (React `19.1.0`), TypeScript `^5.8.2` (`strict: true`), Tailwind CSS `^4.0.9`, `@dnd-kit/core` / `@dnd-kit/sortable`, `framer-motion` `12.43.0` (`motion-dom` `12.43.0`, `motion-utils` `12.39.0`), `lucide-react`, `axios`.
  - Configurations: `next.config.ts` (`distDir` split `.next-dev` vs `.next`, `transpilePackages` for Framer Motion), `tsconfig.json`, `.eslintrc.json` (`eslint@9.39.5` + `eslint-config-next@15.5.29`), `vitest.config.ts`, `playwright.config.ts`, `scripts/dev.mjs`, `scripts/run-e2e.mjs`.
  - App Router routes: `/`, `/overview`, `/insights`, `/contacts`, `/automations`, `/pages`, `/integrations`, `/team`, `/login`, `/forms/[id]/edit`, `/forms/[id]/results`, `/form/[shareId]`, `/p/[slug]`.
- **Backend (`D:\TypeForm\backend`)**:
  - FastAPI + SQLAlchemy (`>=2.0.35`) + Alembic (`574d94751292 (head)`) + Pydantic v2 + SQLite (`D:\TypeForm\backend\formflow.db`).
  - API routers (`app/api/`): `auth.py`, `forms.py`, `questions.py`, `public.py`, `results.py`, `uploads.py`, `workspace.py`, `contacts.py`, `automations.py`, `integrations.py`, `pages.py`, `deps.py`.
  - Domain services (`app/services/`): `auth_service.py`, `form_service.py`, `question_service.py`, `response_service.py`, `validation_service.py`, `logic_service.py`, `contact_service.py`, `automation_service.py`, `integration_service.py`, `landing_page_service.py`, `insights_service.py`, `workspace_service.py`, `ai_service.py`.

## 2. Subsystem Audit Status

| Subsystem | Inspected Files | Audit Status | Outcome |
|---|---|---|---|
| Auth, Sessions & OTP Reset | `app/api/auth.py`, `app/api/deps.py`, `app/services/auth_service.py`, `app/login/page.tsx`, `AuthProvider.tsx` | Verified | Added login/OTP-verify rate limiting, avoided redundant `/auth/me` calls on internal navigation |
| Form Builder & State Sync | `FormBuilderClient.tsx`, `BuilderLeftPanel.tsx`, `BuilderCanvas.tsx`, `BuilderRightPanel.tsx`, `WorkflowEditor.tsx`, `form_service.py`, `question_service.py` | Verified | Fixed delete-question debounce race, pending save flush on Publish/Preview, `duplicate_form` logic-rule cloning, dangling logic rule cleanup, and `WorkflowEditor` terminal-question fallback |
| Question Types & Validation | `validation_service.py`, `lib/validation.ts`, `QuestionAnswerInput.tsx`, `ConversationalFormPlayer.tsx` | Verified | Fixed required `ranking` initial default seeding, optional `matrix` empty cleanup, and redirect URL XSS/cleanup guards |
| Results, Analytics & Export | `response_service.py`, `api/results.py`, `ResultsClient.tsx`, `lib/formatters.ts` | Verified | Added CSV formula-injection escaping, header filename sanitization, drawer `Escape` key closing, and empty search filter feedback |
| Contacts, Automations & Integrations | `contact_service.py`, `automation_service.py`, `integration_service.py`, `contacts/page.tsx`, `automations/page.tsx`, `integrations/page.tsx` | Verified | Eliminated N+1 CSV import lookups, recovered trigger context on automation retries, upgraded `seal_secret` to v2 nonce+HMAC, added SSRF/header guards, modal `Escape` handlers, and `noValidate` inline toast check |
| Landing Pages & Workspace RBAC | `landing_page_service.py`, `app/pages/page.tsx`, `app/p/[slug]/page.tsx`, `workspace_service.py`, `app/team/page.tsx` | Verified | Debounced block-editor keystrokes, sanitized block URLs, and synced `refreshSession()` after workspace rename |
| Uploads & File Handling | `api/uploads.py`, `api/public.py`, `api/contacts.py` | Verified | Added bounded chunked upload reader (`read_upload_bounded`), upload directory path-traversal check, and draft-form asset access protection |

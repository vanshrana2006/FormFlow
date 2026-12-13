# FormFlow — Known Issues & Environment Notes

## 1. Windows Sandbox IPC Requirement for Browser Automation
- Launching headless Chromium/Edge under Playwright inside restricted Windows sandbox IPC fails with `TransactNamedPipe: The pipe has been ended. (0x6D)`.
- Running `npm run test:e2e` with normal host IPC (`BypassSandbox: true` in automated tooling, or standard PowerShell locally) executes all Playwright specs cleanly against an isolated temporary SQLite database via `frontend/scripts/run-e2e.mjs`.

## 2. Optional External Service Dependencies
- **AI Assistance**: FormFlow operates fully without any paid AI API keys using local structured rule-based assistance and UI flows. Live external LLM calls require configuring an external provider key when desired.
- **CRM Integrations (HubSpot & Salesforce)**: Displayed truthfully as `Unconfigured` until valid API credentials / instance URLs are provided by the workspace owner. Webhooks and Generic REST endpoints perform real HTTP validation and delivery logging.

## 3. Deprecation & Test Warning Observations
- **Next.js `next lint` notice**: `next lint` outputs Next.js 15's informational notice that `next lint` is deprecated in Next.js 16; `npm run lint` passes with `No ESLint warnings or errors`.
- **FastAPI / Starlette warning in `pytest`**: `StarletteDeprecationWarning` regarding `httpx` version (`httpx` vs `httpx2`) appears once during test client import; all 14 `pytest` cases pass.
- **Next.js Dev Indicator**: During `next dev` development mode (`scripts/run-e2e.mjs`), the standard bottom-left Next.js dev badge (`N`) is visible in dev screenshots (`02-builder.png`, `03-public-welcome.png`, `04-results.png`); it does not appear in production (`next build` / `next start`).

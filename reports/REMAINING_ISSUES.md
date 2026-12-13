# FormFlow — Remaining Issues & Honest Limitations

1. **Pre-Existing Orphaned Rows in Live `backend/formflow.db` (`integration_logs`)**:
   - **Observed**: `PRAGMA foreign_key_check` reports `10` rows in `integration_logs` (timestamps `2026-12-11 20:31:17`–`20:31:31`) whose `integration_id` references deleted pre-migration integration UUIDs.
   - **Status**: **Remaining (Intentionally Preserved)**. Left untouched so existing local DB history is never modified without explicit approval. Can be cleaned safely via:
     `DELETE FROM integration_logs WHERE integration_id NOT IN (SELECT id FROM integrations);`

2. **Transitive `postcss` Advisories via `next@15.5.29` (`npm audit --omit=dev`)**:
   - **Observed**: `npm audit --omit=dev` flags `postcss <=8.5.22` inside `node_modules/next/node_modules/postcss` (1 moderate, 1 high; upstream fix requires breaking upgrade to `next@16.5.1`).
   - **Status**: **Remaining / Deferred**. Not force-upgraded to avoid breaking Next.js 15 runtime compatibility.

3. **Unconfigured External Credentials (SMTP, HubSpot CRM, Salesforce, External AI LLM)**:
   - **Observed**: `SMTP_HOST`, `AI_PROVIDER_API_KEY`, HubSpot API tokens, and Salesforce tokens are unset in local development.
   - **Status**: **Blocked for live external delivery / Intentionally honest**. FormFlow runs core forms, OTP local preview, deterministic analytics/assistant templates, Webhooks, and Contacts cleanly without external keys; live third-party CRM sync and live SMTP delivery require configuring real credentials in `backend/.env` or Integrations settings.

4. **Windows Sandbox Browser IPC Limitation**:
   - **Observed**: Headless Edge launches under Playwright require normal host IPC (failing with `TransactNamedPipe` `0x6D` if executed inside strict Windows sandbox process isolation). Runs reliably on normal local shells via `cd frontend; npm run test:e2e`.

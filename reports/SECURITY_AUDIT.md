# FormFlow — Security Audit Report

## 1. Security Findings & Remediation Summary

| Severity | Finding | Location | Remediation | Verification Status |
|---|---|---|---|---|
| **High** | Static repeated XOR keystream encryption without nonce or integrity verification (`seal_secret` / `unseal_secret`) | `backend/app/core/security.py` | Upgraded `seal_secret` to authenticated per-secret `v2:` encryption (random 16-byte nonce, SHA-256 CTR stream, HMAC-SHA256 tag) with backwards-compatible `v1` unsealing. | **Fixed & Verified** (`pytest`) |
| **High** | Stored XSS / Open Redirect via unsanitized URLs (`redirect_url`, `logo_url`, `background_image_url`, landing page CTA/image URLs) | `backend/app/schemas/common.py`, `landing_page_service.py`, `ConversationalFormPlayer.tsx`, `app/p/[slug]/page.tsx` | Rejected non-`http(s)` / non-`/api/uploads/` URLs at schema validation, service layer, and UI rendering (`isSafeHttpUrl`, `isSafeAssetUrl`). | **Fixed & Verified** (`pytest`, `vitest`) |
| **High** | Unauthenticated access to uploaded files attached to unpublished (`draft`) forms & missing upload-root path containment check | `backend/app/api/uploads.py` (`download_asset`) | Added `Path.is_relative_to(upload_root)` containment check and enforced workspace authentication when `asset.form_id` belongs to a non-published form. | **Fixed & Verified** (`pytest`) |
| **Medium** | Outbound webhook / REST integration SSRF against cloud metadata hosts (`169.254.169.254`, `metadata.google.internal`) & HTTP header injection | `backend/app/core/security.py`, `integration_service.py`, `automation_service.py` | Added `validate_outbound_url` blocking link-local/metadata/unspecified targets and stripped CR/LF/`Host` overrides from custom headers. | **Fixed & Verified** (`pytest`) |
| **Medium** | Unbounded upload buffering (`await file.read()`) allowing memory exhaustion before `MAX_UPLOAD_BYTES` check | `backend/app/api/uploads.py`, `public.py`, `contacts.py` | Replaced full buffering with chunked `read_upload_bounded` (aborts at `MAX_UPLOAD_BYTES` + 1 with HTTP `413`). | **Fixed & Verified** (`pytest`) |
| **Medium** | CSV Formula Injection (CWE-1236) on form response & contact exports | `backend/app/services/response_service.py`, `contact_service.py` | Added `sanitize_csv_cell` prefixing leading formula characters (`=`, `+`, non-numeric `-`, `@`, `\t`, `\r`) with `'`. | **Fixed & Verified** (`pytest`) |
| **Medium** | Missing rate limits on `/api/auth/login`, `/api/auth/verify-otp`, `/api/auth/reset-password`; spoofable `X-Forwarded-For` bypass | `backend/app/core/security.py`, `backend/app/api/auth.py` | Added `auth_login_limiter`, used `request.client.host`, and added stale-bucket pruning in `SlidingWindowRateLimiter`. | **Fixed & Verified** (`pytest`) |
| **Low / Transitive** | `npm audit --omit=dev` reports 2 vulnerabilities in transitive `postcss <=8.5.22` via `next` (`GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`) | `frontend/package-lock.json` (`node_modules/next/node_modules/postcss`) | Fix requires breaking upgrade to `next@16.5.1`; deferred per engineering rules avoiding breaking dependency upgrades without approval. | **Documented (Remaining)** |

## 2. Authorization & Isolation Verification

- Unauthenticated access to `/` redirects to `/login` (verified in Playwright E2E Test 4).
- Unauthenticated API call `GET /api/forms` returns `401` (verified in Playwright E2E Test 4).
- Cross-workspace isolation confirmed via second registered workspace (`Isolated Lab`), which sees `0` forms from `My Workspace` (Playwright E2E Test 4) and via RBAC backend suite (`test_auth_rbac_and_cross_workspace_isolation` in `pytest`).
- No API keys or backend secrets (`CREDENTIAL_SECRET`, `AI_PROVIDER_API_KEY`) are exposed in `frontend/`.

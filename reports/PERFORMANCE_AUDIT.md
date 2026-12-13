# FormFlow — Performance & Responsiveness Audit Report

## 1. Runtime, Rendering & Query Improvements

| Area | Finding & Location | Improvement | Result |
|---|---|---|---|
| **Authentication Roundtrips** | `AuthProvider.tsx` (`useEffect`) re-requested `GET /api/auth/me` on every internal route transition (`/` -> `/overview` -> `/contacts`, etc.). | Added `sessionRef` check so once hydrated, internal workspace transitions avoid redundant `/api/auth/me` calls. | Faster client navigation, fewer backend hits |
| **Landing Page Editor Save Storm** | `app/pages/page.tsx` (`handleUpdateBlockData`) triggered an immediate `PATCH /api/pages/{id}` on every keystroke inside any block field. | Added `400ms` debounced persistence (`blockSaveTimerRef`) with unmount cleanup. | Eliminated keystroke request storms & save races |
| **CSV Import N+1 Query** | `backend/app/services/contact_service.py` (`import_csv`) executed a `SELECT Contact` query for every single CSV row. | Pre-fetched existing workspace emails once into a Python `set` before iterating rows. | Reduced `N+1` queries to `1` query |
| **Form Save Cleanup & Sync** | `FormBuilderClient.tsx` cleared debounce timers on unmount or delete without guarding deleted IDs or flushing on Publish/Preview. | Cancelled deleted question timers, added `flushPendingSaves()` on Publish/Preview, and kept optimistic updates cleanly synchronized. | Zero stale 404 saves, reliable state flush |
| **Rate-Limiter Memory Growth** | `SlidingWindowRateLimiter` (`security.py`) retained empty IP bucket keys indefinitely across long-running uptime. | Added `_prune(cutoff)` whenever bucket count exceeds `max_buckets`. | Bounded memory footprint |
| **Next.js Dev Build Cache** | Shared `.next` caused dev/build corruption races (`ENOENT` / `MODULE_NOT_FOUND`). | Isolated dev output to `.next-dev` (`next.config.ts`) and guarded single-process execution (`scripts/dev.mjs`). | Stable `next dev` & `next build` |

## 2. Production Bundle & Responsive Viewport Verification

- **Next.js Production Build (`npm run build`)**: Compiled cleanly in `6.2s`, `12/12` static/dynamic pages built; shared JS chunk `103 kB` across routes (route payloads `991 B` to `38.3 kB` on `/forms/[id]/edit`).
- **Motion Accessibility**: `<MotionConfig reducedMotion="user">` wrapped in `MotionAccessibilityProvider.tsx` paired with `@media (prefers-reduced-motion: reduce)` CSS fallback in `globals.css`.
- **Responsive Viewport Matrix (`e2e/formflow.spec.ts` TEST 13)**:
  Tested in headless Microsoft Edge with zero horizontal overflow (`documentElement.scrollWidth - window.innerWidth <= 2`) across all 7 required resolutions:
  - `1920 x 1080` — PASS
  - `1440 x 900` — PASS
  - `1366 x 768` — PASS
  - `1024 x 768` — PASS
  - `768 x 1024` — PASS
  - `390 x 844` (plus mobile drawer open/close check) — PASS
  - `360 x 800` (Dashboard & Public Form `/form/custfeed`) — PASS

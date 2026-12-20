# BERP Release Notes — v1.0.0-mvp

- **Branch:** `main`
- **Commit SHA:** `627f3e443715799c9a3a6e754eadc18db9551a57`
- **Date:** 2026-12-20
- **Source of Truth:** `data/seed_state.v1.4.json` (`import_policy.allow_raw_csv_overwrite_runtime_seed: false`)

## Test & Build Summary
- **TypeScript check (`tsc --noEmit`):** `PASS `
- **Vitest (`npx vitest run`):** 4/4 test files passed, 25/25 tests passed
- **Production build (`npm run build`):** `PASS `

## Acceptance Criteria Checklist
- [v] **AC-1:** Load & validate `data/seed_state.v1.4.json` bằng Zod, không bị raw CSV ghi đè
- [v] **AC-2:** `hydrateState()` giữ đúng invariant `RAW-009` (80 -> 30) và `RAW-010` (150 -> 100) cùng các SKU phụ
- [v] **AC-3:** Unit test `EC-01`..`EC-05` pass (happy path & `BLOCKED`)
- [v] **AC-4:** Badge `Simulation / Educational only` hiển thị trên màn GL và nút Reset 1 chạm hoạt động
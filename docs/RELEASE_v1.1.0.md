# BERP Release Notes — v1.1.0

- **Branch:** `main`
- **Commit SHA:** `13d350143a53e61c550dfb0b925b74b121fb66f0` (PR #2)
- **Date:** 2026-12-20
- **Source of Truth:** `data/seed_state.v1.4.json` (`import_policy.allow_raw_csv_overwrite_runtime_seed: false`)

## Test & Build Summary (Quality Gates)
- **TypeScript Check (`npm run typecheck` / `tsc --noEmit`):** `PASS`
- **Vitest Unit Tests (`npx vitest run`):** 6 test files passed, 29/29 tests passed (`PASS`)
- **Production Build (`npm run build`):** `PASS` (47 modules transformed successfully, bundle size optimized)

## Acceptance Criteria Checklist (v1.1)
- [v] **AC-1:** Load & validate `data/seed_state.v1.4.json` bằng Zod; bảo vệ chính sách không cho raw CSV ghi đè (`allow_raw_csv_overwrite_runtime_seed: false`).
- [v] **AC-2:** `hydrateState()` bảo toàn chính xác invariant `RAW-009` (`80 -> 30`) và `RAW-010` (`150 -> 100`) cùng các SKU phụ trong kịch bản `WO-2026-003`.
- [v] **AC-3:** Toàn bộ unit test suite (`t2_hydration.test.ts`, `t3_guards.test.ts`, `t4_reservation_gl.test.ts`, `t4_i18n.test.ts`, `t5_app.test.tsx`, `t5_assessment_locale.test.tsx`) pass tuyệt đối (29/29 tests).
- [v] **AC-4:** Tích hợp thành công BA Assessment Layer với bộ câu hỏi đối chiếu `BLOCKED`, bút toán GL (`AVG`/`STD`/`FIFO`/`811`), kiểm tra Fit-Gap/UAT.
- [v] **AC-5:** Decoupled i18n (`VI | EN`) lưu trữ qua `localStorage`, chuyển đổi ngôn ngữ linh hoạt mà không làm thay đổi hay gãy contract mã lỗi (`error_code`).
- [v] **AC-6:** Hiển thị rõ badge **`Simulation / Educational only` / `Mô phỏng / Chỉ phục vụ học tập`** trên các panel tài chính/GL và nút Reset 1 chạm hoạt động chính xác.

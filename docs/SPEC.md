

### 1. Tổng quan & Nguyên tắc kiến trúc

* **Mục tiêu:** Web-app học tập BA ERP mô phỏng luồng **Kho – Sản xuất – Giá thành** quanh kịch bản `FG-001` (`WO-2026-003`) kèm lộ trình tĩnh theo phân hệ (không cá nhân hóa, không giả lập đa hệ ERP đầy đủ).


* **Single Source of Truth:** `data/seed_state.v1.4.json` (`simulation_date: "2026-12-20"`, `active_period_id: "2026-12"`), khóa `import_policy.allow_raw_csv_overwrite_runtime_seed: false`.


* **Tách biệt contract & hiển thị:** Mã lỗi (`error_code`), `guard_id`, `http_status`, `required_action`, mã chứng từ/SKU và tài khoản GL giữ cố định; lớp dịch **VI | EN** chỉ nằm ở UI dictionary.



---

### 2. Kiến trúc hệ thống & Luồng dữ liệu

* **Presentation Layer (React/Vite + TS):**
* **Static Tracks:** Khung tham chiếu theo phân hệ (Kho, BOM/WIP, Giá thành).
* **Simulator (`FG-001`):** Hiển thị `WO-2026-003`, `reservations`, `lots`, `serial_units`, nút thao tác và nút **Reset** 1 chạm.
* **Rule & Audit Inspector:** Hiển thị lịch sử mutation, bút toán GL tham chiếu (gắn badge `Simulation / Educational only` / `Mô phỏng / Chỉ phục vụ học tập`) và panel lỗi `BLOCKED`.


* **i18n Toggle (`VI | EN`):** Lưu lựa chọn ở `localStorage`, áp dụng cho nhãn/giải thích UI.


* **Assessment Layer (giai đoạn mở rộng):** Bộ câu hỏi đọc `BLOCKED`, đối chiếu GL (`AVG`/`STD`/`FIFO`/`811`) và Fit-Gap/UAT bám theo state hiện hành.




* **Pure TS Domain & Guard Engine:**
* **Validation:** Zod schema cho `seed_state.v1.4.json`.


* **Hydration (`hydrateState()`):** Deep-merge `post_gi_state` lên `initial_snapshot` để bảo toàn SKU phụ và invariant `RAW-009` (`80 -> 30`), `RAW-010` (`150 -> 100`).


* **Guards (`EC-01`..`EC-05`):** `ERR_GRN_TOLERANCE`, `ERR_SCRAP_APPROVAL_REQ` (yêu cầu `component_sku_id`), `ERR_PERIOD_LOCKED`, `ERR_NEGATIVE_STOCK`, `ERR_LOT_EXPIRED`.


* **Reservations & GL:** Mutation nguyên tử (`ACTIVE` -> `CONSUMED` / `RELEASED`) và đối chiếu `consumed_lots` / `consumed_serials`.





---

### 3. Tech Stack & Tiêu chí nghiệm thu (Acceptance Criteria)

* **Stack:** Vite + React + TypeScript (dùng local `typescript` trong repo, không phụ thuộc `npx tsc@2.0.4`), Zod, Vitest.


* **AC-1 (Seed & Guard):** Validate `seed_state.v1.4.json` bằng Zod; không cho raw CSV ghi đè runtime seed.


* **AC-2 (Invariant):** `hydrateState()` giữ đúng `RAW-009` (`80 -> 30`), `RAW-010` (`150 -> 100`) và các SKU phụ.


* **AC-3 (Test suite):** Vitest pass cho luồng chuẩn và cả 5 guard `BLOCKED`.


* **AC-4 (UI, Reset & i18n):** Có badge `Simulation / Educational only`, nút `Reset` khôi phục sạch v1.4, chuyển `VI | EN` không đổi `error_code` hay làm gãy test.



---

### 4. Danh sách Task thực thi (T1–T5)

* **T1 — Baseline & Release Gate:** Chốt script dùng local `typescript`, lưu log 3 gate (`tsc --noEmit`, `vitest run`, `npm run build` hoặc blocker rõ ràng), hoàn tất `docs/RELEASE_v1.0.0-mvp.md` & tag `v1.0.0-mvp`.


* **T2 — Invariant Regression Suite:** Kiểm chứng `hydrateState()` (`RAW-009`, `RAW-010`) và mutation `reservations` nguyên tử.


* **T3 — BA Assessment Layer:** Thêm module bài tập `BLOCKED`, đối chiếu GL và checklist Fit-Gap/UAT.


* **T4 — Decoupled i18n (`VI | EN`):** Thêm dictionary song ngữ + `localStorage` + test khóa `error_code`.


* **T5 — UAT Fix & PR `v1.1`:** Xử lý lỗi từ vòng test 3–5 người (theo ngưỡng PASS/FAIL) và chạy lại bộ kiểm chứng.



---

### [HANDOFF_BLOCK]

* **Mục tiêu (Goal):** Chuẩn hóa SPEC v1.1 cho BERP gồm baseline `v1.0.0-mvp`, invariant test, BA Assessment Layer và tùy chọn **VI | EN** tách biệt contract.


* **Tech Stack / Công cụ:** React/Vite + TypeScript (local `typescript`), Zod, Vitest, UI i18n dictionary + `localStorage`, Git/GitHub PR.
* **Danh sách Task (T1, T2, T3...) kèm đầu ra mong đợi:**
* T1: Log 3 gate, `docs/RELEASE_v1.0.0-mvp.md`, tag `v1.0.0-mvp` — *Đầu ra:* Baseline truy vết được.


* T2: Test `hydrateState()` & atomic reservation — *Đầu ra:* Vitest xanh không regression.


* T3: BA Assessment Layer — *Đầu ra:* Bộ bài tập `BLOCKED`/GL/UAT hoạt động.


* T4: i18n `VI | EN` + contract tests — *Đầu ra:* Đổi ngôn ngữ không đổi mã lỗi.


* T5: Fix bug theo UAT & re-verify — *Đầu ra:* PR `v1.1` sẵn sàng review.




* **Rủi ro cần lưu ý:** Gắn tag khi thiếu biên bản/blocker rõ ràng; dịch nhầm `error_code`/`required_action` làm gãy test; scope creep sang P2P/O2C hoặc tư vấn đa ERP.

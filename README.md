# BERP — Business Analyst ERP Simulator

Mô hình ứng dụng web giáo dục và mô phỏng luồng nghiệp vụ **Kho – Sản xuất – Giá thành** (Supply Chain, Production, Cost Accounting) xoay quanh kịch bản Máy lọc khí `FG-001` (`WO-2026-003`).

## 🚀 Tính năng chính

1. **Static Tracks**: Khung tham chiếu chuẩn theo phân hệ (Kho, BOM/WIP, Giá thành).
2. **Interactive Simulator (`FG-001`)**: Mô phỏng lệnh sản xuất `WO-2026-003`, quản lý phân bổ `reservations`, `lots`, `serial_units`, bút toán phát hành nguyên vật liệu (GI) và nút **Reset** khôi phục trạng thái 1 chạm.
3. **BA Assessment Layer**: Bộ bài tập đánh giá, xử lý các tình huống lỗi `BLOCKED` (`EC-01` đến `EC-05`), đối chiếu bút toán GL (`AVG`/`STD`/`FIFO`/`811`) và kiểm tra Fit-Gap/UAT.
4. **Decoupled i18n (`VI | EN`)**: Tùy chọn chuyển đổi ngôn ngữ giao diện (Việt / Anh) lưu qua `localStorage`, hoàn toàn tách biệt với contract mã lỗi (`error_code`) và dữ liệu gốc.
5. **Educational Badge**: Mọi màn hình GL và phân hệ đều hiển thị rõ nhãn **`Simulation / Educational only` / `Mô phỏng / Chỉ phục vụ học tập`**.

---

## 🔒 Nguyên tắc kiến trúc & Dữ liệu

- **Single Source of Truth**: Toàn bộ trạng thái runtime lấy từ `data/seed_state.v1.4.json` (`simulation_date: "2026-12-20"`).
- **Import Policy**: `import_policy.allow_raw_csv_overwrite_runtime_seed: false` — Tuyệt đối không ghi đè seed runtime bằng các tệp CSV thô bên ngoài.
- **Invariants**: 
  - `RAW-009`: Tồn kho `EXISTING_STOCK_WH-RM` chuyển đổi từ `80 -> 30` sau khi xuất kho sản xuất.
  - `RAW-010`: Tồn kho `WH-RM` chuyển đổi từ `150 -> 100` sau khi xuất kho sản xuất.
  - Phục hồi và bảo toàn chính xác các SKU phụ và định mức BOM.

---

## 🛠️ Hướng dẫn cài đặt & Chạy lệnh

### 1. Cài đặt thư viện
```bash
npm install
```

### 2. Các lệnh kiểm tra & phát triển
- **Chạy môi trường phát triển (Dev server):**
  ```bash
  npm run dev
  ```
- **Kiểm tra kiểu dữ liệu TypeScript (`typecheck`):**
  ```bash
  npm run typecheck
  ```
- **Chạy bộ kiểm thử tự động (Vitest):**
  ```bash
  npm test
  ```
  *(hoặc `npx vitest run`)*
- **Build ứng dụng cho Production:**
  ```bash
  npm run build
  ```

---

## 📄 Tài liệu tham khảo
- Chi tiết đặc tả kỹ thuật: [`docs/SPEC.md`](docs/SPEC.md)
- Ghi chú kiểm thử UAT v1.1: [`docs/UAT_v1.1.md`](docs/UAT_v1.1.md)
- Biên bản phát hành v1.0.0-mvp: [`docs/RELEASE_v1.0.0-mvp.md`](docs/RELEASE_v1.0.0-mvp.md)
- Biên bản phát hành v1.1.0: [`docs/RELEASE_v1.1.0.md`](docs/RELEASE_v1.1.0.md)

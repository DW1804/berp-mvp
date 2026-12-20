# BERP v1.1 — Kịch bản UAT trên bản Preview

**Trạng thái:** Chưa xác nhận UAT. Build và test tự động không thay cho lượt thử của người dùng.

## Chuẩn bị

- Dùng đúng SHA của PR và một bản Preview hoặc bản chạy local từ SHA đó. Ghi SHA, URL, ngày, phiên bản trình duyệt. Chỉ dùng dữ liệu mẫu FG-001 / WO-2026-003.
- Mời 3–5 người thử độc lập. Ghi mã ẩn danh (P01–P05), không ghi email, thông tin đăng nhập hay dữ liệu cá nhân.
- Mỗi lượt bắt đầu từ Reset. Để người thử tự tìm cách làm bài trước khi người quan sát hướng dẫn.

## Ca nghiệm thu

| Ca | Việc người thử làm | Kỳ vọng |
| --- | --- | --- |
| U01 · VI/EN | Đổi sang VI rồi tải lại, quay về EN. | Nhãn và hướng dẫn đổi ngôn ngữ; sau tải lại vẫn giữ lựa chọn. SKU, mã lỗi, mã tài khoản và dữ liệu seed không đổi. |
| U02 · Guard BLOCKED | Trong simulator, chạy ca nhận 90/100 với tolerance mặc định 5%; xem kết quả và đọc bài tập BLOCKED trong Assessment. | Nhận EC-01, ERR_GRN_TOLERANCE, 422 và hướng xử lý từ hợp đồng gốc. Người thử giải thích được tại sao bị chặn. |
| U03 · GL | Mở GL, chọn hai phương pháp khác nhau và kiểm tra kết quả trong Assessment. | Bút toán và tổng Nợ/Có hiển thị rõ, có nhãn chỉ phục vụ học tập; bài tập phản ánh lựa chọn hiện tại. |
| U04 · Fit-Gap/UAT | Mở bài tập Fit-Gap/UAT, kiểm tra một điều kiện đã có bằng chứng và một điều kiện chưa đủ bằng chứng. | Người thử phân biệt được Fit với Gap và không coi “chưa có bằng chứng” là PASS. |
| U05 · Tồn kho, reservation, Reset | Xem snapshot sau GI, thử chuỗi chuyển trạng thái reservation rồi Reset. | RAW-009: 80 → 30, RAW-010: 150 → 100; không chuyển lặp một reservation đã chốt; Reset khôi phục dữ liệu v1.4 và xóa trạng thái bài tập, không đổi ngôn ngữ đã chọn. |

## Báo cáo và ngưỡng đề xuất

Ghi mỗi ca là **PASS**, **FAIL** hoặc **CHƯA CHẠY**. PASS khi hoàn tất đúng kỳ vọng; FAIL khi sai, bị chặn hoặc chỉ làm được nhờ người quan sát thao tác hộ. Với FAIL, ghi bước tái hiện, kỳ vọng, kết quả và liên kết bằng chứng đã che dữ liệu nhạy cảm.

Ngưỡng đề xuất để người phụ trách xác nhận trước khi thử: đủ 3–5 người và đủ các ca bắt buộc trên đúng bản; không còn lỗi chặn hoàn thành, sai nghiệp vụ, đổi hợp đồng hoặc mất dữ liệu. Sau khi sửa, chạy lại ca bị ảnh hưởng và ghi nhận kết quả theo SHA mới. Không ghi PASS thay người thử.

| Mã người thử | SHA | U01 | U02 | U03 | U04 | U05 | Ghi chú hoặc bằng chứng |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P01 | — | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | — |
| P02 | — | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | — |
| P03 | — | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | CHƯA CHẠY | — |

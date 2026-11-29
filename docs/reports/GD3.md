# Báo cáo Giai đoạn 3 — Toàn bộ trang Giáo viên

Ngày hoàn thành: 29/11/2026 · Nhánh: `main`

## Đã làm

### API (NestJS) — mọi thao tác kiểm tra "giáo viên chỉ thấy lớp mình dạy" ở backend

| Module               | Endpoint                                                                                                                                                           |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `teachers`           | `GET /teachers/me` (hồ sơ + lớp đang dạy)                                                                                                                          |
| `dashboard`          | `GET /dashboard/teacher`                                                                                                                                           |
| `timetable`          | `GET /timetable/teaching?from&to` (lịch dạy)                                                                                                                       |
| `grades` (bảng điểm) | `GET /grade-sheets/teaching`, `GET /grade-sheets/view`, `PUT /grade-sheets` (lưu nháp), `POST /grade-sheets/submit` (nộp & khóa), `POST /grade-sheets/unlock` (QT) |
| `grades` (Excel)     | `GET /grade-sheets/export?template=0/1`, `POST /grade-sheets/import?emptyMode&apply` (multipart)                                                                   |
| `attendance`         | `GET /attendance/class`, `PUT /attendance/class`                                                                                                                   |
| `homeroom`           | `GET /homeroom`, `POST /leave-requests/:id/review`, `PUT /homeroom/conduct`                                                                                        |
| `exams`              | `GET /exams/proctoring`                                                                                                                                            |
| `reminders`          | `POST /reminders`, `GET /reminders/sent`                                                                                                                           |

- Thêm thư viện `exceljs` 4.4.0. Định dạng file: [docs/excel-format.md](../excel-format.md).
- Seed thêm điểm Hóa HK1 cho 4 lớp còn lại của cô Hà.

### Web (React)

Trang chủ GV, Lịch dạy (Tuần/Tháng, dùng chung khung với TKB học sinh), Nhập điểm (kiểm tra từng ô, dấu phẩy,
TB tính ngay, Enter xuống dòng, lưu nháp, nộp & khóa, cảnh báo rời trang chưa lưu), Nhập từ Excel (hộp hướng dẫn
bố cục như bản mẫu, chọn xử lý ô trống, tải file mẫu, kéo thả, màn "Kiểm tra trước khi nhập" cũ → mới, xác nhận),
Xuất Excel, Điểm danh theo ngày + tiết, Lớp chủ nhiệm (rèn luyện, duyệt đơn, xuất CSV, chi tiết HS),
Lịch coi thi, Gửi nhắc nhở (+ đã xem x/y), Sổ liên lạc / Khảo sát / Tin tức / Hồ sơ (dùng chung với học sinh).

## Kết quả kiểm tra

- `pnpm lint` ✔ · `pnpm format:check` ✔ · `pnpm typecheck` ✔ · `pnpm build` ✔
- `pnpm test`: shared 17 ✔ · web 25 ✔ · api 30 ✔ (mới: quyền + khóa bảng điểm, Excel xuất/đọc lại, tìm dòng "Mã HS",
  lỗi theo ô, kiểm tra câu trả lời khảo sát, ô nhập điểm, CSV).
- Trình duyệt thật (Playwright/Chromium), đăng nhập `GV0412`:
  - Nhập điểm: gõ `11` → ô đỏ; sửa `9,5` → hợp lệ; Lưu nháp → tải lại vẫn còn `9.5`.
  - Excel: tải file mẫu (đúng tiêu đề dòng 4, cố định dòng/cột), sửa file có 1 ô sai + 1 mã lạ → màn kiểm tra báo
    `D6 – TX1: 11 nằm ngoài thang 0–10`, `Mã HS9999999 không thuộc lớp 10A1`, 2 điểm thay đổi → Nhập 2 điểm ✔.
  - Điểm danh: đổi 1 HS sang Vắng K → Lưu ✔. Lớp chủ nhiệm: Duyệt đơn ✔. Gửi nhắc nhở lớp 11A3 → học sinh nhận được ✔.
  - Khổ điện thoại 390px: các trang /gv/\* không tràn ngang (bảng cuộn ngang trong khung). Không lỗi console.

## Quyết định đã tự chọn

Xem [PROGRESS.md](../PROGRESS.md) mục 3.x. Tóm tắt: nộp = khóa luôn; nhập Excel bỏ qua ô lỗi / dòng sai mã (giống bản mẫu),
không lưu trạng thái trên máy chủ (gửi lại file khi xác nhận); chỉ nhận .xlsx; điểm danh lưu cả "Có mặt";
duyệt đơn tự ghi vắng có phép; gửi nhắc nhở gửi ngay (không hẹn giờ / email).

## Còn tồn

- Chưa có "Ban cán sự lớp" và "Ghi chú GVCN" (chưa có bảng trong CSDL).
- Trên điện thoại: thẻ số liệu xếp 1 cột hơi dài; trang điểm danh dài vì nhóm nút trạng thái xuống dòng → tối ưu ở GĐ5.
- Tải file (Excel/CSV) trong app Capacitor cần xử lý riêng ở GĐ6.

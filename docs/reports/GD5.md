# Báo cáo Giai đoạn 5 — Hoàn thiện

Ngày hoàn thành: 30/11/2026 · Nhánh: `main`

## Đã làm

- **Responsive (5.1)**: thẻ số liệu 2 cột trên điện thoại; lưới 1 cột dùng `grid-cols-1` (hết tràn ngang ở `/hs/chuyen-can`);
  nút trạng thái điểm danh không xuống dòng. Chia gói JS: `React.lazy` theo trang + tách vendor → gói lớn nhất ~366 kB
  (trước 1,1 MB), hết cảnh báo 500 kB.
- **Trợ năng (5.2)**: tương phản ≥ 4.5 (biến `--pri-btn`, đậm lại màu chữ phụ/xanh/vàng/đỏ/cyan ở theme Sáng, `--dim` ở cả hai theme);
  Modal giữ focus, Esc, trả focus, không giành focus khi cha render lại; liên kết "Bỏ qua tới nội dung chính"; viền focus cho ô tìm kiếm.
  Mọi nút chỉ có biểu tượng và ô nhập đã có nhãn (quét mã nguồn).
- **E2E (5.3, 5.4)**: Playwright, 8 test — đăng nhập sai / chưa đăng nhập / đổi mật khẩu lần đầu / sai vai trò;
  học sinh xem TKB tuần + tháng và kết quả học tập; giáo viên nhập điểm (ô sai → chặn nộp, lưu nháp, tải lại còn, nộp & khóa);
  quản trị điều chỉnh lịch (Chủ nhật bị chặn, áp dụng, xóa). Job `E2E (Playwright)` trong CI.
- **Tài liệu (5.5)**: README, `docs/api.md`, `architecture.md`, `database.md`.

## Kết quả kiểm tra

- `pnpm lint` ✔ · `format:check` ✔ · `typecheck` ✔ · `build` ✔ (không cảnh báo gói lớn)
- `pnpm test`: shared 17 ✔ · web 26 ✔ (mới: Modal) · api 36 ✔
- `pnpm e2e`: 8/8 ✔ (~35 giây)
- Quét 3 vai trò ở 390px và 768px: không tràn ngang, không "đang xây dựng", không lỗi console.

## Quyết định đã tự chọn

Xem [PROGRESS.md](../PROGRESS.md) mục 5.x.

## Còn tồn

- Chưa đo trợ năng bằng công cụ tự động (axe) và trình đọc màn hình thật; mới rà theo mã nguồn + tương phản tính tay.
- Job e2e trên CI chưa được chạy thực tế trên GitHub (chỉ đã chạy cục bộ).
- Seed: một số GV sinh tự động bị phân vượt định mức tiết; chưa có Ban cán sự lớp / Ghi chú GVCN.
- Tải file (Excel/CSV) trong app Capacitor cần xử lý riêng ở GĐ6.

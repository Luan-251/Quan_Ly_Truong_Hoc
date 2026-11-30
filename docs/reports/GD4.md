# Báo cáo Giai đoạn 4 — Toàn bộ trang Quản trị

Ngày hoàn thành: 30/11/2026 · Nhánh: `main`

## Đã làm

### API (NestJS) — chỉ vai trò ADMIN, mọi thay đổi ghi nhật ký hoạt động

Bảng điều khiển; hồ sơ học sinh (thêm/sửa/xóa có điều kiện); giáo viên + phân công; lớp & môn; thời khóa biểu
(sửa theo ngày, đổi/dạy bù/dời/hủy, khôi phục); năm học (học kỳ, giờ tiết, ngày nghỉ & sự kiện, khóa học);
điều chỉnh lịch theo ngày (kiểm tra, xem trước, áp dụng, xóa = khôi phục, gửi thông báo); lịch thi + phân công coi thi;
tin tức & nhắc nhở toàn trường; tài khoản (khóa/mở, đặt lại mật khẩu); nhật ký; cấu hình (mở khóa bảng điểm);
duyệt yêu cầu cập nhật hồ sơ. Danh sách endpoint: [api.md](../api.md).

### Web (React)

Các trang `/qt/*`: Bảng điều khiển, Hồ sơ học sinh, Giáo viên, Lớp & môn, Thời khóa biểu & buổi học,
Năm học & khóa học (kèm bước Điều chỉnh lịch theo ngày với xem trước trước → sau), Lịch thi,
Thông báo & nhắc nhở, Tài khoản & phân quyền, Nhật ký hoạt động, Cấu hình.

## Kết quả kiểm tra

- `pnpm lint` ✔ · `pnpm format:check` ✔ · `pnpm typecheck` ✔ · `pnpm build` ✔
- `pnpm test`: web 25 ✔ · api 36 ✔ (gồm kế hoạch điều chỉnh lịch, resolver TKB, quyền).
- Trình duyệt thật (Playwright/Chromium), đăng nhập `admin.phuc`: mở 11 trang `/qt/*` ở khổ 1366px và 390px —
  không trang nào hiện "đang xây dựng", không tràn ngang, không lỗi console.
- Chưa kiểm tra lại bằng trình duyệt cho 3 vai trò ở GĐ này ngoài quản trị (học sinh/giáo viên đã kiểm tra ở GĐ2, GĐ3).

## Quyết định đã tự chọn

Xem [PROGRESS.md](../PROGRESS.md) mục 4.x. Tóm tắt: sửa TKB theo ngày (khôi phục được) thay vì sửa TKB chuẩn;
điều chỉnh lịch lưu giá trị cũ để xóa là khôi phục đúng; mật khẩu tạm ngẫu nhiên hiện một lần; khóa tài khoản
thu hồi refresh token; trang Cấu hình không thêm bảng thiết lập mới.

## Còn tồn

- Gói JS web > 500 kB (1,1 MB) → chia nhỏ theo trang ở GĐ5.
- Một số GV sinh tự động trong seed bị phân vượt định mức tiết.
- Chưa có Ban cán sự lớp / Ghi chú GVCN.
- Khóa tài khoản có hiệu lực với access token hiện tại tối đa 15 phút.

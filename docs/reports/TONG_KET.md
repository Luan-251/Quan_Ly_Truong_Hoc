# Tổng kết dự án — Cổng thông tin trường THPT Sao Mai

Hoàn thành GĐ1 → GĐ6 ngày 30/11/2026. Mã nguồn: monorepo pnpm (`apps/api`, `apps/web`, `apps/mobile`, `packages/shared`).

## Đã làm

| GĐ  | Nội dung                                                                                                                                                              | Báo cáo       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | Khung monorepo, CI, Docker, schema + seed, đăng nhập + phân quyền, layout theo vai trò, theme Tối/Sáng                                                                | README        |
| 2   | Học sinh: TKB tuần/tháng, kết quả học tập, lịch thi, chuyên cần + đơn nghỉ, hồ sơ, học phí, sổ liên lạc, nhắc nhở, khảo sát, tin tức                                  | [GD2](GD2.md) |
| 3   | Giáo viên: lịch dạy, nhập điểm + Excel (xuất/nhập có kiểm tra trước), điểm danh, lớp chủ nhiệm, coi thi, gửi nhắc nhở                                                 | [GD3](GD3.md) |
| 4   | Quản trị: bảng điều khiển, hồ sơ HS/GV, lớp & môn, TKB theo ngày, năm học, điều chỉnh lịch (xem trước / khôi phục), lịch thi, thông báo, tài khoản, nhật ký, cấu hình | [GD4](GD4.md) |
| 5   | Responsive, tách gói JS, trợ năng, e2e Playwright (8 test + job CI), cập nhật tài liệu                                                                                | [GD5](GD5.md) |
| 6   | App Android/iOS bằng Capacitor, lưu file qua bảng Chia sẻ, hướng dẫn build                                                                                            | [GD6](GD6.md) |

## Cách chạy

```powershell
pnpm install
copy .env.example .env        # sửa JWT_ACCESS_SECRET (≥ 32 ký tự)
pnpm db:up                    # PostgreSQL bằng Docker
pnpm db:migrate ; pnpm db:seed
pnpm dev                      # API http://localhost:3000/api (Swagger: /api/docs), web http://localhost:5173
```

Tài khoản mẫu (mật khẩu `saomai2026`, lần đầu phải đổi): học sinh `HS2025113`, giáo viên `GV0412`, quản trị `admin.phuc`.
Kiểm tra: `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm e2e`.

## Cách build app điện thoại

Xem [docs/mobile.md](../mobile.md). Tóm tắt:

```powershell
# thêm https://localhost và capacitor://localhost vào CORS_ORIGINS của API
$env:VITE_API_URL = "https://api.truong.example/api"
pnpm --filter @school/mobile android     # Android Studio → Run / Generate Signed Bundle
pnpm --filter @school/mobile ios         # chỉ trên macOS, mở Xcode
```

## Việc còn tồn

- Chưa build / chạy thử app trên Android/iOS thật (máy làm việc chưa có Android SDK; iOS cần macOS).
- Job e2e trên GitHub Actions chưa được xác nhận chạy thực tế (cục bộ 8/8 đạt).
- Trợ năng mới rà theo mã nguồn + tương phản; chưa chạy axe / trình đọc màn hình.
- Chưa có: Ban cán sự lớp, Ghi chú GVCN, gửi nhắc nhở hẹn giờ / email, push notification, QR thanh toán thật.
- Seed: một số GV sinh tự động bị phân vượt định mức tiết.
- Khóa tài khoản có hiệu lực với access token hiện tại tối đa 15 phút.
- Chưa triển khai (deploy) lên máy chủ; cần cấu hình HTTPS + `CORS_ORIGINS` + biến môi trường thật khi đưa vào sử dụng.

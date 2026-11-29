# API

- Địa chỉ gốc: `http://localhost:3000/api` (khi chạy bằng Docker: `http://localhost:8080/api`).
- Tài liệu tương tác (Swagger): **`/api/docs`** — bấm _Authorize_, dán `accessToken` để thử các route cần đăng nhập.
- Xác thực: header `Authorization: Bearer <accessToken>`.
- Lỗi luôn có dạng:

```json
{
  "statusCode": 400,
  "message": "Dữ liệu không hợp lệ",
  "errors": [{ "path": "username", "message": "Bắt buộc nhập" }]
}
```

| Mã  | Ý nghĩa                                        |
| --- | ---------------------------------------------- |
| 400 | Dữ liệu gửi lên sai (xem `errors`)             |
| 401 | Chưa đăng nhập / token hết hạn / sai mật khẩu  |
| 403 | Không đủ quyền, hoặc chưa đổi mật khẩu lần đầu |
| 404 | Không tìm thấy                                 |
| 409 | Trùng dữ liệu                                  |
| 429 | Gửi quá nhiều yêu cầu (rate limit)             |

## Giai đoạn 1

| Phương thức | Đường dẫn                         | Quyền                    | Mô tả                                                                                       |
| ----------- | --------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------- |
| GET         | `/health`                         | công khai                | Kiểm tra API + CSDL                                                                         |
| POST        | `/auth/login`                     | công khai, 5 lần/phút/IP | `{ role, username, password, remember }` → `{ accessToken, refreshToken, expiresIn, user }` |
| POST        | `/auth/refresh`                   | công khai                | `{ refreshToken }` → cặp token mới (token cũ bị thu hồi)                                    |
| POST        | `/auth/logout`                    | đã đăng nhập             | `{ refreshToken }` → 204                                                                    |
| GET         | `/auth/me`                        | đã đăng nhập             | Thông tin người dùng hiện tại                                                               |
| POST        | `/auth/change-password`           | đã đăng nhập             | `{ currentPassword, newPassword, confirmPassword }` → cặp token mới                         |
| GET         | `/users?role=&q=&page=&pageSize=` | ADMIN                    | Danh sách tài khoản                                                                         |
| GET         | `/audit-logs?page=&pageSize=`     | ADMIN                    | Nhật ký hoạt động                                                                           |

`role` nhận `STUDENT` | `TEACHER` | `ADMIN`. Mật khẩu mới: tối thiểu 8 ký tự, có chữ và số, khác mật khẩu cũ.

Ví dụ (PowerShell):

```powershell
$body = '{"role":"STUDENT","username":"HS2025113","password":"saomai2026"}'
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/login -ContentType 'application/json' -Body $body
```

Các route nghiệp vụ (thời khóa biểu, điểm, điểm danh…) sẽ bổ sung ở GĐ2–GĐ4.

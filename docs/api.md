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

## Học sinh (GĐ2) — dữ liệu luôn lấy theo tài khoản đăng nhập

| Phương thức | Đường dẫn                                                                                                          | Mô tả                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| GET         | `/school-years/current`                                                                                            | Năm học hiện tại: học kỳ, giờ tiết, ngày nghỉ (mọi vai trò) |
| GET         | `/students/me`                                                                                                     | Hồ sơ học sinh                                              |
| GET         | `/dashboard/student`                                                                                               | Số liệu trang chủ                                           |
| GET         | `/timetable/me?from=yyyy-mm-dd&to=`                                                                                | TKB cụ thể theo ngày (tối đa 62 ngày)                       |
| GET         | `/grades/me/options`, `/grades/me?semester=`                                                                       | Học kỳ chọn được; kết quả học kỳ / cả năm (`year:<id>`)     |
| GET         | `/exams/me`                                                                                                        | Lịch thi (SBD, điểm khi đã thi)                             |
| GET         | `/attendance/me` · POST `/leave-requests`                                                                          | Chuyên cần · gửi đơn xin nghỉ                               |
| GET         | `/fees/me?schoolYearId=` · POST `/fees/me/report-transfer`                                                         | Học phí · báo đã chuyển khoản                               |
| GET/POST    | `/reminders/me`, `/reminders/me/unread-count`, `/reminders/:id/read`, `/reminders/me/read-all`                     | Nhắc nhở                                                    |
| GET/POST    | `/messages/contacts`, `/messages/threads`, `/messages/threads/:userId`, `/messages/unread-count`, `POST /messages` | Sổ liên lạc (HS, GV, QT)                                    |
| GET/POST    | `/surveys/me`, `/surveys/:id/responses`                                                                            | Khảo sát (HS, GV)                                           |
| GET         | `/news?category=`                                                                                                  | Tin tức (mọi vai trò)                                       |
| POST/GET    | `/profile-update-requests`, `/profile-update-requests/me`                                                          | Yêu cầu cập nhật hồ sơ (HS, GV)                             |

## Giáo viên (GĐ3) — chỉ lớp mình dạy / chủ nhiệm

| Phương thức | Đường dẫn                                                                 | Mô tả                                                                                           |
| ----------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| GET         | `/teachers/me` · `/dashboard/teacher`                                     | Hồ sơ + lớp dạy · trang chủ                                                                     |
| GET         | `/timetable/teaching?from&to`                                             | Lịch dạy                                                                                        |
| GET         | `/grade-sheets/teaching?semesterId=`                                      | Tóm tắt các bảng điểm phụ trách                                                                 |
| GET         | `/grade-sheets/view?classId&subjectId&semesterId`                         | Xem bảng điểm (GV, QT)                                                                          |
| PUT         | `/grade-sheets`                                                           | Lưu nháp `{ classId, subjectId, semesterId, rows: [{ studentId, regular[], midterm, final }] }` |
| POST        | `/grade-sheets/submit`                                                    | Nộp & khóa                                                                                      |
| GET         | `/grade-sheets/export?…&template=0/1`                                     | Xuất Excel / file mẫu (xem [excel-format.md](excel-format.md))                                  |
| POST        | `/grade-sheets/import?…&emptyMode=keep/clear&apply=0/1`                   | Nhập Excel (multipart `file`): `apply=0` kiểm tra trước, `apply=1` ghi                          |
| GET/PUT     | `/attendance/class?classId&date&period`                                   | Điểm danh theo ngày + tiết (0 = cả ngày, chỉ GVCN)                                              |
| GET         | `/homeroom` · POST `/leave-requests/:id/review` · PUT `/homeroom/conduct` | Lớp chủ nhiệm, duyệt đơn, rèn luyện                                                             |
| GET         | `/exams/proctoring`                                                       | Lịch coi thi                                                                                    |
| POST/GET    | `/reminders` · `/reminders/sent`                                          | Gửi nhắc nhở (GV: lớp mình dạy; QT: toàn trường / khối / lớp)                                   |

## Quản trị (GĐ4) — chỉ ADMIN, mọi thay đổi ghi nhật ký

| Phương thức                 | Đường dẫn                                                                     | Mô tả                                                          |
| --------------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------- |
| GET                         | `/dashboard/admin`                                                            | Bảng điều khiển                                                |
| GET/POST/PATCH/DELETE       | `/students`, `/students/:id`                                                  | Hồ sơ học sinh (xóa chỉ khi chưa có điểm/chuyên cần/học phí)   |
| GET/POST/PATCH              | `/teachers`, `/teachers/:id` · PUT `/teachers/:id/assignments`                | Giáo viên, chủ nhiệm, phân công                                |
| GET/PATCH                   | `/classes`, `/classes/:id` · `/subjects`, `/subjects/:id`                     | Lớp & môn                                                      |
| GET                         | `/timetable/classes/:id?from&to`                                              | TKB một lớp                                                    |
| PUT · POST                  | `/timetable/lessons` · `/timetable/lessons/reset`                             | Sửa tiết theo ngày (đổi, dạy bù, dời, hủy) · khôi phục         |
| PATCH · PUT                 | `/semesters/:id` · `/periods`                                                 | Học kỳ · giờ tiết                                              |
| POST/PATCH/DELETE           | `/holidays`, `/holidays/:id`                                                  | Ngày nghỉ & sự kiện                                            |
| GET/POST/PATCH/DELETE       | `/courses`, `/courses/:id`                                                    | Khóa học                                                       |
| GET · POST · POST · DELETE  | `/adjustments` · `/adjustments/preview` · `/adjustments` · `/adjustments/:id` | Điều chỉnh lịch theo ngày: xem trước, áp dụng, xóa = khôi phục |
| GET/POST/PATCH/DELETE · PUT | `/exams`, `/exams/:id` · `/exams/:id/proctors`                                | Lịch thi, phân công coi thi                                    |
| POST/PATCH/DELETE           | `/news`, `/news/:id`                                                          | Tin tức                                                        |
| POST                        | `/users/:id/lock` · `/users/:id/reset-password`                               | Khóa/mở · đặt lại mật khẩu (mật khẩu tạm)                      |
| GET                         | `/audit-logs?category=&q=&page=`                                              | Nhật ký                                                        |
| GET · POST                  | `/grade-sheets/locked` · `/grade-sheets/unlock`                               | Bảng điểm đã khóa · mở khóa                                    |
| GET · POST                  | `/profile-update-requests?status=` · `/profile-update-requests/:id/review`    | Duyệt yêu cầu cập nhật hồ sơ                                   |

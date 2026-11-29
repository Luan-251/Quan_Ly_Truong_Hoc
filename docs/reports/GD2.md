# Báo cáo Giai đoạn 2 — Toàn bộ trang Học sinh

Ngày hoàn thành: 29/11/2026 · Nhánh: `main`

## Đã làm

### Dữ liệu (Prisma)

- Năm học trước **2025–2026** (HK1, HK2, lớp 10A3) với đủ điểm TX/GK/CK cho học sinh 11A3 → biểu đồ kết quả theo học kỳ ở trang chủ và trang Kết quả.
- Bảng mới: `StudentEvaluation` (rèn luyện, nhận xét GVCN, môn đánh giá bằng nhận xét), `ProfileUpdateRequest` (yêu cầu cập nhật hồ sơ).
- Cột mới: hồ sơ học sinh (nơi sinh, dân tộc, trường THCS), hồ sơ giáo viên (ngày sinh, chức vụ, trình độ, hạng, ngày vào trường), `Class.combination` (tổ hợp), `Subject.sortOrder`, `LeaveRequest.session/submittedBy`, `FeeStatus.PENDING` (chờ đối soát).
- Seed thêm chuyên cần mẫu (vắng có phép, đi muộn), đơn xin nghỉ đã duyệt.

### API (NestJS) — mọi API `/me` lấy học sinh từ token, không nhận mã học sinh từ người dùng

| Module                    | Endpoint                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------- |
| `school-years`            | `GET /school-years/current`                                                                        |
| `timetable`               | `GET /timetable/me?from&to`, `GET /timetable/teaching?from&to` (đổi tiết, dạy bù, thi, nghỉ lễ…)   |
| `grades`                  | `GET /grades/me/options`, `GET /grades/me?semester=` (TB môn, xếp loại TT22, xếp thứ, cả năm)      |
| `students`                | `GET /students/me`                                                                                 |
| `dashboard`               | `GET /dashboard/student`                                                                           |
| `reminders`               | `GET /reminders/me`, `GET /reminders/me/unread-count`, `POST /reminders/:id/read`, `…/me/read-all` |
| `exams`                   | `GET /exams/me` (SBD, điểm khi đã thi)                                                             |
| `attendance`              | `GET /attendance/me`, `POST /leave-requests`                                                       |
| `fees`                    | `GET /fees/me`, `POST /fees/me/report-transfer`                                                    |
| `messages`                | `GET /messages/contacts`, `/threads`, `/threads/:userId`, `/unread-count`, `POST /messages`        |
| `surveys`                 | `GET /surveys/me`, `POST /surveys/:id/responses`                                                   |
| `news`                    | `GET /news?category=`                                                                              |
| `profile-update-requests` | `POST /profile-update-requests`, `GET …/me`, (quản trị) `GET`, `POST :id/review`                   |

### Web (React)

Trang chủ, Thời khóa biểu (Tuần: bảng Ca học × Ngày gộp tiết liền nhau; Tháng: tô màu ngày, bấm xem chi tiết),
Kết quả học tập (chọn học kỳ / cả năm), Lịch thi, Chuyên cần (+ gửi đơn xin nghỉ), Hồ sơ cá nhân (+ đổi mật khẩu,
yêu cầu cập nhật), Học phí & khoản thu, Sổ liên lạc, Nhắc nhở (số chưa xem trên sidebar + chuông), Khảo sát, Tin tức.
Thành phần dùng chung mới: `Table`, `DatePicker` (gõ dd/mm/yyyy + bảng lịch), `ScoreBars`, `Donut`, `StatCard`, `InfoBox`.

## Kết quả kiểm tra

- `pnpm lint` ✔ · `pnpm format:check` ✔ · `pnpm typecheck` ✔ · `pnpm build` ✔ (cảnh báo gói JS > 500 kB — xử lý ở GĐ5)
- `pnpm test`: shared 17 ✔, web 21 ✔, api 21 ✔ (thêm test: giải TKB, xếp loại TT22, ngày/tuần học, DatePicker, gộp tiết, kiểm tra câu trả lời khảo sát)
- Trình duyệt thật (Chromium qua Playwright): chụp mọi trang `/hs/*` khổ 1440px, trang chủ / TKB / kết quả khổ điện thoại 390px theme Sáng —
  không tràn ngang, không lỗi console. Đăng nhập giáo viên và quản trị: trang chủ hiển thị bình thường, không lỗi.

## Quyết định đã tự chọn

Xem mục "Quyết định đã tự chọn" trong [PROGRESS.md](../PROGRESS.md) (2.1 → 2.16). Tóm tắt:
không vẽ mã QR giả ở trang học phí; bỏ nút gạt thông báo giả ở tab Tài khoản; SBD sinh từ thứ tự trong sổ;
cột "nhận xét từng môn" thay bằng chip đánh giá; cài thêm `@playwright/test` 1.65.1.

## Còn tồn

- Gói JS web ~ >500 kB: chia nhỏ theo trang (React.lazy) ở GĐ5.
- Thời khóa biểu tuần trên điện thoại cuộn ngang trong khung (bảng 7 cột tối thiểu 940px) — đúng thiết kế bản mẫu; có thể cân nhắc chế độ "từng ngày" ở GĐ5.
- Giáo viên / quản trị chưa có trang chức năng (GĐ3, GĐ4).

# Cơ sở dữ liệu

PostgreSQL 16, quản lý bằng Prisma. Schema đầy đủ: [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).

## Quy ước

- Khóa chính `id` dạng chuỗi (cuid / uuid).
- Cột chỉ có ngày (ngày sinh, ngày nghỉ, ngày thi…) dùng kiểu `DATE`; thời điểm (createdAt…) lưu UTC, hiển thị theo `Asia/Ho_Chi_Minh`.
- Giờ tiết lưu dạng chuỗi `HH:MM` trong bảng `Period` để quản trị sửa được.
- Điểm lưu `DECIMAL(4,2)` (0–10, tối đa 2 chữ số thập phân), mỗi ô điểm là một dòng `Grade` (TX1, TX2…, GK, CK).
- Mật khẩu băm bằng bcrypt; refresh token chỉ lưu bản băm SHA‑256.

## Sơ đồ ER

```mermaid
erDiagram
  User ||--o| Student : "là"
  User ||--o| Teacher : "là"
  User ||--o{ RefreshToken : "có"
  User ||--o{ AuditLog : "thực hiện"

  SchoolYear ||--|{ Semester : "gồm"
  SchoolYear ||--|{ Period : "giờ tiết"
  SchoolYear ||--|{ Class : "có"
  SchoolYear ||--o{ Holiday : "ngày nghỉ"
  SchoolYear ||--o{ Course : "khóa"
  SchoolYear ||--o{ Fee : "khoản thu"

  Class ||--o{ Student : "gồm"
  Teacher |o--o{ Class : "chủ nhiệm"
  Subject |o--o{ Teacher : "môn chính"
  Teacher ||--o{ TeachingAssignment : "dạy"
  Class ||--o{ TeachingAssignment : ""
  Subject ||--o{ TeachingAssignment : ""

  Class ||--o{ TimetableSlot : "TKB"
  Semester ||--o{ TimetableSlot : ""
  Subject ||--o{ TimetableSlot : ""
  Teacher |o--o{ TimetableSlot : ""
  TimetableSlot |o--o{ LessonOverride : "thay đổi theo ngày"
  Class ||--o{ LessonOverride : ""
  ScheduleAdjustment |o--o{ LessonOverride : "sinh ra"

  Semester ||--o{ Exam : ""
  Subject ||--o{ Exam : ""
  Class |o--o{ Exam : ""
  Exam ||--o{ ExamProctor : "coi thi"
  Teacher ||--o{ ExamProctor : ""

  Class ||--o{ GradeSheet : ""
  Subject ||--o{ GradeSheet : ""
  Semester ||--o{ GradeSheet : ""
  Teacher ||--o{ GradeSheet : ""
  GradeSheet ||--o{ Grade : "ô điểm"
  Student ||--o{ Grade : ""

  Student ||--o{ Attendance : "chuyên cần"
  Student ||--o{ StudentEvaluation : "rèn luyện / nhận xét"
  Semester ||--o{ StudentEvaluation : "theo học kỳ"
  Student ||--o{ LeaveRequest : "đơn xin nghỉ"
  Teacher |o--o{ LeaveRequest : "duyệt"

  User ||--o{ Reminder : "gửi"
  Reminder ||--o{ ReminderRecipient : "người nhận"
  User ||--o{ ReminderRecipient : ""
  User ||--o{ Message : "gửi / nhận"
  User ||--o{ Survey : "tạo"
  Survey ||--o{ SurveyResponse : ""
  User ||--o{ SurveyResponse : ""
  User ||--o{ News : "đăng"
  Student ||--o{ Fee : ""
  User ||--o{ ProfileUpdateRequest : "gửi yêu cầu cập nhật hồ sơ"
```

## Bảng và ràng buộc chính

| Nhóm           | Bảng                                    | Ràng buộc unique / index đáng chú ý                                                  |
| -------------- | --------------------------------------- | ------------------------------------------------------------------------------------ |
| Người dùng     | `User`                                  | `username` unique; index `role`                                                      |
|                | `RefreshToken`                          | `tokenHash` unique; index `userId`                                                   |
|                | `Student`, `Teacher`                    | `userId` unique, `code` unique                                                       |
|                | `Class`                                 | (`schoolYearId`, `name`) unique                                                      |
|                | `Subject`                               | `code`, `name` unique                                                                |
|                | `TeachingAssignment`                    | (`classId`, `subjectId`) unique — mỗi môn của lớp có 1 GV                            |
| Năm học & lịch | `Semester`                              | (`schoolYearId`, `order`) unique                                                     |
|                | `Period`                                | (`schoolYearId`, `number`) unique                                                    |
|                | `TimetableSlot`                         | (`classId`, `semesterId`, `dayOfWeek`, `periodNumber`) unique                        |
|                | `LessonOverride`                        | (`classId`, `date`, `periodNumber`) unique — mỗi tiết/ngày chỉ một thay đổi          |
|                | `ScheduleAdjustment`, `Holiday`, `Exam` | index theo ngày                                                                      |
|                | `ExamProctor`                           | (`examId`, `teacherId`) unique                                                       |
| Học tập        | `GradeSheet`                            | (`classId`, `subjectId`, `semesterId`) unique; trạng thái DRAFT → SUBMITTED → LOCKED |
|                | `Grade`                                 | (`gradeSheetId`, `studentId`, `type`, `column`) unique                               |
|                | `StudentEvaluation`                     | (`studentId`, `semesterId`) unique; rèn luyện, nhận xét GVCN, môn đánh giá nhận xét  |
|                | `Attendance`                            | (`studentId`, `date`, `periodNumber`) unique; `periodNumber = 0` = cả ngày           |
| Liên lạc       | `ReminderRecipient`                     | (`reminderId`, `userId`) unique; index (`userId`, `readAt`) để đếm chưa xem          |
|                | `SurveyResponse`                        | (`surveyId`, `userId`) unique — mỗi người trả lời 1 lần                              |
| Khác           | `ProfileUpdateRequest`                  | index (`status`, `createdAt`); quản trị duyệt (chỉ đổi trạng thái + báo người gửi)   |
|                | `AuditLog`                              | index `createdAt`, `userId`                                                          |

## Lệnh thường dùng

```powershell
pnpm db:up        # bật PostgreSQL bằng Docker
pnpm db:migrate   # tạo/áp dụng migration khi sửa schema.prisma
pnpm db:seed      # xóa sạch và nạp lại dữ liệu mẫu
pnpm db:reset     # xóa CSDL, chạy lại toàn bộ migration + seed
pnpm --filter @school/api prisma:studio   # xem dữ liệu bằng giao diện web
```

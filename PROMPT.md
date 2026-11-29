# YÊU CẦU: Xây dựng hệ thống "Quản Lý Trường Học" (THPT) – web app, sau này đóng gói thành app di động

## 0. Bối cảnh
- Kho GitHub: Luan-251/Quan_Ly_Truong_Hoc (nhánh chính: main).
- Bản mẫu giao diện đã duyệt: "Cổng thông tin THPT Sao Mai", nằm ở docs/prototype/index.html
  (một file HTML tự chứa, mở bằng trình duyệt để xem). Dùng nó làm chuẩn giao diện và nghiệp vụ, rồi làm lại thành app thật.
- Môi trường: Windows, chạy Claude Code trên máy. Dùng PowerShell; PostgreSQL chạy qua Docker Desktop.
- Tôi code còn yếu: code phải rõ ràng, có chú thích tiếng Việt ở những chỗ khó. Mỗi giai đoạn có README hướng dẫn chạy.
- Giao diện và dữ liệu mẫu bằng tiếng Việt. Code, tên biến và commit bằng tiếng Anh.

## 1. Công nghệ (cố định, không tự đổi)
- Monorepo: pnpm workspaces, Node 26 LTS, TypeScript strict ở mọi nơi.
- Frontend (apps/web): React 18 + Vite + React Router + TanStack Query + Zustand + Tailwind CSS + React Hook Form + Zod.
- Backend (apps/api): NestJS + Prisma + PostgreSQL 16, JWT (access + refresh token), phân quyền theo vai trò, Swagger tại /api/docs.
- Dùng chung (packages/shared): kiểu dữ liệu, schema Zod, hằng số (loại tiết, trạng thái, giờ tiết, công thức tính điểm).
- Excel: thư viện exceljs (đọc/ghi .xlsx ở backend), file .csv xử lý ở frontend.
- App di động: Capacitor bọc lại apps/web (thư mục apps/mobile). Vì vậy web phải responsive, ưu tiên giao diện điện thoại, không phụ thuộc API chỉ có trên trình duyệt máy tính.
- Hạ tầng: Docker Compose (postgres + api + web), file .env.example, GitHub Actions chạy lint + test + build mỗi lần push.
- Chất lượng: ESLint + Prettier, Husky + lint-staged, Conventional Commits.
  Test: Vitest cho web, Jest cho api, Playwright cho luồng chính.

## 2. Cấu trúc thư mục bắt buộc
Quan_Ly_Truong_Hoc/
├─ apps/
│  ├─ api/                 # NestJS
│  │  ├─ prisma/           # schema.prisma, migrations/, seed.ts
│  │  └─ src/
│  │     ├─ common/        # guards (JwtAuthGuard, RolesGuard), decorators (@Roles, @CurrentUser), filters, pipes, interceptors
│  │     ├─ config/
│  │     └─ modules/       # auth, users, students, teachers, classes, subjects, school-years,
│  │                       # timetable, adjustments, holidays, exams, grades, attendance,
│  │                       # reminders, messages, surveys, news, fees, courses, audit-logs
│  │                       # (mỗi module: *.module.ts, *.controller.ts, *.service.ts, dto/, *.spec.ts)
│  ├─ web/                 # React
│  │  └─ src/
│  │     ├─ app/           # router, providers, layouts (AuthLayout, AppLayout có sidebar theo vai trò)
│  │     ├─ features/      # theo nghiệp vụ: auth, dashboard, timetable, grades, exams, attendance,
│  │     │                 # profile, fees, messages, reminders, surveys, news, admin/*
│  │     │                 # (mỗi feature: api.ts, hooks.ts, components/, pages/, types.ts)
│  │     ├─ components/ui/ # Button, Card, Modal, Select, DatePicker, Table, Tabs, Toast, Badge…
│  │     ├─ lib/           # axios client, format ngày (dd/mm/yyyy), helpers
│  │     ├─ styles/        # biến màu cho theme Tối/Sáng, họa tiết ca rô
│  │     └─ main.tsx
│  └─ mobile/              # capacitor.config.ts (giai đoạn cuối)
├─ packages/shared/src/    # types/, schemas/, constants/
├─ docs/                   # prototype/, architecture.md, api.md, database.md (sơ đồ ER), excel-format.md
├─ docker-compose.yml
├─ .github/workflows/ci.yml
├─ .env.example
├─ package.json, pnpm-workspace.yaml, tsconfig.base.json
└─ README.md

## 3. Vai trò và chức năng (giống bản mẫu, KHÔNG có đăng ký học phần)
Đăng nhập: chọn vai trò Học sinh / Giáo viên / Quản trị → nhập mã và mật khẩu.
Lần đầu đăng nhập bắt buộc đổi mật khẩu. Có "ghi nhớ đăng nhập" và đổi mật khẩu.

**Học sinh**
- Trang chủ: thông tin cá nhân, số nhắc nhở chưa xem, số tiết và số buổi thi trong tuần, các ô lối tắt,
  biểu đồ kết quả theo học kỳ, tiến độ năm học, môn đang học (chọn được học kỳ).
- Thời khóa biểu: xem Tuần / Tháng (mục 5).
- Kết quả học tập: chọn từng học kỳ; điểm TX, GK, CK, TB môn; xếp loại theo Thông tư 22.
- Lịch thi, Chuyên cần, Hồ sơ cá nhân, Học phí & khoản thu, Sổ liên lạc (nhắn với GV), Nhắc nhở, Khảo sát, Tin tức.

**Giáo viên**
- Trang chủ (tương tự học sinh, theo các lớp đang dạy).
- Lịch dạy: Tuần / Tháng.
- Nhập điểm: theo lớp và học kỳ, kiểm tra hợp lệ từng ô, lưu nháp, nộp & khóa; nhập/xuất Excel (mục 6).
- Điểm danh theo ngày và tiết; Lớp chủ nhiệm (duyệt đơn xin nghỉ); Lịch coi thi;
  Sổ liên lạc; Gửi nhắc nhở; Khảo sát; Tin tức; Hồ sơ.

**Quản trị**
- Bảng điều khiển; Hồ sơ học sinh (lọc lớp theo khối); Giáo viên.
- Lớp & môn: chọn khối 10/11/12 → thẻ từng lớp → chi tiết lớp, sửa được.
- Thời khóa biểu & buổi học: sửa từng tiết, đổi tiết, dạy bù, dời, hủy.
- Năm học & khóa học: học kỳ, giờ các tiết, điều chỉnh lịch theo ngày (mục 7), ngày nghỉ & sự kiện, khóa học.
- Lịch thi; Thông báo & nhắc nhở; Tài khoản & phân quyền; Nhật ký hoạt động (audit log); Cấu hình.
- Chỉ quản trị được sửa dữ liệu gốc. Mọi thay đổi đều ghi nhật ký.

## 4. Quy tắc nghiệp vụ
- Thang điểm 0–10, tối đa 2 chữ số thập phân, nhận cả dấu phẩy.
  TB môn = (ΣTX + 2·GK + 3·CK) / (số cột TX + 5). Chưa có CK thì TB tạm tính = (ΣTX + 2·GK) / (số cột TX + 2).
- 9 tiết/ngày, buổi sáng tiết 1–5, buổi chiều tiết 6–9.
  Giờ tiết mặc định:
  - 07:00, 07:50, 08:40, 09:40, 10:30
  - 13:30, 14:20, 15:15, 16:05
  - mỗi tiết 45 phút
  Quản trị sửa được giờ tiết.
- Loại tiết và màu (dùng chung web và app):
  - chào cờ: nền đỏ, ngôi sao vàng ở giữa
  - lý thuyết: nền trắng nhạt, chữ đen, viền đen
  - thực hành (phòng máy, lab, GDTC, GDQP): nền xanh lá tươi, chữ đen
  - thi / kiểm tra: nền vàng nhạt trong suốt, chữ đen
  - nghỉ lễ: sọc đỏ
- Trạng thái tiết: bình thường, đổi tiết, dạy bù, đã dời, hủy, rút ngắn, hoạt động.
- Ngày hiển thị dạng dd/mm/yyyy, múi giờ Asia/Ho_Chi_Minh.

## 5. Giao diện
- Chuẩn theo docs/prototype. Có nút gạt Tối | Sáng trên thanh trên cùng, lưu lựa chọn. Không có tùy chọn màu chữ hay màu nhấn.
- Thời khóa biểu tuần dạng bảng "Ca học × Ngày":
  - hàng là Sáng / Chiều / Tối, cột là Thứ 2 → Chủ nhật, tiêu đề cột có ngày đầy đủ
  - mỗi ô buổi chứa thẻ môn: tên môn, mã môn - lớp, "Tiết: a - b" (gộp các tiết liền nhau), giờ, phòng, GV
  - đường kẻ rõ, nền ca rô mờ phía sau
- Lịch tháng: tô màu ngày học / ngày thi / ngày nghỉ / chủ nhật; bấm vào một ngày xem chi tiết.
- Ô chọn ngày vừa gõ được (dd/mm/yyyy) vừa chọn từ bảng lịch.
- Trang chủ không có "Lịch học hôm nay" và "Nhắc nhở gần đây".
  Trang thời khóa biểu và lịch dạy không có khung phụ bên cạnh ở chế độ Tuần.
- Responsive: điện thoại (sidebar thành menu trượt), máy tính bảng, máy tính. Có trạng thái loading, rỗng và lỗi.

## 6. Nhập/xuất Excel bảng điểm
- Bấm "Nhập từ Excel" → hiện hộp hướng dẫn bố cục:
  - Dòng 1–3 là tiêu đề (không bắt buộc).
  - Dòng tiêu đề cột bắt buộc có ô "Mã HS". Ứng dụng tự tìm dòng này trong 20 dòng đầu.
  - Các cột điểm: TX1, TX2, TX3, Giữa kỳ, Cuối kỳ (nhận cả "GK", "CK", tên có dấu hoặc không dấu). Thứ tự cột tùy ý.
  - Ghép học sinh theo Mã HS.
  - Cho chọn cách xử lý ô trống: giữ nguyên điểm hoặc xóa điểm.
  - Có nút tải file mẫu đã điền sẵn mã và tên học sinh của lớp.
- Sau khi chọn file → màn hình "Kiểm tra trước khi nhập":
  - số học sinh khớp, số điểm sẽ thay đổi
  - lỗi theo từng ô (VD: "C5 – TX1: 11 nằm ngoài thang 0–10")
  - mã không thuộc lớp, mã trùng
  - bảng thay đổi cũ → mới
  - bấm xác nhận mới ghi vào cơ sở dữ liệu
- Xuất Excel có tiêu đề, dòng tiêu đề cột cố định khi cuộn, ô điểm chỉ cho nhập 0–10, có cột TB môn.
- Không nhập được khi bảng điểm đã khóa. Viết docs/excel-format.md.

## 7. Điều chỉnh lịch theo ngày (quản trị)
- Thiết lập theo thứ tự: chọn ngày → phạm vi (toàn trường / khối / lớp) → buổi hoặc khoảng tiết → loại điều chỉnh:
  - nghỉ
  - rút ngắn tiết (chọn số phút)
  - dạy bù theo TKB của một thứ khác
  - hoạt động thay tiết
  - dời giờ
  Nhập lý do và người phụ trách.
- Kiểm tra: báo lỗi khi chọn chủ nhật, ngày ngoài năm học, ngày trùng lễ hoặc trùng một điều chỉnh khác; cảnh báo khi chọn ngày đã qua.
- Xem trước số lớp, số tiết và số học sinh bị ảnh hưởng, kèm bảng giờ trước → sau.
- Áp dụng sẽ cập nhật TKB thật và gửi thông báo. Xóa điều chỉnh thì khôi phục lại như cũ.

## 8. Dữ liệu
- Thiết kế schema Prisma có quan hệ, index và ràng buộc unique hợp lý. Vẽ sơ đồ ER (Mermaid) trong docs/database.md.
- Bảng tối thiểu:
  - Người dùng & tổ chức: User, Student, Teacher, Class, Subject, TeachingAssignment
  - Năm học & lịch: SchoolYear, Semester, Period, TimetableSlot, LessonOverride, ScheduleAdjustment, Holiday, Exam, ExamProctor
  - Học tập: GradeSheet, Grade, Attendance, LeaveRequest
  - Liên lạc & khác: Reminder, Message, Survey, SurveyResponse, News, Fee, Course, AuditLog
- Seed dữ liệu giống bản mẫu: trường THPT Sao Mai, năm học 2026–2027, 36 lớp, lớp 11A3 đầy đủ, tài khoản mẫu cho 3 vai trò.
  Mật khẩu mẫu ghi trong README, không dùng mật khẩu thật.

## 9. Bảo mật
- Mật khẩu băm bằng bcrypt. Có rate limit cho đăng nhập. Validate mọi input bằng DTO/Zod. Bật CORS theo .env.
- Phân quyền kiểm tra ở backend, không chỉ ẩn nút ở frontend.
- Học sinh chỉ xem dữ liệu của mình; giáo viên chỉ thấy lớp mình dạy.
- Không commit .env hay bí mật.

## 10. Cách làm việc
Làm theo giai đoạn. Hết mỗi giai đoạn: chạy lint + test + build cho đạt, commit theo Conventional Commits, push lên main,
rồi DỪNG LẠI báo cáo (đã làm gì, cách chạy thử, còn gì chưa xong) để tôi duyệt.
- GĐ1: Khung monorepo, công cụ chất lượng, CI, Docker, schema + seed, đăng nhập + phân quyền, layout + sidebar theo vai trò, theme Tối/Sáng.
- GĐ2: Toàn bộ trang Học sinh.
- GĐ3: Toàn bộ trang Giáo viên (kể cả nhập điểm + Excel).
- GĐ4: Toàn bộ trang Quản trị (kể cả điều chỉnh lịch).
- GĐ5: Hoàn thiện: responsive, kiểm tra trợ năng, e2e Playwright, tài liệu.
- GĐ6: Đóng gói app Android/iOS bằng Capacitor, hướng dẫn build.

Bắt đầu từ GĐ1.
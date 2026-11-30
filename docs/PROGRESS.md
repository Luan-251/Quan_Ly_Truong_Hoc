# Tiến độ chạy tự động GĐ2 → GĐ6

Quy trình: xem [AUTORUN.md](AUTORUN.md). Yêu cầu gốc: [PROMPT.md](../PROMPT.md). Giao diện chuẩn: [prototype](prototype/index.html).

## Giai đoạn hiện tại

**ĐÃ XONG TOÀN BỘ GĐ2–GĐ6** (xem docs/reports/TONG_KET.md — xem docs/reports/)

## Checklist

### GĐ2 — Học sinh

- [x] 2.1 Dữ liệu điểm các học kỳ trước (năm 2025–2026: HK1, HK2 có đủ TX/GK/CK, lớp 10A3) + đánh giá rèn luyện/nhận xét GVCN cho biểu đồ trang chủ
- [x] 2.2 API nền cho học sinh: helper lấy học sinh hiện tại, `GET /students/me` (hồ sơ), `GET /school-years/current` (năm học, học kỳ, giờ tiết)
- [x] 2.3 Shared: xếp loại học tập Thông tư 22, tính tuần học, tiện ích ngày (đầu tuần, thứ) + test
- [x] 2.4 API thời khóa biểu: `GET /timetable/me?from=` (tuần, đã áp đổi tiết/thi/nghỉ lễ), `GET /timetable/me/month?year=&month=`
- [x] 2.5 Web UI dùng chung: Table, DatePicker (gõ + chọn), InfoBox, StatCard, BarChart, Donut, Chip trạng thái
- [x] 2.6 Web: Thời khóa biểu tuần (bảng Ca học × Ngày, gộp tiết liền nhau, nền ca rô) + chi tiết tiết
- [x] 2.7 Web: Lịch tháng (tô màu ngày học/thi/nghỉ/CN, bấm ngày xem chi tiết) + nút Tuần/Tháng
- [x] 2.8 API + Web: Kết quả học tập (chọn học kỳ, TX/GK/CK/TB, xếp loại TT22, cả năm)
- [x] 2.9 API + Web: Trang chủ học sinh (thông tin, nhắc nhở chưa xem, số tiết + buổi thi trong tuần, lối tắt, biểu đồ theo học kỳ, tiến độ năm học, môn đang học)
- [x] 2.10 API + Web: Lịch thi (sắp tới / đã thi, đếm ngày)
- [x] 2.11 API + Web: Chuyên cần (lịch tháng, thống kê, gửi đơn xin nghỉ)
- [x] 2.12 API + Web: Hồ sơ cá nhân (tabs, đổi mật khẩu, yêu cầu cập nhật)
- [x] 2.13 API + Web: Học phí & khoản thu (tổng, bảng, mã QR chuyển khoản mẫu)
- [x] 2.14 API + Web: Sổ liên lạc (hội thoại, gửi tin, tin nhắn mới)
- [x] 2.15 API + Web: Nhắc nhở (lọc, đánh dấu đã xem, số chưa xem trên sidebar/topbar)
- [x] 2.16 API + Web: Khảo sát (danh sách, làm khảo sát) + Tin tức (lọc chuyên mục, chi tiết)
- [x] 2.17 Kiểm tra cuối GĐ2 (lint/format/typecheck/test/build, trình duyệt 3 vai trò + điện thoại), báo cáo `docs/reports/GD2.md`

### GĐ3 — Giáo viên

- [x] 3.1 API: helper giáo viên hiện tại + kiểm tra "chỉ thấy lớp mình dạy"; `GET /teachers/me`
- [x] 3.2 API + Web: Trang chủ giáo viên (theo các lớp đang dạy)
- [x] 3.3 API + Web: Lịch dạy Tuần / Tháng
- [x] 3.4 API: Bảng điểm (danh sách bảng điểm của GV, xem, lưu nháp, nộp & khóa) + test
- [x] 3.5 Web: Nhập điểm (chọn lớp/học kỳ, kiểm tra từng ô, lưu nháp, nộp & khóa)
- [x] 3.6 API: Xuất Excel bảng điểm (exceljs: tiêu đề, cố định dòng tiêu đề, ô 0–10, cột TB) + file mẫu
- [x] 3.7 API: Nhập Excel — đọc file, tìm dòng "Mã HS", kiểm tra trước khi nhập, xác nhận ghi + test
- [x] 3.8 Web: Hộp hướng dẫn nhập Excel, màn hình "Kiểm tra trước khi nhập"; docs/excel-format.md
- [x] 3.9 API + Web: Điểm danh theo ngày và tiết
- [x] 3.10 API + Web: Lớp chủ nhiệm (danh sách HS, duyệt đơn xin nghỉ)
- [x] 3.11 API + Web: Lịch coi thi
- [x] 3.12 API + Web: Gửi nhắc nhở; Sổ liên lạc / Khảo sát / Tin tức / Hồ sơ cho giáo viên
- [x] 3.13 Kiểm tra cuối GĐ3, báo cáo `docs/reports/GD3.md`

### GĐ4 — Quản trị

- [x] 4.1 API + Web: Bảng điều khiển quản trị
- [x] 4.2 API + Web: Hồ sơ học sinh (lọc lớp theo khối, thêm/sửa/xóa)
- [x] 4.3 API + Web: Giáo viên (danh sách, sửa, phân công)
- [x] 4.4 API + Web: Lớp & môn (khối → thẻ lớp → chi tiết lớp sửa được; môn học)
- [x] 4.5 API + Web: Thời khóa biểu & buổi học (sửa từng tiết, đổi tiết, dạy bù, dời, hủy)
- [x] 4.6 API + Web: Năm học & khóa học (học kỳ, giờ tiết, ngày nghỉ & sự kiện, khóa học)
- [x] 4.7 API: Điều chỉnh lịch theo ngày (kiểm tra, xem trước, áp dụng, xóa = khôi phục, gửi thông báo) + test
- [x] 4.8 Web: Điều chỉnh lịch theo ngày (các bước, cảnh báo, xem trước trước → sau)
- [x] 4.9 API + Web: Lịch thi (thêm/sửa/xóa, phân công coi thi)
- [x] 4.10 API + Web: Thông báo & nhắc nhở (tin tức, nhắc nhở toàn trường)
- [x] 4.11 API + Web: Tài khoản & phân quyền (khóa/mở, đặt lại mật khẩu)
- [x] 4.12 API + Web: Nhật ký hoạt động + Cấu hình
- [x] 4.13 Kiểm tra cuối GĐ4, báo cáo `docs/reports/GD4.md`

### GĐ5 — Hoàn thiện

- [x] 5.1 Rà soát responsive (điện thoại / máy tính bảng / máy tính) tất cả trang
- [x] 5.2 Kiểm tra trợ năng (nhãn, focus, tương phản, bàn phím) và sửa
- [x] 5.3 Playwright: cài đặt + e2e đăng nhập/đổi mật khẩu, học sinh xem TKB/điểm
- [x] 5.4 Playwright: e2e giáo viên nhập điểm, quản trị điều chỉnh lịch; chạy trong CI
- [x] 5.5 Tài liệu: README, docs/api.md, architecture.md, database.md cập nhật
- [x] 5.6 Kiểm tra cuối GĐ5, báo cáo `docs/reports/GD5.md`

### GĐ6 — App di động (Capacitor)

- [x] 6.1 apps/mobile: capacitor.config.ts, scripts sao chép build web, cấu hình API URL
- [x] 6.2 Thêm nền tảng Android/iOS, kiểm tra không dùng API chỉ có trên máy tính (tải file, lưu file)
- [x] 6.3 Hướng dẫn build Android/iOS (docs/mobile.md), thử build nếu máy có SDK
- [x] 6.4 Kiểm tra cuối GĐ6, báo cáo `docs/reports/GD6.md`, `docs/reports/TONG_KET.md`

## Quyết định đã tự chọn

- (0) Đường dẫn trang giữ theo menu GĐ1 (`/hs/thoi-khoa-bieu`, ...); dữ liệu "hôm nay" khi seed là 29/11/2026–30/11/2026 giống bản mẫu, nhưng trang dùng ngày thật của máy.
- (2.1) Điểm năm trước lưu bằng chính bảng GradeSheet/Grade gắn với lớp 10A3 của năm 2025–2026 (không cần bảng riêng). Thêm bảng StudentEvaluation để lưu rèn luyện + nhận xét GVCN + môn đánh giá bằng nhận xét. Mọi truy vấn lớp phải lọc theo năm học hiện tại.
- (2.4) API TKB trả về tiết CỤ THỂ theo khoảng ngày (`/timetable/me?from&to`, tối đa 62 ngày) — web tự dựng tuần/tháng từ cùng một API. Ngày thi cuối kỳ tập trung: các tiết thường của lớp được ẩn, chỉ hiện buổi thi. Thêm cột hồ sơ (nơi sinh, dân tộc, trường THCS; GV: ngày sinh, chức vụ, trình độ...), Class.combination, Subject.sortOrder.
- (2.5) Biểu đồ điểm, vòng tiến độ dựng bằng div/CSS thuần (không thêm thư viện biểu đồ) để nhẹ và chạy tốt trong app Capacitor. DatePicker tự viết (không dùng input type=date) để giống nhau mọi trình duyệt.
- (2.6) Tuần/tháng đang xem lưu trên URL (?xem=thang&ngay=...) để nút Quay lại giữ đúng vị trí. Cài @playwright/test 1.65.1 (gói mới, không nâng major) để chụp ảnh kiểm tra trình duyệt và làm e2e ở GĐ5.
- (2.8) Cột "Nhận xét của giáo viên" theo từng môn trong bản mẫu thay bằng chip Đánh giá (Tốt/Khá/Đạt) tính từ TB môn, vì CSDL không lưu nhận xét từng môn; nhận xét GVCN lấy từ StudentEvaluation.
- (2.10) Số báo danh tính từ thứ tự trong sổ (theo tên): kiểm tra tại lớp "11A3-1", thi tập trung "110301" (khối-lớp-thứ tự) vì CSDL không lưu SBD.
- (2.12) Tab Tài khoản chỉ có đổi mật khẩu; bỏ các nút gạt nhận thông báo / phiên đăng nhập của bản mẫu vì chưa có chức năng thật phía máy chủ (tránh nút giả). Yêu cầu cập nhật hồ sơ lưu bảng ProfileUpdateRequest, quản trị duyệt ở GĐ4.
- (2.13) Không vẽ mã QR giả (bản mẫu có QR minh họa) vì QR không quét được sẽ gây hiểu nhầm; hiện thông tin chuyển khoản mẫu. Học sinh bấm “Tôi đã chuyển khoản” → trạng thái "Chờ đối soát" (FeeStatus.PENDING), chỉ quản trị xác nhận "Đã nộp".
- (2.14) Quyền nhắn tin kiểm tra ở backend: HS ↔ GV dạy/chủ nhiệm lớp + quản trị; GV ↔ HS lớp mình dạy, GV cùng tổ, quản trị; luôn được trả lời người đã nhắn cho mình. Màu nền nhạt dùng color-mix vì màu Tailwind lấy từ biến CSS không hỗ trợ /opacity.
- (3.1) Sổ liên lạc / Khảo sát / Tin tức của giáo viên dùng chung trang với học sinh (truyền role).
- (3.2) Làm trước phần lõi API bảng điểm (`grade-sheets`: teaching, view, PUT lưu nháp, submit, unlock) vì trang chủ GV cần ĐTB từng lớp. Nộp = khóa luôn (LOCKED), quản trị mở khóa.
- (3.5) Ô điểm giữ chuỗi người dùng gõ ("8,5") và chỉ đổi sang số khi lưu; phím Enter xuống ô cùng cột; cảnh báo khi rời trang chưa lưu.
- (3.6) Dùng exceljs 4.4.0. File xuất: tiêu đề 3 dòng, dòng tiêu đề cột ở dòng 4 cố định (cố định luôn 3 cột STT/Mã/Tên), Data Validation 0–10, cột TB môn là công thức Excel.
- (3.7) Nhập Excel không lưu trạng thái trên máy chủ: bước kiểm tra (apply=0) và bước xác nhận (apply=1) cùng gửi lại file; khi xác nhận máy chủ kiểm tra lại toàn bộ. Có lỗi ô / mã không thuộc lớp / mã trùng → không cho nhập.
- (3.8) Giống bản mẫu: ô lỗi và dòng mã sai được BỎ QUA (không chặn cả file); chỉ chặn khi không có điểm nào để nhập. Chỉ nhận .xlsx (bỏ .csv của bản mẫu để một luồng xử lý thống nhất ở máy chủ).
- (3.9) Điểm danh lưu cả trạng thái Có mặt (để biết đã điểm danh); trang HS chỉ hiện vắng/muộn. Tiết 0 = cả ngày chỉ GVCN. Không cho điểm danh ngày tương lai. Học sinh vắng mới → tự gửi nhắc nhở.
- (3.10) Bỏ khung "Ban cán sự lớp" và "Ghi chú GVCN" của bản mẫu vì CSDL chưa có bảng tương ứng (ghi vào việc còn tồn để cân nhắc). Duyệt đơn → tự ghi vắng có phép cả ngày cho các ngày trong đơn + nhắc nhở cho học sinh. Xuất danh sách lớp dạng CSV ở frontend.
- (3.11) Nhiệm vụ coi thi hiển thị "Giám thị" (bảng ExamProctor chưa có cột nhiệm vụ); đổi lịch coi thi qua Sổ liên lạc thay vì form đề nghị riêng.
- (3.12) Gửi nhắc nhở gửi ngay (bỏ tùy chọn hẹn giờ và gửi kèm email của bản mẫu vì chưa có máy chủ email / bộ lập lịch). Mỗi lớp nhận một bản riêng để đếm đã xem.
- (4.1) Nhật ký hiển thị nhãn dễ đọc suy từ mã hành động (describe.ts); duyệt yêu cầu cập nhật hồ sơ chỉ đổi trạng thái + báo người gửi, quản trị tự sửa hồ sơ ở trang Hồ sơ.
- (4.2) Học sinh mới: mã tự cấp theo khóa (HS + năm vào lớp 10 + số thứ tự), mật khẩu tạm ngẫu nhiên hiện 1 lần (không dùng mật khẩu mẫu). Chỉ xóa được hồ sơ chưa có điểm/chuyên cần/học phí; còn lại dùng trạng thái Chuyển đi.
- (4.3) Phân công theo môn: tick lớp = GV này thay GV cũ của môn ở lớp đó (cập nhật TKB + bảng điểm nháp năm nay); bỏ tick = môn ở lớp đó chưa có GV. Dữ liệu mẫu có vài GV sinh tự động dạy 40 tiết (vượt định mức) — do seed, không phải lỗi.
- (4.5) Quản trị sửa TKB theo NGÀY (LessonOverride, áp dụng 1 tuần hoặc đến hết học kỳ) thay vì sửa TKB chuẩn theo tuần — an toàn hơn (khôi phục được). Dời buổi: kiểm tra ô đích phải trống. Có tùy chọn gửi nhắc nhở cho lớp + GV.
- (4.6) Ngày nghỉ & sự kiện kiểm tra nằm trong năm học; phạm vi chọn Toàn trường / Khối. Sửa giờ tiết kiểm tra không chồng nhau, cho chọn thời lượng tiết (30–60 phút).
- (4.7) Điều chỉnh lịch lưu trong ScheduleAdjustment + các LessonOverride gắn adjustmentId; thay đổi thủ công bị ghi đè được lưu ở cột previous (migration override_previous) để khi xóa điều chỉnh khôi phục đúng như cũ. Dời giờ dùng trạng thái "Rút ngắn" (SHORTENED, đổi giờ tiết) vì danh sách trạng thái theo PROMPT không có "dời giờ"; ghi chú nêu rõ.
- (4.9) Lịch thi kiểm tra: ngày thuộc học kỳ, không Chủ nhật, không trùng ngày nghỉ; buổi thi tự hiện trên TKB (resolver).
- (4.11) Khóa tài khoản thu hồi refresh token (đăng xuất ở lần làm mới token, tối đa 15 phút với access token hiện tại). Đặt lại mật khẩu sinh mật khẩu tạm ngẫu nhiên, hiện 1 lần, buộc đổi. Không cho tự khóa mình. Ma trận phân quyền chỉ xem (quyền cố định theo vai trò, kiểm tra ở backend).
- (4.12) Trang Cấu hình không thêm bảng thiết lập mới: hiển thị thông tin hệ thống, nút theme, liên kết tới các trang thiết lập, và chỗ quản trị MỞ KHÓA bảng điểm đã nộp (theo yêu cầu "Muốn sửa cần đề nghị quản trị mở khóa").

- (5.1) Gói JS chia theo trang (React.lazy) + tách vendor (react/data/forms); gói lớn nhất ~366 kB (react), hết cảnh báo 500 kB. Thẻ số liệu 2 cột trên điện thoại; lưới 1 cột dùng `grid-cols-1` để không bị nở quá khung; nút trạng thái điểm danh không xuống dòng (bảng cuộn ngang).
- (5.2) Thêm biến `--pri-btn` (#1a6ee0) cho nền nút/chip chính để chữ trắng đạt tương phản ≥4.5; theme Sáng đậm lại các màu chữ phụ/xanh/vàng/đỏ/cyan để ≥4.5 trên nền thẻ. Modal: bẫy Tab, Esc, trả focus; có liên kết "Bỏ qua tới nội dung chính"; ô tìm kiếm trên thanh trên có viền focus.
- (5.3) e2e nằm ở thư mục gốc `e2e/` + `playwright.config.ts`; globalSetup chạy `pnpm db:seed` để về dữ liệu mẫu (E2E_SKIP_SEED=1 để bỏ qua); chạy tuần tự 1 worker; API chạy với LOGIN_RATE_LIMIT=1000 chỉ trong e2e; các test sau dùng mật khẩu mới của HS2025113 do auth.spec.ts đặt (thứ tự file theo tên).
- (5.4) Job e2e trong CI dùng Postgres service + `cp .env.example .env` (biến DATABASE_URL/JWT_ACCESS_SECRET của job được ưu tiên); tải báo cáo khi lỗi. Mỗi vai trò đổi mật khẩu lần đầu ngay trong test (reseed đầu mỗi lần chạy).
- (6.1) Capacitor 8.6.3 (gói mới, không nâng major của gói cũ). `androidScheme: https` → origin `https://localhost` (Android) / `capacitor://localhost` (iOS) phải thêm vào CORS_ORIGINS. Build web cho app bắt buộc đặt `VITE_API_URL` tuyệt đối kết thúc bằng `/api` (script `build-web.mjs` kiểm tra), nên app không dùng proxy Vite. appId `vn.edu.saomai.truonghoc`.
- (6.2) Đã `cap add android` + `cap add ios` (mã nền tảng được commit; thư mục build/Pods bị bỏ qua). Tải file: `lib/download.ts` có nhánh app (Filesystem ghi vào Cache + Share mở bảng chia sẻ), plugin nạp động. `window.confirm` giữ nguyên vì WebView của Capacitor hỗ trợ hộp thoại JS. Không dùng `window.print`/`window.open`/clipboard trong mã web.
- (6.3) Không thử `gradlew assembleDebug` vì máy chưa có Android SDK (JDK 21 có sẵn); không tự tải SDK. Ghi rõ trong GD6.md và TONG_KET.md.

## Lỗi/việc còn tồn

- (GĐ6) Chưa build thử APK/iOS (thiếu Android SDK / macOS) — cần người dùng.
- (3.10) Chưa có Ban cán sự lớp / Ghi chú GVCN (cần thêm bảng nếu muốn).
- (4.3) Seed: một số GV sinh tự động bị phân 6 lớp × môn 4 tiết = vượt định mức; có thể cân bằng lại dữ liệu mẫu.

## Bước tiếp theo

Không còn việc trong checklist. Việc ngoài phạm vi (cần người dùng): cài Android SDK / dùng macOS để build thử app, triển khai lên máy chủ, xem mục "Việc còn tồn" trong `docs/reports/TONG_KET.md`.

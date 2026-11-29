/**
 * Đổi mã hành động trong nhật ký (VD "PUT /api/grade-sheets", "auth.login")
 * thành nhãn dễ đọc + nhóm để lọc trên trang Nhật ký hoạt động.
 */
const RULES: [RegExp, string, string][] = [
  // [mẫu, nhãn, nhóm]
  [/^auth\.login$/, 'Đăng nhập', 'auth'],
  [/^auth\.login_failed$/, 'Đăng nhập thất bại', 'auth'],
  [/^auth\.logout$/, 'Đăng xuất', 'auth'],
  [/^auth\.change_password$/, 'Đổi mật khẩu', 'auth'],
  [/^auth\./, 'Tài khoản', 'auth'],
  [/users\/[^/]+\/lock/, 'Khóa / mở khóa tài khoản', 'auth'],
  [/users\/[^/]+\/reset-password/, 'Đặt lại mật khẩu', 'auth'],
  [/^(POST|PUT|PATCH|DELETE) \/api\/users/, 'Sửa tài khoản', 'auth'],
  [/grade-sheets\/submit/, 'Nộp điểm', 'data'],
  [/grade-sheets\/unlock/, 'Mở khóa bảng điểm', 'data'],
  [/grade-sheets\/import/, 'Nhập điểm từ Excel', 'data'],
  [/^PUT \/api\/grade-sheets/, 'Lưu nháp điểm', 'data'],
  [/attendance\/class/, 'Điểm danh', 'data'],
  [/leave-requests\/[^/]+\/review/, 'Duyệt đơn xin nghỉ', 'data'],
  [/leave-requests/, 'Gửi đơn xin nghỉ', 'data'],
  [/homeroom\/conduct/, 'Đánh giá rèn luyện', 'data'],
  [/profile-update-requests\/[^/]+\/review/, 'Duyệt cập nhật hồ sơ', 'data'],
  [/profile-update-requests/, 'Yêu cầu cập nhật hồ sơ', 'data'],
  [/\/api\/students/, 'Cập nhật hồ sơ học sinh', 'data'],
  [/\/api\/teachers/, 'Cập nhật giáo viên / phân công', 'data'],
  [/\/api\/classes|\/api\/subjects/, 'Cập nhật lớp / môn', 'data'],
  [/\/api\/fees/, 'Học phí', 'data'],
  [/\/api\/(timetable|lesson-overrides)/, 'Sửa TKB', 'tkb'],
  [/\/api\/adjustments/, 'Điều chỉnh lịch', 'tkb'],
  [/\/api\/(school-years|semesters|periods|holidays|courses)/, 'Năm học & lịch', 'namhoc'],
  [/\/api\/exams/, 'Lịch thi', 'tb'],
  [/\/api\/(reminders|news|surveys)/, 'Thông báo & nhắc nhở', 'tb'],
  [/\/api\/settings/, 'Cấu hình', 'other'],
  [/^seed$/, 'Khởi tạo dữ liệu', 'other'],
];

export function describeAction(action: string): { label: string; category: string } {
  for (const [re, label, category] of RULES) if (re.test(action)) return { label, category };
  return { label: action, category: 'other' };
}

export const AUDIT_CATEGORIES: Record<string, string> = {
  auth: 'Tài khoản',
  data: 'Dữ liệu',
  tkb: 'TKB',
  namhoc: 'Năm học',
  tb: 'Thông báo',
  other: 'Khác',
};

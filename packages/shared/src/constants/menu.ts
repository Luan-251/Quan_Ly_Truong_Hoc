import type { Role } from './roles';

/**
 * Menu sidebar theo vai trò (giống bản mẫu docs/prototype).
 * `icon` là tên biểu tượng trong apps/web/src/components/ui/Icon.tsx.
 */
export interface MenuItem {
  key: string;
  label: string;
  icon: string;
}

export interface MenuGroup {
  /** Tiêu đề nhóm; rỗng = không có tiêu đề */
  title: string;
  items: MenuItem[];
}

export const MENUS: Record<Role, MenuGroup[]> = {
  STUDENT: [
    { title: '', items: [{ key: 'home', label: 'Trang chủ', icon: 'home' }] },
    {
      title: 'HỌC TẬP',
      items: [
        { key: 'thoi-khoa-bieu', label: 'Thời khóa biểu', icon: 'cal' },
        { key: 'ket-qua', label: 'Kết quả học tập', icon: 'chart' },
        { key: 'lich-thi', label: 'Lịch thi', icon: 'exam' },
        { key: 'chuyen-can', label: 'Chuyên cần', icon: 'att' },
      ],
    },
    {
      title: 'CÁ NHÂN',
      items: [
        { key: 'ho-so', label: 'Hồ sơ cá nhân', icon: 'id' },
        { key: 'hoc-phi', label: 'Học phí & khoản thu', icon: 'dollar' },
      ],
    },
    {
      title: 'LIÊN LẠC',
      items: [
        { key: 'so-lien-lac', label: 'Sổ liên lạc', icon: 'msg' },
        { key: 'nhac-nho', label: 'Nhắc nhở', icon: 'bell' },
        { key: 'khao-sat', label: 'Khảo sát', icon: 'survey' },
        { key: 'tin-tuc', label: 'Tin tức', icon: 'news' },
      ],
    },
  ],
  TEACHER: [
    { title: '', items: [{ key: 'home', label: 'Trang chủ', icon: 'home' }] },
    {
      title: 'GIẢNG DẠY',
      items: [
        { key: 'lich-day', label: 'Lịch dạy', icon: 'cal' },
        { key: 'nhap-diem', label: 'Nhập điểm', icon: 'edit' },
        { key: 'diem-danh', label: 'Điểm danh', icon: 'att' },
        { key: 'lop-chu-nhiem', label: 'Lớp chủ nhiệm', icon: 'users' },
        { key: 'lich-coi-thi', label: 'Lịch coi thi', icon: 'exam' },
      ],
    },
    {
      title: 'LIÊN LẠC',
      items: [
        { key: 'so-lien-lac', label: 'Sổ liên lạc', icon: 'msg' },
        { key: 'gui-nhac-nho', label: 'Gửi nhắc nhở', icon: 'bell' },
        { key: 'khao-sat', label: 'Khảo sát', icon: 'survey' },
        { key: 'tin-tuc', label: 'Tin tức', icon: 'news' },
      ],
    },
    { title: 'CÁ NHÂN', items: [{ key: 'ho-so', label: 'Hồ sơ cá nhân', icon: 'id' }] },
  ],
  ADMIN: [
    { title: 'TỔNG QUAN', items: [{ key: 'home', label: 'Bảng điều khiển', icon: 'home' }] },
    {
      title: 'QUẢN LÝ DỮ LIỆU',
      items: [
        { key: 'hoc-sinh', label: 'Hồ sơ học sinh', icon: 'id' },
        { key: 'giao-vien', label: 'Giáo viên', icon: 'users' },
        { key: 'lop-mon', label: 'Lớp & môn học', icon: 'book' },
      ],
    },
    {
      title: 'VẬN HÀNH',
      items: [
        { key: 'thoi-khoa-bieu', label: 'Thời khóa biểu & buổi học', icon: 'cal' },
        { key: 'nam-hoc', label: 'Năm học & khóa học', icon: 'layers' },
        { key: 'lich-thi', label: 'Lịch thi', icon: 'exam' },
        { key: 'thong-bao', label: 'Thông báo & nhắc nhở', icon: 'bell' },
      ],
    },
    {
      title: 'HỆ THỐNG',
      items: [
        { key: 'tai-khoan', label: 'Tài khoản & phân quyền', icon: 'key' },
        { key: 'nhat-ky', label: 'Nhật ký hoạt động', icon: 'log' },
        { key: 'cau-hinh', label: 'Cấu hình', icon: 'settings' },
      ],
    },
  ],
};

/** Tiền tố đường dẫn theo vai trò: /hs/..., /gv/..., /qt/... */
export const ROLE_PATH_PREFIX: Record<Role, string> = {
  STUDENT: 'hs',
  TEACHER: 'gv',
  ADMIN: 'qt',
};

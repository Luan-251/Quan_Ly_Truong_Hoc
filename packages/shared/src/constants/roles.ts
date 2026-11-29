/** Vai trò người dùng. Giá trị khớp với enum Role trong Prisma. */
export const ROLES = ['STUDENT', 'TEACHER', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  STUDENT: 'Học sinh',
  TEACHER: 'Giáo viên',
  ADMIN: 'Quản trị',
};

/** Nhãn ô nhập mã ở màn hình đăng nhập, theo từng vai trò. */
export const ROLE_LOGIN_LABELS: Record<Role, string> = {
  STUDENT: 'Mã học sinh',
  TEACHER: 'Mã giáo viên',
  ADMIN: 'Tài khoản quản trị',
};

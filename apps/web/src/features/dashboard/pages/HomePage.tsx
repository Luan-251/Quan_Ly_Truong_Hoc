import { AdminDashboardPage } from '@/features/admin/pages/AdminDashboardPage';
import { useCurrentUser } from '@/features/auth/store';
import { StudentHomePage } from './StudentHomePage';
import { TeacherHomePage } from './TeacherHomePage';

/** Trang chủ theo vai trò: học sinh / giáo viên / quản trị (bảng điều khiển). */
export function HomePage() {
  const user = useCurrentUser();
  if (!user) return null;
  if (user.role === 'STUDENT') return <StudentHomePage />;
  if (user.role === 'TEACHER') return <TeacherHomePage />;
  return <AdminDashboardPage />;
}

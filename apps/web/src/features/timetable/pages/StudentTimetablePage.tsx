import { crumbOf } from '@/app/menu';
import { useCurrentUser } from '@/features/auth/store';
import { CalendarPage } from '../components/CalendarPage';

/** Học sinh: Thời khóa biểu lớp (Tuần / Tháng) */
export function StudentTimetablePage() {
  const user = useCurrentUser();
  // subtitle dạng "Học sinh · 11A3" → lấy tên lớp
  const className = user?.subtitle.split('·')[1]?.trim() ?? '';
  return (
    <CalendarPage
      source="student"
      crumb={crumbOf('STUDENT', 'thoi-khoa-bieu')}
      title={className ? `Thời khóa biểu lớp ${className}` : 'Thời khóa biểu'}
      noun="Lịch học"
      contextLabel={className ? `Lớp ${className}` : 'Lớp của tôi'}
    />
  );
}

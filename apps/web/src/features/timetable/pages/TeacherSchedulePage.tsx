import { crumbOf } from '@/app/menu';
import { useTeacherProfile } from '@/features/profile/hooks';
import { CalendarPage } from '../components/CalendarPage';

/** Giáo viên: Lịch dạy của tôi (Tuần / Tháng) */
export function TeacherSchedulePage() {
  const profile = useTeacherProfile();
  const t = profile.data;
  return (
    <CalendarPage
      source="teacher"
      crumb={crumbOf('TEACHER', 'lich-day')}
      title="Lịch dạy của tôi"
      noun="Lịch dạy"
      contextLabel={t?.title ?? 'Lịch dạy'}
      countSuffix={t ? `định mức ${t.weeklyQuota}` : undefined}
      teacherView
    />
  );
}

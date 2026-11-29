import { InfoBox, LoadingState, PageHeader } from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { useTeacherProfile } from '@/features/profile/hooks';
import { ReminderComposer, type ReminderTarget } from '../components/ReminderComposer';

/** Giáo viên: Gửi nhắc nhở cho lớp mình dạy */
export function SendReminderPage() {
  const profile = useTeacherProfile();
  const classes = profile.data?.classes ?? [];
  const targets: ReminderTarget[] = [
    ...classes.map((c) => ({
      value: c.id,
      label: `Lớp ${c.name}${c.isHomeroom ? ' (chủ nhiệm)' : ''}`,
      payload: { target: 'CLASS' as const, classId: c.id },
    })),
    ...(classes.length > 1
      ? [{ value: 'all', label: 'Tất cả lớp tôi dạy', payload: { target: 'MY_CLASSES' as const } }]
      : []),
  ];
  return (
    <>
      <PageHeader crumb={crumbOf('TEACHER', 'gui-nhac-nho')} title="Gửi nhắc nhở" />
      {profile.isLoading ? <LoadingState /> : <ReminderComposer targets={targets} />}
      <InfoBox>
        Nhắc nhở hiện ngay ở mục Nhắc nhở của học sinh trong lớp (kèm số chưa xem trên menu). Cột
        &quot;Đã xem&quot; cho biết bao nhiêu học sinh đã mở.
      </InfoBox>
    </>
  );
}

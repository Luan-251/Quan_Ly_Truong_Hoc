import { STUDENT_STATUS_LABELS, formatDateKey } from '@school/shared';
import { Card, ErrorState, LoadingState } from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { errorMessage } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { ProfileView } from '../components/ProfileView';
import { useStudentProfile } from '../hooks';

/** Học sinh: Hồ sơ cá nhân */
export function StudentProfilePage() {
  const q = useStudentProfile();
  if (q.isLoading) return <LoadingState />;
  if (!q.data)
    return (
      <Card>
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      </Card>
    );
  const s = q.data;
  return (
    <ProfileView
      crumb={crumbOf('STUDENT', 'ho-so')}
      name={s.fullName}
      roleLabel={`Học sinh · Lớp ${s.class.name}`}
      avatarColor={s.avatarColor}
      status={STUDENT_STATUS_LABELS[s.status]}
      summary={[
        ['Mã học sinh', s.code],
        ['Năm học', s.schoolYearName.replace('–', ' – ')],
        ['Đăng nhập gần nhất', s.lastLoginAt ? formatDateTime(s.lastLoginAt) : '—'],
      ]}
      info={[
        {
          title: 'THÔNG TIN CÁ NHÂN',
          rows: [
            ['Họ và tên', s.fullName],
            ['Mã học sinh', s.code],
            ['Ngày sinh', formatDateKey(s.dateOfBirth)],
            ['Giới tính', s.gender === 'FEMALE' ? 'Nữ' : 'Nam'],
            ['Nơi sinh', s.placeOfBirth ?? ''],
            ['Dân tộc', s.ethnicity ?? ''],
            ['Địa chỉ', s.address ?? ''],
            ['Email', s.email ?? ''],
          ],
        },
        {
          title: 'GIA ĐÌNH',
          rows: [
            ['Phụ huynh', s.parentName ?? ''],
            ['SĐT phụ huynh', s.parentPhone ?? ''],
          ],
        },
      ]}
      second={{
        label: 'Học tập',
        sections: [
          {
            title: 'QUÁ TRÌNH HỌC TẬP',
            rows: [
              ['Lớp hiện tại', `${s.class.name} (${s.schoolYearName.replace('–', ' – ')})`],
              ...s.history.map((h): [string, string] => [
                `Năm ${h.schoolYearName.replace('–', ' – ')}`,
                `${h.className} · Học tập: ${h.academic ?? '—'} · Rèn luyện: ${h.conduct ?? '—'}`,
              ]),
              ['Tổ hợp môn', s.class.combination ?? ''],
              ['Niên khóa', s.cohort],
              ['GV chủ nhiệm', s.class.homeroomTeacher ?? ''],
              ['Trường THCS', s.previousSchool ?? ''],
            ],
          },
        ],
      }}
      fields={['Địa chỉ', 'Số điện thoại phụ huynh', 'Họ tên', 'Ngày sinh', 'Khác']}
    />
  );
}

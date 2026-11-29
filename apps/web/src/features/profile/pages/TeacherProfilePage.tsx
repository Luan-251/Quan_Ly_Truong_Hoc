import { TEACHER_STATUS_LABELS, formatDateKey } from '@school/shared';
import { Card, ErrorState, LoadingState } from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { errorMessage } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { ProfileView } from '../components/ProfileView';
import { useTeacherProfile } from '../hooks';

/** Giáo viên: Hồ sơ cá nhân */
export function TeacherProfilePage() {
  const q = useTeacherProfile();
  if (q.isLoading) return <LoadingState />;
  if (!q.data)
    return (
      <Card>
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      </Card>
    );
  const t = q.data;
  const homeroom = t.classes.find((c) => c.isHomeroom);
  return (
    <ProfileView
      crumb={crumbOf('TEACHER', 'ho-so')}
      name={t.fullName}
      roleLabel={`Giáo viên · Tổ ${t.department}`}
      avatarColor={t.avatarColor}
      status={TEACHER_STATUS_LABELS[t.status]}
      summary={[
        ['Mã giáo viên', t.code],
        ['Năm học', t.schoolYearName.replace('–', ' – ')],
        ['Đăng nhập gần nhất', t.lastLoginAt ? formatDateTime(t.lastLoginAt) : '—'],
      ]}
      info={[
        {
          title: 'THÔNG TIN CÁ NHÂN',
          rows: [
            ['Họ và tên', t.fullName],
            ['Mã giáo viên', t.code],
            ['Ngày sinh', t.dateOfBirth ? formatDateKey(t.dateOfBirth) : ''],
            ['Giới tính', t.gender === 'FEMALE' ? 'Nữ' : 'Nam'],
            ['Email', t.email ?? ''],
            ['Điện thoại', t.phone ?? ''],
            ['Địa chỉ', t.address ?? ''],
          ],
        },
        {
          title: 'CÔNG TÁC',
          rows: [
            ['Tổ chuyên môn', t.department],
            ['Chức vụ', t.position ?? ''],
            ['Ngày vào trường', t.joinedAt ? formatDateKey(t.joinedAt) : ''],
            ['Hạng chức danh', t.rank ?? ''],
          ],
        },
      ]}
      second={{
        label: 'Công tác',
        sections: [
          {
            title: `PHÂN CÔNG ${t.schoolYearName.replace('–', ' – ')}`,
            rows: [
              ['Môn giảng dạy', t.mainSubject?.name ?? ''],
              [
                'Lớp dạy',
                t.classes
                  .filter((c) => c.subjects.length)
                  .map((c) => c.name)
                  .join(', '),
              ],
              [
                'Chủ nhiệm',
                homeroom ? `${homeroom.name} (${homeroom.studentCount} học sinh)` : 'Không',
              ],
              ['Định mức', `${t.weeklyQuota} tiết/tuần`],
            ],
          },
          { title: 'TRÌNH ĐỘ', rows: [['Chuyên môn', t.qualification ?? '']] },
        ],
      }}
      fields={['Số điện thoại', 'Email', 'Địa chỉ', 'Họ tên', 'Ngày sinh', 'Khác']}
    />
  );
}

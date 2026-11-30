import { formatDateKey } from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Card,
  Donut,
  ErrorState,
  LoadingState,
  ScoreBars,
  Select,
  Sub,
  Table,
} from '@/components/ui';
import { menuPath } from '@/app/menu';
import { useTeachingSheets } from '@/features/grades/hooks';
import { useTeacherProfile } from '@/features/profile/hooks';
import { errorMessage } from '@/lib/api-client';
import { fmtScore } from '@/lib/score';
import {
  PersonCard,
  ProgressRows,
  QuickCard,
  ShortcutTiles,
  UnreadCard,
} from '../components/HomeParts';
import { useTeacherDashboard } from '../hooks';

const p = (key: string) => menuPath('TEACHER', key);

const TILES: [string, string, string][] = [
  ['lich-day', 'Lịch dạy', 'cal'],
  ['nhap-diem', 'Nhập điểm', 'edit'],
  ['diem-danh', 'Điểm danh', 'att'],
  ['lop-chu-nhiem', 'Lớp chủ nhiệm', 'users'],
  ['lich-coi-thi', 'Lịch coi thi', 'exam'],
  ['so-lien-lac', 'Sổ liên lạc', 'msg'],
  ['gui-nhac-nho', 'Gửi nhắc nhở', 'bell'],
  ['ho-so', 'Hồ sơ cá nhân', 'id'],
  ['khao-sat', 'Khảo sát', 'survey'],
];

/** Biểu đồ ĐTB môn của các lớp giáo viên dạy (chọn học kỳ) */
function ClassResultsCard({ semesters }: { semesters: { id: string; name: string }[] }) {
  const [sem, setSem] = useState(semesters[0]?.id);
  const q = useTeachingSheets(sem);
  const rows = q.data ?? [];
  const withAvg = rows.filter((r) => r.average !== null);
  const avg = withAvg.length
    ? withAvg.reduce((a, r) => a + (r.average as number), 0) / withAvg.length
    : null;
  const totalCells = rows.reduce((a, r) => a + r.studentCount, 0);
  const done = rows.reduce((a, r) => a + r.completeRegular, 0);
  return (
    <Card
      title="Kết quả học tập các lớp"
      actions={
        <Select
          aria-label="Học kỳ"
          value={sem}
          onChange={(e) => setSem(e.target.value)}
          options={semesters.map((s) => ({ value: s.id, label: s.name }))}
        />
      }
    >
      {q.isLoading ? (
        <LoadingState />
      ) : q.isError ? (
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      ) : (
        <>
          <div className="mb-1 flex flex-wrap gap-2">
            <Badge color="green">ĐTB các lớp: {fmtScore(avg)}</Badge>
            <Badge color="pri">
              Đủ điểm TX: {totalCells ? Math.round((done / totalCells) * 100) : 0}%
            </Badge>
            {rows.some((r) => r.status === 'DRAFT' || r.status === 'NONE') && (
              <Badge color="amber">Còn bảng điểm chưa nộp</Badge>
            )}
          </div>
          <ScoreBars
            label="Điểm trung bình môn theo lớp"
            items={rows.map((r) => ({
              label:
                rows.filter((x) => x.classId === r.classId).length > 1
                  ? `${r.className} ${r.subject.shortName}`
                  : r.className,
              value: r.average,
            }))}
          />
        </>
      )}
    </Card>
  );
}

/** Trang chủ giáo viên (theo các lớp đang dạy) */
export function TeacherHomePage() {
  const profile = useTeacherProfile();
  const dash = useTeacherDashboard();
  if (profile.isLoading || dash.isLoading) return <LoadingState />;
  if (!profile.data || !dash.data)
    return (
      <Card>
        <ErrorState
          message={errorMessage(profile.error ?? dash.error)}
          onRetry={() => {
            void profile.refetch();
            void dash.refetch();
          }}
        />
      </Card>
    );
  const t = profile.data;
  const d = dash.data;
  const homeroom = t.classes.find((c) => c.isHomeroom);
  return (
    <>
      <div className="grid grid-cols-1 gap-5 min-[1100px]:grid-cols-[minmax(0,1fr)_400px]">
        <PersonCard
          title="Thông tin giáo viên"
          name={t.fullName}
          avatarColor={t.avatarColor}
          detailsTo={p('ho-so')}
          columns={[
            [
              ['Mã giáo viên', t.code],
              ['Họ tên', t.fullName],
              ['Giới tính', t.gender === 'FEMALE' ? 'Nữ' : 'Nam'],
              ['Ngày sinh', t.dateOfBirth ? formatDateKey(t.dateOfBirth) : '—'],
              ['Email', t.email ?? '—'],
            ],
            [
              ['Tổ chuyên môn', t.department],
              ['Môn giảng dạy', t.mainSubject?.name ?? '—'],
              ['Chủ nhiệm', homeroom ? `Lớp ${homeroom.name}` : 'Không'],
              ['Trình độ', t.qualification ?? '—'],
              ['Số lớp đang dạy', `${t.classes.filter((c) => c.subjects.length).length} lớp`],
            ],
          ]}
        />
        <div className="flex flex-col gap-5">
          <UnreadCard count={d.unreadReminders} to={p('gui-nhac-nho')} />
          <div className="grid grid-cols-2 gap-4">
            <QuickCard
              to={p('lich-day')}
              tone="cyan"
              label="Lịch dạy trong tuần"
              value={d.lessonsThisWeek}
              unit="tiết"
            />
            <QuickCard
              to={p('lich-coi-thi')}
              tone="amber"
              label="Lịch coi thi trong tuần"
              value={d.proctorThisWeek}
              unit="buổi"
            />
          </div>
        </div>
      </div>
      <ShortcutTiles
        role="TEACHER"
        tiles={TILES}
        badges={{ 'lop-chu-nhiem': d.pendingLeaveRequests }}
      />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 min-[1100px]:grid-cols-[minmax(0,1.3fr)_320px_minmax(0,1fr)]">
        <ClassResultsCard semesters={d.semesters} />
        <Card title="Tiến độ giảng dạy">
          <Donut
            value={d.semesterLessons ? d.taught / d.semesterLessons : 0}
            big={`${d.taught}/${d.semesterLessons}`}
            sub="tiết học kỳ"
          />
          <ProgressRows
            rows={[
              ['Đã dạy', `${d.taught} tiết`, 'green'],
              ['Dạy bù sắp tới', `${d.makeupLessons} tiết`, 'amber'],
              ['Đơn xin nghỉ chờ duyệt', `${d.pendingLeaveRequests}`, 'pri'],
            ]}
          />
        </Card>
        <Card title="Lớp đang dạy">
          <Table
            maxHeight="max-h-[70dvh] md:max-h-80"
            rows={d.classes}
            rowKey={(c) => c.id}
            columns={[
              {
                key: 'c',
                header: 'Lớp / Môn',
                render: (c) => (
                  <>
                    <span className="text-xs text-pri">
                      {c.subjects.map((s) => `${s.code}-${c.name}`).join(', ') || c.name}
                    </span>
                    <div>
                      {c.subjects.map((s) => s.name).join(', ') || 'Sinh hoạt'} – {c.name}
                      {c.isHomeroom ? ' (Chủ nhiệm)' : ''}
                    </div>
                    <Sub>Phòng {c.room ?? '—'}</Sub>
                  </>
                ),
              },
              {
                key: 'n',
                header: 'Sĩ số',
                align: 'right',
                render: (c) => <span className="num">{c.studentCount}</span>,
              },
            ]}
          />
        </Card>
      </div>
    </>
  );
}

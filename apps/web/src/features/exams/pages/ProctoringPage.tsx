import { useQuery } from '@tanstack/react-query';
import {
  DAY_OF_WEEK_LABELS,
  addDays,
  formatDateKey,
  isoDayOfWeek,
  startOfWeek,
  todayKey,
  type ProctorItem,
} from '@school/shared';
import {
  Badge,
  Card,
  ErrorState,
  InfoBox,
  LoadingState,
  PageHeader,
  StatCard,
  Sub,
  Table,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';

/** Giáo viên: Lịch coi thi & chấm thi */
export function ProctoringPage() {
  const q = useQuery({
    queryKey: ['exams', 'proctoring'],
    queryFn: () => api.get<ProctorItem[]>('/exams/proctoring').then((r) => r.data),
  });
  const rows = q.data ?? [];
  const ws = startOfWeek(todayKey());
  const thisWeek = rows.filter((r) => r.date >= ws && r.date <= addDays(ws, 6)).length;
  return (
    <>
      <PageHeader
        crumb={crumbOf('TEACHER', 'lich-coi-thi')}
        title="Lịch coi thi & chấm thi"
        actions={<Badge color="pri">Năm học hiện tại</Badge>}
      />
      {q.isLoading ? (
        <LoadingState />
      ) : q.isError ? (
        <Card>
          <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
            <StatCard icon="exam" tone="amber" label="Buổi coi thi tuần này" value={thisWeek} />
            <StatCard icon="clock" tone="pri" label="Tổng buổi trong năm" value={rows.length} />
            <StatCard
              icon="check"
              tone="green"
              label="Sắp tới"
              value={rows.filter((r) => !r.done).length}
            />
          </div>
          <Card fill title="Lịch phân công">
            <Table
              caption="Lịch phân công coi thi"
              rows={rows}
              rowKey={(r) => r.id}
              empty="Chưa được phân công coi thi."
              columns={[
                {
                  key: 'd',
                  header: 'Ngày',
                  render: (r) => (
                    <span className="num">
                      {formatDateKey(r.date)}
                      <Sub>{DAY_OF_WEEK_LABELS[isoDayOfWeek(r.date)]}</Sub>
                    </span>
                  ),
                },
                {
                  key: 't',
                  header: 'Giờ',
                  render: (r) => <span className="num">{r.startTime}</span>,
                },
                {
                  key: 'x',
                  header: 'Kỳ thi / môn',
                  render: (r) => (
                    <>
                      {r.title} – {r.subjectName}
                      <Sub>{r.durationMinutes} phút</Sub>
                    </>
                  ),
                },
                { key: 's', header: 'Khối / lớp', render: (r) => r.scope },
                { key: 'r', header: 'Phòng', render: (r) => r.room ?? '—' },
                {
                  key: 'n',
                  header: 'Nhiệm vụ',
                  render: () => <Badge color="cyan">Giám thị</Badge>,
                },
                {
                  key: 'st',
                  header: 'Trạng thái',
                  render: (r) => (
                    <Badge color={r.done ? 'green' : 'amber'}>
                      {r.done ? 'Đã xong' : 'Sắp tới'}
                    </Badge>
                  ),
                },
              ]}
            />
          </Card>
          <InfoBox tone="cyan">
            Giám thị có mặt tại phòng hội đồng trước giờ thi 30 phút để nhận đề và túi bài thi.
            Không sử dụng điện thoại trong phòng thi. Muốn đổi lịch coi thi, nhắn quản trị qua Sổ
            liên lạc.
          </InfoBox>
        </>
      )}
    </>
  );
}

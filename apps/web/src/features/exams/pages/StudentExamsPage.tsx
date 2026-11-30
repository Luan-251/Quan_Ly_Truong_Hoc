import {
  DAY_OF_WEEK_LABELS,
  daysBetween,
  formatDateKey,
  isoDayOfWeek,
  todayKey,
  type ExamItem,
} from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Card,
  ErrorState,
  Icon,
  InfoBox,
  LoadingState,
  PageHeader,
  Sub,
  Table,
  Tabs,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { errorMessage } from '@/lib/api-client';
import { fmtGrade } from '@/lib/score';
import { useMyExams } from '../hooks';

const weekday = (d: string) => DAY_OF_WEEK_LABELS[isoDayOfWeek(d)];

/** Thẻ buổi thi sắp tới: ngày, môn, còn bao nhiêu ngày */
function UpcomingCard({ e }: { e: ExamItem }) {
  const left = daysBetween(todayKey(), e.date);
  return (
    <section
      className="rounded-[10px] border border-line bg-card px-5 pb-5 pt-4"
      style={{ borderTop: `3px solid ${e.subject.color}` }}
    >
      <div className="flex items-center gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="text-xs text-mut">
            {weekday(e.date)}, {formatDateKey(e.date)} · {e.startTime}
          </div>
          <div className="text-[17px] font-semibold">{e.subject.name}</div>
          <div className="text-xs">{e.title}</div>
        </div>
        <div className="text-center">
          <div className="num text-[30px] font-semibold leading-tight">{left}</div>
          <div className="text-xs text-mut">{left === 0 ? 'hôm nay' : 'ngày nữa'}</div>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-3.5 text-xs text-mut">
        <span className="inline-flex items-center gap-1">
          <Icon name="door" size={14} />
          {e.room ?? '—'}
        </span>
        <span className="inline-flex items-center gap-1">
          <Icon name="clock" size={14} />
          {e.durationMinutes} phút
        </span>
        <span>
          SBD: <b className="text-pri">{e.candidateNumber ?? '—'}</b>
        </span>
      </div>
    </section>
  );
}

/** Học sinh: Lịch thi & kiểm tra (sắp tới / đã thi) */
export function StudentExamsPage() {
  const q = useMyExams();
  const [tab, setTab] = useState<'upcoming' | 'done'>('upcoming');
  const all = q.data ?? [];
  const upcoming = all.filter((e) => !e.done);
  const done = all.filter((e) => e.done).reverse();
  const rows = tab === 'upcoming' ? upcoming : done;

  return (
    <>
      <PageHeader
        crumb={crumbOf('STUDENT', 'lich-thi')}
        title="Lịch thi & kiểm tra"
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
          {upcoming.length > 0 && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 min-[1100px]:grid-cols-3">
              {upcoming.slice(0, 3).map((e) => (
                <UpcomingCard key={e.id} e={e} />
              ))}
            </div>
          )}
          <Card fill title="Danh sách">
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                { value: 'upcoming', label: `Sắp tới (${upcoming.length})` },
                { value: 'done', label: `Đã thi (${done.length})` },
              ]}
            />
            <div className="h-3" />
            <Table
              caption="Lịch thi"
              rows={rows}
              rowKey={(e) => e.id}
              empty={tab === 'upcoming' ? 'Không có buổi thi sắp tới.' : 'Chưa có buổi thi nào.'}
              columns={[
                {
                  key: 'd',
                  header: 'Ngày',
                  render: (e) => (
                    <span className="num">
                      {formatDateKey(e.date)}
                      <Sub>{weekday(e.date)}</Sub>
                    </span>
                  ),
                },
                {
                  key: 't',
                  header: 'Giờ',
                  render: (e) => <span className="num">{e.startTime}</span>,
                },
                {
                  key: 's',
                  header: 'Môn',
                  render: (e) => (
                    <span className="inline-flex items-center gap-2">
                      <i className="h-2 w-2 rounded-sm" style={{ background: e.subject.color }} />
                      {e.subject.name}
                    </span>
                  ),
                },
                { key: 'k', header: 'Hình thức', render: (e) => e.title },
                {
                  key: 'm',
                  header: 'Thời gian',
                  align: 'center',
                  render: (e) => `${e.durationMinutes} phút`,
                },
                { key: 'r', header: 'Phòng', render: (e) => e.room ?? '—' },
                { key: 'sbd', header: 'SBD', render: (e) => e.candidateNumber ?? '—' },
                ...(tab === 'done'
                  ? [
                      {
                        key: 'sc',
                        header: 'Điểm',
                        align: 'center' as const,
                        render: (e: ExamItem) => (
                          <b className="num text-green">{fmtGrade(e.score)}</b>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </Card>
          <InfoBox tone="cyan" icon="alert">
            Có mặt trước giờ thi 15 phút, mang thẻ học sinh. Không mang điện thoại vào phòng thi.
            Học sinh vắng thi có lý do được bố trí thi bù theo lịch của phòng đào tạo.
          </InfoBox>
        </>
      )}
    </>
  );
}

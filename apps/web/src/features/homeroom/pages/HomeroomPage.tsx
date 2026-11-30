import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  RATING_LABELS,
  RATINGS,
  REQUEST_STATUS_LABELS,
  STUDENT_STATUS_LABELS,
  formatDateKey,
  type HomeroomInfo,
  type Rating,
} from '@school/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  KeyValue,
  LoadingState,
  Modal,
  PageHeader,
  StatCard,
  toast,
  ScrollArea,
} from '@/components/ui';
import { crumbOf, menuPath, normalize } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { toCsv } from '@/lib/csv';
import { saveBlob } from '@/lib/download';
import { fmtScore, scoreTextClass } from '@/lib/score';

type Student = HomeroomInfo['students'][number];
const REQ_COLOR = { PENDING: 'amber', APPROVED: 'green', REJECTED: 'red' } as const;

/** Giáo viên: Lớp chủ nhiệm — danh sách HS, rèn luyện, duyệt đơn xin nghỉ */
export function HomeroomPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const q = useQuery({
    queryKey: ['homeroom'],
    queryFn: () => api.get<HomeroomInfo>('/homeroom').then((r) => r.data),
    retry: false,
  });
  const review = useMutation({
    mutationFn: (v: { id: string; approve: boolean }) =>
      api.post(`/leave-requests/${v.id}/review`, { approve: v.approve }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['homeroom'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
  const conduct = useMutation({
    mutationFn: (v: { studentId: string; conduct: Rating }) => api.put('/homeroom/conduct', v),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['homeroom'] }),
  });
  const [search, setSearch] = useState('');
  const [detail, setDetail] = useState<Student | null>(null);

  if (q.isLoading) return <LoadingState />;
  if (q.isError || !q.data) {
    const forbidden = /chủ nhiệm/.test(errorMessage(q.error));
    return (
      <>
        <PageHeader crumb={crumbOf('TEACHER', 'lop-chu-nhiem')} title="Lớp chủ nhiệm" />
        <Card>
          {forbidden ? (
            <EmptyState icon="users" title="Bạn không chủ nhiệm lớp nào trong năm học này" />
          ) : (
            <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
          )}
        </Card>
      </>
    );
  }
  const d = q.data;
  const list = d.students.filter((s) =>
    normalize(`${s.fullName} ${s.code}`).includes(normalize(search)),
  );
  const pending = d.leaveRequests.filter((r) => r.status === 'PENDING').length;

  const exportCsv = () => {
    const csv = toCsv([
      [
        'STT',
        'Mã HS',
        'Họ và tên',
        'Giới tính',
        'Ngày sinh',
        'Phụ huynh',
        'Điện thoại',
        'TB tạm tính',
        'Vắng P',
        'Vắng K',
        'Rèn luyện',
      ],
      ...d.students.map((s, i) => [
        i + 1,
        s.code,
        s.fullName,
        s.gender === 'FEMALE' ? 'Nữ' : 'Nam',
        formatDateKey(s.dateOfBirth),
        s.parentName ?? '',
        s.parentPhone ?? '',
        s.average === null ? '' : fmtScore(s.average),
        s.excused,
        s.unexcused,
        s.conduct ? RATING_LABELS[s.conduct] : '',
      ]),
    ]);
    saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `DanhSach-${d.className}.csv`);
  };

  return (
    <>
      <PageHeader
        crumb={crumbOf('TEACHER', 'lop-chu-nhiem')}
        title={`Lớp chủ nhiệm ${d.className}`}
        actions={
          <>
            <Button icon="bell" onClick={() => navigate(menuPath('TEACHER', 'gui-nhac-nho'))}>
              Gửi nhắc nhở cho lớp
            </Button>
            <Button icon="download" onClick={exportCsv}>
              Xuất danh sách
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1100px]:grid-cols-4">
        <StatCard
          icon="users"
          tone="pri"
          label="Sĩ số"
          value={`${d.students.length} (${d.students.filter((s) => s.gender === 'FEMALE').length} nữ)`}
        />
        <StatCard
          icon="star"
          tone="green"
          label={`ĐTB ≥ 8.0 (${d.semester?.name ?? ''})`}
          value={d.students.filter((s) => (s.average ?? 0) >= 8).length}
        />
        <StatCard
          icon="alert"
          tone="red"
          label="Vắng không phép (năm học)"
          value={`${d.students.reduce((a, s) => a + s.unexcused, 0)} buổi`}
        />
        <StatCard icon="note" tone="amber" label="Đơn chờ duyệt" value={pending} />
      </div>
      <div className="grid grid-cols-1 gap-5 md:min-h-0 md:flex-1 md:grid-rows-[minmax(0,2fr)_minmax(0,1fr)] min-[1100px]:grid-cols-[minmax(0,1fr)_400px] min-[1100px]:grid-rows-[minmax(0,1fr)]">
        <Card fill title="Danh sách học sinh">
          <input
            className="input mb-3 shrink-0"
            placeholder="Tìm theo tên hoặc mã..."
            aria-label="Tìm học sinh"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="relative min-h-0 max-h-[70dvh] overflow-auto md:max-h-none">
            <table className="w-full border-collapse text-[13px]">
              <caption className="sr-only">Danh sách học sinh lớp chủ nhiệm</caption>
              <thead>
                <tr>
                  {['STT', 'Học sinh', 'Ngày sinh', 'TB tạm tính', 'Vắng P/K', 'Rèn luyện', ''].map(
                    (h, i, a) => (
                      <th
                        key={i}
                        scope="col"
                        className={cn(
                          'sticky top-0 z-[2] whitespace-nowrap bg-card2 px-3 py-2.5 text-left font-medium text-mut',
                          i === 0 && 'left-0 z-[3] min-w-12 rounded-l-md',
                          i === 1 && 'left-12 z-[3]',
                          i === a.length - 1 && 'rounded-r-md',
                        )}
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {list.map((s, i) => (
                  <tr key={s.studentId}>
                    <td className="num sticky left-0 z-[1] min-w-12 border-b border-line bg-card px-3 py-2">
                      {i + 1}
                    </td>
                    <td className="sticky left-12 z-[1] border-b border-line bg-card px-3 py-2">
                      <div className="flex min-w-[170px] items-center gap-2.5">
                        <Avatar name={s.fullName} color={s.avatarColor} size={28} />
                        <div>
                          <div>{s.fullName}</div>
                          <div className="text-[11px] text-mut">{s.code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="num border-b border-line px-3 py-2">
                      {formatDateKey(s.dateOfBirth)}
                    </td>
                    <td className="border-b border-line px-3 py-2 text-center">
                      <b className={cn('num', scoreTextClass(s.average))}>{fmtScore(s.average)}</b>
                    </td>
                    <td className="num border-b border-line px-3 py-2 text-center">
                      {s.excused}/
                      <span className={s.unexcused ? 'text-red' : ''}>{s.unexcused}</span>
                    </td>
                    <td className="border-b border-line px-3 py-2">
                      <select
                        className="input w-auto cursor-pointer py-1.5"
                        aria-label={`Rèn luyện của ${s.fullName}`}
                        value={s.conduct ?? ''}
                        onChange={(e) =>
                          conduct.mutate(
                            { studentId: s.studentId, conduct: e.target.value as Rating },
                            {
                              onSuccess: () => toast(`Đã cập nhật rèn luyện ${s.fullName}`),
                              onError: (err) => toast(errorMessage(err), 'error'),
                            },
                          )
                        }
                      >
                        {!s.conduct && <option value="">—</option>}
                        {RATINGS.map((r) => (
                          <option key={r} value={r}>
                            {RATING_LABELS[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="border-b border-line px-3 py-2">
                      <Button size="sm" onClick={() => setDetail(s)}>
                        Chi tiết
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card fill title="Đơn xin nghỉ">
          <ScrollArea fill>
            {d.leaveRequests.length === 0 && <div className="py-4 text-mut">Chưa có đơn nào.</div>}
            {d.leaveRequests.map((r) => (
              <div
                key={r.id}
                className="flex items-start gap-3 border-b border-line py-3 last:border-b-0"
              >
                <span
                  className="grid h-[34px] w-[34px] flex-none place-items-center rounded-lg"
                  style={{
                    color: `var(--${REQ_COLOR[r.status]})`,
                    background: `color-mix(in srgb, var(--${REQ_COLOR[r.status]}) 15%, transparent)`,
                  }}
                >
                  <Icon name="note" size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px]">
                    {r.studentName} · {formatDateKey(r.fromDate)}
                    {r.toDate !== r.fromDate ? ` – ${formatDateKey(r.toDate)}` : ''}
                  </div>
                  <div className="text-xs text-mut">
                    {r.session === 'MORNING'
                      ? 'Buổi sáng'
                      : r.session === 'AFTERNOON'
                        ? 'Buổi chiều'
                        : 'Cả ngày'}{' '}
                    · {r.reason}
                    {r.submittedBy ? ` · ${r.submittedBy}` : ''}
                  </div>
                  {r.status === 'PENDING' && (
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        loading={review.isPending}
                        onClick={() =>
                          review.mutate(
                            { id: r.id, approve: true },
                            {
                              onSuccess: () => toast('Đã duyệt đơn, học sinh nhận được thông báo'),
                              onError: (e) => toast(errorMessage(e), 'error'),
                            },
                          )
                        }
                      >
                        Duyệt
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          review.mutate(
                            { id: r.id, approve: false },
                            {
                              onSuccess: () => toast('Đã từ chối đơn', 'warning'),
                              onError: (e) => toast(errorMessage(e), 'error'),
                            },
                          )
                        }
                      >
                        Từ chối
                      </Button>
                    </div>
                  )}
                </div>
                {r.status !== 'PENDING' && (
                  <Badge color={REQ_COLOR[r.status]}>{REQUEST_STATUS_LABELS[r.status]}</Badge>
                )}
              </div>
            ))}
          </ScrollArea>
        </Card>
      </div>
      <Modal
        open={!!detail}
        title={detail?.fullName ?? ''}
        onClose={() => setDetail(null)}
        footer={
          <>
            <Button
              icon="msg"
              onClick={() =>
                navigate(`${menuPath('TEACHER', 'so-lien-lac')}?voi=${detail?.userId ?? ''}`)
              }
            >
              Nhắn phụ huynh
            </Button>
            <Button variant="primary" onClick={() => setDetail(null)}>
              Đóng
            </Button>
          </>
        }
      >
        {detail && (
          <>
            <div className="flex items-center gap-4">
              <Avatar name={detail.fullName} color={detail.avatarColor} size={64} />
              <div className="flex flex-col gap-1">
                <KeyValue label="Mã HS" value={detail.code} />
                <KeyValue label="Ngày sinh" value={formatDateKey(detail.dateOfBirth)} />
                <KeyValue label="Giới tính" value={detail.gender === 'FEMALE' ? 'Nữ' : 'Nam'} />
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <KeyValue label="Phụ huynh" value={detail.parentName ?? '—'} />
              <KeyValue label="Điện thoại" value={detail.parentPhone ?? '—'} />
              <KeyValue label="TB tạm tính" value={fmtScore(detail.average)} />
              <KeyValue label="Vắng P / K" value={`${detail.excused} / ${detail.unexcused}`} />
              <KeyValue label="Trạng thái" value={STUDENT_STATUS_LABELS[detail.status]} />
              <KeyValue
                label="Rèn luyện"
                value={detail.conduct ? RATING_LABELS[detail.conduct] : '—'}
              />
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

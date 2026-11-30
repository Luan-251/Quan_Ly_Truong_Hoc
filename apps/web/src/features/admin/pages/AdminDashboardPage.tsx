import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DAY_OF_WEEK_LABELS,
  LESSON_STATUS_LABELS,
  formatDateKey,
  isoDayOfWeek,
  type AdminDashboard,
} from '@school/shared';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Icon,
  LoadingState,
  PageHeader,
  StatCard,
  toast,
  type BadgeColor,
  ScrollArea,
} from '@/components/ui';
import { crumbOf, menuPath } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';

const p = (k: string) => menuPath('ADMIN', k);
const STATUS_COLOR: Record<string, BadgeColor> = {
  SWAPPED: 'amber',
  MAKEUP: 'amber',
  SHORTENED: 'amber',
  MOVED: 'red',
  CANCELLED: 'red',
  ACTIVITY: 'purple',
  NORMAL: 'pri',
};
const pct = (v: number) => `${(v * 100).toFixed(1).replace('.', ',')}%`;

/** Quản trị: Bảng điều khiển */
export function AdminDashboardPage() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['dashboard', 'admin'],
    queryFn: () => api.get<AdminDashboard>('/dashboard/admin').then((r) => r.data),
  });
  const review = useMutation({
    mutationFn: (v: { id: string; approve: boolean }) =>
      api.post(`/profile-update-requests/${v.id}/review`, { approve: v.approve }),
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: ['dashboard', 'admin'] });
      toast(
        v.approve
          ? 'Đã duyệt. Nhớ cập nhật hồ sơ ở mục Hồ sơ học sinh / Giáo viên.'
          : 'Đã từ chối, người gửi nhận được thông báo',
        v.approve ? 'success' : 'warning',
      );
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });

  if (q.isLoading) return <LoadingState />;
  if (!q.data)
    return (
      <Card>
        <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
      </Card>
    );
  const d = q.data;
  return (
    <>
      <PageHeader
        crumb={crumbOf('ADMIN', 'home')}
        title="Bảng điều khiển"
        actions={
          <Badge color="cyan">
            {DAY_OF_WEEK_LABELS[isoDayOfWeek(d.today)]}, {formatDateKey(d.today)} · Tuần{' '}
            {d.schoolWeek}
            {d.semesterName ? ` · ${d.semesterName}` : ''}
          </Badge>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1100px]:grid-cols-4">
        <StatCard
          icon="users"
          tone="pri"
          label="Học sinh"
          value={d.students.toLocaleString('vi-VN')}
          sub={`${d.classes} lớp · 3 khối`}
        />
        <StatCard
          icon="id"
          tone="purple"
          label="Giáo viên"
          value={d.teachers}
          sub={`${d.departments} tổ chuyên môn`}
        />
        <StatCard
          icon="cal"
          tone="green"
          label="Tiết học tuần này"
          value={d.lessonsThisWeek.toLocaleString('vi-VN')}
          sub={`${d.adjustedLessons} tiết có điều chỉnh`}
        />
        <StatCard icon="att" tone="amber" label="Chuyên cần 7 ngày" value={pct(d.attendanceRate)} />
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 min-[1100px]:grid-cols-[minmax(0,1.3fr)_320px_minmax(0,1fr)]">
        <Card
          title="Điều chỉnh buổi học tuần này"
          actions={
            <Link to={p('thoi-khoa-bieu')} className="text-xs text-pri">
              Quản lý TKB
            </Link>
          }
        >
          {d.overrides.length === 0 && <div className="text-xs text-mut">Chưa có điều chỉnh.</div>}
          {d.overrides.slice(0, 6).map((o) => (
            <div
              key={o.id}
              className="flex items-start gap-3 border-b border-line py-3 last:border-b-0"
            >
              <span className="grid h-[34px] w-[34px] flex-none place-items-center rounded-lg bg-card2 text-amber">
                <Icon name="clock" size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px]">
                  {o.className} · {o.subjectName ?? 'Tiết học'}
                </div>
                <div className="text-xs text-mut">
                  {DAY_OF_WEEK_LABELS[isoDayOfWeek(o.date)]} {formatDateKey(o.date)} · Tiết{' '}
                  {o.periodNumber}
                  {o.note ? ` · ${o.note}` : ''}
                </div>
              </div>
              <Badge color={STATUS_COLOR[o.status] ?? 'pri'}>
                {LESSON_STATUS_LABELS[o.status]}
              </Badge>
            </div>
          ))}
          {d.overrides.length > 6 && (
            <div className="pt-2 text-xs text-mut">+{d.overrides.length - 6} tiết khác</div>
          )}
        </Card>
        <Card
          title="Yêu cầu chờ xử lý"
          actions={<Badge color="amber">{d.pendingUpdates.length} mới</Badge>}
        >
          <ScrollArea className="md:max-h-80">
            {d.pendingUpdates.length === 0 && (
              <div className="text-xs text-mut">Đã xử lý hết yêu cầu cập nhật hồ sơ.</div>
            )}
            {d.pendingUpdates.map((u) => (
              <div key={u.id} className="border-b border-line py-3 last:border-b-0">
                <div className="text-[13px]">
                  {u.userName} ({u.username}) · {u.field}
                </div>
                <div className="text-xs text-mut">{u.value}</div>
                <div className="mt-2 flex gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => review.mutate({ id: u.id, approve: true })}
                  >
                    Duyệt
                  </Button>
                  <Button size="sm" onClick={() => review.mutate({ id: u.id, approve: false })}>
                    Từ chối
                  </Button>
                </div>
              </div>
            ))}
            {d.pendingFees > 0 && (
              <div className="mt-3 text-xs text-mut">
                {d.pendingFees} khoản học phí đang chờ đối soát chuyển khoản.
              </div>
            )}
          </ScrollArea>
        </Card>
        <Card title="Chuyên cần theo khối">
          {d.attendanceByGrade.map((g) => (
            <div key={g.grade} className="mb-3.5 flex flex-col gap-1.5">
              <div className="flex">
                <span className="flex-1">Khối {g.grade}</span>
                <b className="num">{pct(g.rate)}</b>
              </div>
              <div className="h-2 overflow-hidden rounded bg-track">
                <i
                  className="block h-full rounded bg-green"
                  style={{ width: `${Math.max(0, Math.min(1, (g.rate - 0.9) / 0.1)) * 100}%` }}
                />
              </div>
            </div>
          ))}
          <div className="text-xs text-dim">7 ngày gần nhất · thang hiển thị 90–100%</div>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card title="Lối tắt">
          <div className="grid grid-cols-3 gap-3.5">
            {(
              [
                ['thoi-khoa-bieu', 'Sửa TKB', 'cal'],
                ['nam-hoc', 'Ngày nghỉ & học bù', 'layers'],
                ['hoc-sinh', 'Hồ sơ học sinh', 'id'],
                ['thong-bao', 'Gửi thông báo', 'bell'],
                ['lich-thi', 'Lịch thi', 'exam'],
                ['tai-khoan', 'Phân quyền', 'key'],
              ] as const
            ).map(([k, l, i]) => (
              <Link
                key={k}
                to={p(k)}
                className="flex flex-col items-center gap-3 rounded-lg border border-transparent bg-card2 px-2 pb-4 pt-5 text-center text-[13px] text-txt no-underline hover:border-line2"
              >
                <span className="text-pri">
                  <Icon name={i} size={28} />
                </span>
                {l}
              </Link>
            ))}
          </div>
        </Card>
        <Card
          title="Hoạt động gần đây"
          actions={
            <Link to={p('nhat-ky')} className="text-xs text-pri">
              Xem nhật ký
            </Link>
          }
        >
          <ScrollArea className="md:max-h-80">
            {d.recentLogs.map((l) => (
              <div
                key={l.id}
                className="flex items-start gap-3 border-b border-line py-2.5 last:border-b-0"
              >
                <span className="num w-[110px] flex-none text-xs text-mut">
                  {formatDateTime(l.createdAt)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px]">{l.label}</div>
                  <div className="truncate text-xs text-mut">{l.detail ?? l.action}</div>
                </div>
                <span className="text-xs text-dim">{l.username ?? 'hệ thống'}</span>
              </div>
            ))}
          </ScrollArea>
        </Card>
      </div>
    </>
  );
}

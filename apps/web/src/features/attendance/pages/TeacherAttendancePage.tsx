import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  todayKey,
  type AttendanceStatus,
  type ClassAttendance,
  type SaveAttendanceInput,
} from '@school/shared';
import { useEffect, useState } from 'react';
import {
  Avatar,
  Button,
  Card,
  DatePicker,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  Select,
  StatCard,
  toast,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { useTeacherProfile } from '@/features/profile/hooks';
import { api, errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';

type Row = ClassAttendance['students'][number];

const OPTIONS: { value: AttendanceStatus; label: string; tone: string }[] = [
  { value: 'PRESENT', label: 'Có mặt', tone: 'green' },
  { value: 'EXCUSED', label: 'Vắng P', tone: 'amber' },
  { value: 'UNEXCUSED', label: 'Vắng K', tone: 'red' },
  { value: 'LATE', label: 'Muộn', tone: 'purple' },
];

/** Nhóm nút trạng thái điểm danh của một học sinh */
function StatusPicker({
  name,
  value,
  onChange,
}: {
  name: string;
  value: AttendanceStatus;
  onChange: (v: AttendanceStatus) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={`Trạng thái của ${name}`}
      className="inline-flex flex-nowrap gap-0.5 whitespace-nowrap rounded-[7px] border border-line bg-card p-[3px]"
    >
      {OPTIONS.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-[5px] px-2 py-1 text-xs font-semibold',
              !on && 'text-mut hover:text-txt',
            )}
            style={
              on
                ? {
                    color: `var(--${o.tone})`,
                    background: `color-mix(in srgb, var(--${o.tone}) 20%, transparent)`,
                  }
                : undefined
            }
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Giáo viên: Điểm danh theo ngày và tiết */
export function TeacherAttendancePage() {
  const profile = useTeacherProfile();
  const classes = profile.data?.classes ?? [];
  const [classId, setClassId] = useState<string | undefined>();
  const [date, setDate] = useState(todayKey());
  const [period, setPeriod] = useState(1);
  const cls =
    classes.find((c) => c.id === classId) ?? classes.find((c) => c.isHomeroom) ?? classes[0];
  const qc = useQueryClient();
  const key = ['attendance', 'class', cls?.id, date, period];
  const q = useQuery({
    queryKey: key,
    queryFn: () =>
      api
        .get<ClassAttendance>('/attendance/class', {
          params: { classId: cls?.id, date, period },
        })
        .then((r) => r.data),
    enabled: !!cls && !!date,
  });
  const save = useMutation({
    mutationFn: (input: SaveAttendanceInput) =>
      api.put<ClassAttendance>('/attendance/class', input).then((r) => r.data),
    onSuccess: (data) => qc.setQueryData(key, data),
  });
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    if (q.data) setRows(q.data.students);
  }, [q.data]);

  const count = (s: AttendanceStatus) => rows.filter((r) => r.status === s).length;
  const set = (id: string, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.studentId === id ? { ...r, ...patch } : r)));

  const submit = async () => {
    if (!cls) return;
    try {
      await save.mutateAsync({
        classId: cls.id,
        date,
        periodNumber: period,
        records: rows.map((r) => ({ studentId: r.studentId, status: r.status, note: r.note })),
      });
      toast('Đã lưu điểm danh, học sinh vắng sẽ nhận thông báo');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <>
      <PageHeader
        crumb={crumbOf('TEACHER', 'diem-danh')}
        title="Điểm danh"
        actions={
          <>
            {classes.length > 0 && (
              <Select
                aria-label="Lớp"
                value={cls?.id}
                onChange={(e) => {
                  setClassId(e.target.value);
                  const c = classes.find((x) => x.id === e.target.value);
                  if (period === 0 && !c?.isHomeroom) setPeriod(1);
                }}
                options={classes.map((c) => ({
                  value: c.id,
                  label: `Lớp ${c.name}${c.isHomeroom ? ' (chủ nhiệm)' : ''}`,
                }))}
              />
            )}
            <DatePicker
              ariaLabel="Ngày điểm danh"
              value={date}
              onChange={(v) => v && setDate(v)}
              className="w-[170px]"
            />
            <Select
              aria-label="Tiết"
              value={String(period)}
              onChange={(e) => setPeriod(Number(e.target.value))}
              options={[
                ...(cls?.isHomeroom ? [{ value: '0', label: 'Cả ngày' }] : []),
                ...Array.from({ length: 9 }, (_, i) => ({
                  value: String(i + 1),
                  label: `Tiết ${i + 1}`,
                })),
              ]}
            />
          </>
        }
      />
      {profile.isLoading ? (
        <LoadingState />
      ) : !cls ? (
        <Card>
          <EmptyState icon="users" title="Bạn chưa được phân công lớp nào" />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1100px]:grid-cols-4">
            <StatCard icon="check" tone="green" label="Có mặt" value={count('PRESENT')} />
            <StatCard icon="alert" tone="amber" label="Vắng có phép" value={count('EXCUSED')} />
            <StatCard icon="alert" tone="red" label="Vắng không phép" value={count('UNEXCUSED')} />
            <StatCard icon="clock" tone="purple" label="Đi muộn" value={count('LATE')} />
          </div>
          <Card
            fill
            title={`Danh sách lớp ${cls.name} · ${rows.length} học sinh`}
            actions={
              <div className="flex flex-wrap items-center gap-2.5">
                {q.data?.savedAt && (
                  <span className="text-xs text-mut">Đã lưu {formatDateTime(q.data.savedAt)}</span>
                )}
                <Button
                  icon="check"
                  onClick={() => setRows((rs) => rs.map((r) => ({ ...r, status: 'PRESENT' })))}
                >
                  Tất cả có mặt
                </Button>
                <Button variant="primary" loading={save.isPending} onClick={() => void submit()}>
                  Lưu điểm danh
                </Button>
              </div>
            }
          >
            {q.isLoading ? (
              <LoadingState />
            ) : q.isError ? (
              <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
            ) : (
              <div className="relative min-h-0 max-h-[70dvh] overflow-auto md:max-h-none">
                <table className="w-full border-collapse text-[13px]">
                  <caption className="sr-only">Danh sách điểm danh</caption>
                  <thead>
                    <tr>
                      {['STT', 'Học sinh', 'Trạng thái', 'Ghi chú'].map((h, i, a) => (
                        <th
                          key={h}
                          scope="col"
                          className={cn(
                            'sticky top-0 z-[2] whitespace-nowrap bg-card2 px-3 py-2.5 text-left font-medium text-mut',
                            i === 0 && 'left-0 z-[3] min-w-12 rounded-l-md text-center',
                            i === 1 && 'left-12 z-[3]',
                            i === a.length - 1 && 'rounded-r-md',
                          )}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.studentId}>
                        <td className="num sticky left-0 z-[1] min-w-12 border-b border-line bg-card px-3 py-2 text-center">
                          {i + 1}
                        </td>
                        <td className="sticky left-12 z-[1] border-b border-line bg-card px-3 py-2">
                          <div className="flex min-w-[180px] items-center gap-2.5">
                            <Avatar name={r.fullName} color={r.avatarColor} size={28} />
                            <div>
                              <div>{r.fullName}</div>
                              <div className="text-[11px] text-mut">{r.code}</div>
                            </div>
                          </div>
                        </td>
                        <td className="border-b border-line px-3 py-2">
                          <StatusPicker
                            name={r.fullName}
                            value={r.status}
                            onChange={(v) => set(r.studentId, { status: v })}
                          />
                        </td>
                        <td className="border-b border-line px-3 py-2">
                          <input
                            className="input min-w-[160px] px-2.5 py-1.5"
                            placeholder="—"
                            aria-label={`Ghi chú cho ${r.fullName}`}
                            maxLength={200}
                            value={r.note}
                            onChange={(e) => set(r.studentId, { note: e.target.value })}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}
    </>
  );
}

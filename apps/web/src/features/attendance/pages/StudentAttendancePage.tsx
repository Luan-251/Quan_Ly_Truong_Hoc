import { zodResolver } from '@hookform/resolvers/zod';
import {
  ATTENDANCE_LABELS,
  REQUEST_STATUS_LABELS,
  addDays,
  formatDateKey,
  isoDayOfWeek,
  leaveRequestSchema,
  monthRange,
  todayKey,
  type AttendanceStatus,
  type DateKey,
  type LeaveRequestInput,
  type MyAttendance,
} from '@school/shared';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { z } from 'zod';
import {
  Badge,
  Button,
  Card,
  DatePicker,
  ErrorState,
  Icon,
  InfoBox,
  Legend,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  StatCard,
  Table,
  toast,
  type BadgeColor,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { useStudentProfile } from '@/features/profile/hooks';
import { useSchoolYear } from '@/features/timetable/hooks';
import { errorMessage, fieldErrors } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { useCreateLeave, useMyAttendance } from '../hooks';

const STATUS_COLOR: Record<AttendanceStatus, string> = {
  PRESENT: 'var(--green)',
  EXCUSED: 'var(--amber)',
  UNEXCUSED: 'var(--red)',
  LATE: 'var(--purple)',
};
const STATUS_BADGE: Record<AttendanceStatus, BadgeColor> = {
  PRESENT: 'green',
  EXCUSED: 'amber',
  UNEXCUSED: 'red',
  LATE: 'purple',
};
const REQ_BADGE = { PENDING: 'amber', APPROVED: 'green', REJECTED: 'red' } as const;
const SESSION_LABEL = { MORNING: 'Buổi sáng', AFTERNOON: 'Buổi chiều', EVENING: 'Buổi tối' };

/** Lịch tháng chuyên cần: mỗi ngày một vạch màu theo trạng thái */
function AttendanceMonth({
  ym,
  data,
  isHoliday,
}: {
  ym: string;
  data: MyAttendance;
  isHoliday: (d: DateKey) => boolean;
}) {
  const [y, m] = ym.split('-').map(Number) as [number, number];
  const { from, to } = monthRange(y, m);
  const today = todayKey();
  const cells: (DateKey | null)[] = Array.from({ length: isoDayOfWeek(from) - 1 }, () => null);
  for (let k = from; k <= to; k = addDays(k, 1)) cells.push(k);
  const byDate = new Map(data.records.map((r) => [r.date, r.status]));
  return (
    <>
      <div className="grid grid-cols-7 gap-1.5">
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((x) => (
          <div key={x} className="text-center text-[11px] font-semibold text-mut">
            {x}
          </div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={`x${i}`} />;
          const st = byDate.get(d);
          const off = isoDayOfWeek(d) === 7 || isHoliday(d);
          const future = d > today;
          return (
            <div
              key={d}
              className={cn(
                'flex aspect-[1.4] flex-col justify-between rounded-md bg-card2 p-1.5 text-xs',
                d === today && 'outline outline-2 outline-pri',
                (off || future) && 'opacity-45',
              )}
              title={st ? ATTENDANCE_LABELS[st] : undefined}
            >
              <span className="num">{Number(d.slice(8))}</span>
              {st ? (
                <i className="block h-1 rounded-sm" style={{ background: STATUS_COLOR[st] }} />
              ) : off ? (
                <span className="text-[10px] text-dim">
                  {isoDayOfWeek(d) === 7 ? 'CN' : 'Nghỉ'}
                </span>
              ) : !future ? (
                <i className="block h-1 rounded-sm" style={{ background: '#1ed38a55' }} />
              ) : (
                <span />
              )}
            </div>
          );
        })}
      </div>
      <Legend
        className="mt-3"
        items={[
          ['#1ed38a', 'Có mặt'],
          ['var(--amber)', 'Vắng có phép'],
          ['var(--red)', 'Vắng không phép'],
          ['var(--purple)', 'Đi muộn'],
        ]}
      />
    </>
  );
}

/** Hộp gửi đơn xin nghỉ (gửi GVCN duyệt) */
function LeaveForm({
  open,
  onClose,
  parentName,
  homeroom,
}: {
  open: boolean;
  onClose: () => void;
  parentName: string | null;
  homeroom: string | null;
}) {
  const create = useCreateLeave();
  const writers = [...(parentName ? [`Phụ huynh – ${parentName}`] : []), 'Học sinh'];
  // Kiểu dữ liệu trước khi kiểm tra (input) khác sau khi kiểm tra (output) vì có giá trị mặc định
  const form = useForm<z.input<typeof leaveRequestSchema>, unknown, LeaveRequestInput>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: {
      fromDate: todayKey(),
      toDate: todayKey(),
      session: null,
      reason: '',
      submittedBy: writers[0],
    },
  });
  const errs = form.formState.errors;
  const submit = form.handleSubmit(async (v) => {
    try {
      await create.mutateAsync(v);
      toast('Đã gửi đơn, GVCN sẽ phản hồi qua Sổ liên lạc');
      form.reset();
      onClose();
    } catch (e) {
      const fe = fieldErrors(e);
      Object.entries(fe).forEach(([k, msg]) =>
        form.setError(k as keyof LeaveRequestInput, { message: msg }),
      );
      if (!Object.keys(fe).length) toast(errorMessage(e), 'error');
    }
  });
  return (
    <Modal
      open={open}
      title="Đơn xin nghỉ học"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button
            variant="primary"
            icon="send"
            loading={create.isPending}
            onClick={() => void submit()}
          >
            Gửi đơn
          </Button>
        </>
      }
    >
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => void submit(e)}>
        <Controller
          control={form.control}
          name="fromDate"
          render={({ field }) => (
            <DatePicker
              label="Từ ngày"
              value={field.value}
              onChange={(v) => {
                field.onChange(v);
                if (v && v > form.getValues('toDate')) form.setValue('toDate', v);
              }}
              error={errs.fromDate?.message}
            />
          )}
        />
        <Controller
          control={form.control}
          name="toDate"
          render={({ field }) => (
            <DatePicker
              label="Đến ngày"
              value={field.value}
              onChange={field.onChange}
              error={errs.toDate?.message}
            />
          )}
        />
        <Controller
          control={form.control}
          name="session"
          render={({ field }) => (
            <Select
              label="Buổi"
              value={field.value ?? ''}
              onChange={(e) => field.onChange(e.target.value || null)}
              options={[
                { value: '', label: 'Cả ngày' },
                { value: 'MORNING', label: 'Buổi sáng' },
                { value: 'AFTERNOON', label: 'Buổi chiều' },
              ]}
            />
          )}
        />
        <Select
          label="Người viết đơn"
          {...form.register('submittedBy')}
          options={writers.map((w) => ({ value: w, label: w }))}
        />
        <div className="field-label sm:col-span-2">
          <label htmlFor="leave-reason">Lý do</label>
          <textarea
            id="leave-reason"
            rows={3}
            placeholder="VD: Gia đình có việc, khám bệnh..."
            className={cn('input min-h-[84px] resize-y', errs.reason && 'input-error')}
            {...form.register('reason')}
          />
          {errs.reason && (
            <span className="text-xs font-normal text-red">{errs.reason.message}</span>
          )}
        </div>
      </form>
      <InfoBox icon="send">Đơn sẽ gửi đến GVCN{homeroom ? ` ${homeroom}` : ''} để duyệt.</InfoBox>
    </Modal>
  );
}

/** Học sinh: Chuyên cần (thống kê, lịch tháng, ghi nhận, đơn xin nghỉ) */
export function StudentAttendancePage() {
  const q = useMyAttendance();
  const year = useSchoolYear();
  const profile = useStudentProfile();
  const [open, setOpen] = useState(false);
  const today = todayKey();
  const [ym, setYm] = useState(today.slice(0, 7));

  // Các tháng từ đầu năm học đến tháng hiện tại
  const months: string[] = [];
  if (year.data) {
    for (let k = `${year.data.startDate.slice(0, 7)}-01`; k.slice(0, 7) <= today.slice(0, 7);) {
      months.push(k.slice(0, 7));
      const [y, m] = k.split('-').map(Number) as [number, number];
      k = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;
    }
  }
  const isHoliday = (d: DateKey) =>
    (year.data?.holidays ?? []).some(
      (h) => h.type === 'HOLIDAY' && h.startDate <= d && d <= h.endDate,
    );

  return (
    <>
      <PageHeader
        crumb={crumbOf('STUDENT', 'chuyen-can')}
        title="Chuyên cần"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
            Gửi đơn xin nghỉ
          </Button>
        }
      />
      {q.isLoading ? (
        <LoadingState />
      ) : q.isError || !q.data ? (
        <Card>
          <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1100px]:grid-cols-4">
            <StatCard
              icon="att"
              tone="green"
              label="Tỷ lệ có mặt"
              value={`${(q.data.presentRate * 100).toFixed(1).replace('.', ',')}%`}
            />
            <StatCard
              icon="note"
              tone="amber"
              label="Vắng có phép"
              value={`${q.data.excused} buổi`}
            />
            <StatCard
              icon="alert"
              tone="red"
              label="Vắng không phép"
              value={`${q.data.unexcused} buổi`}
            />
            <StatCard icon="clock" tone="purple" label="Đi muộn" value={`${q.data.late} lần`} />
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Card
              title={`Tháng ${Number(ym.slice(5))}/${ym.slice(0, 4)}`}
              actions={
                months.length > 0 && (
                  <Select
                    aria-label="Tháng"
                    value={ym}
                    onChange={(e) => setYm(e.target.value)}
                    options={months.map((m) => ({
                      value: m,
                      label: `Tháng ${Number(m.slice(5))}/${m.slice(0, 4)}`,
                    }))}
                  />
                )
              }
            >
              <AttendanceMonth ym={ym} data={q.data} isHoliday={isHoliday} />
            </Card>
            <div className="flex flex-col gap-5">
              <Card title="Ghi nhận gần đây">
                <Table
                  rows={q.data.records.slice(0, 8)}
                  rowKey={(r) => r.id}
                  empty="Chưa có ghi nhận vắng / muộn."
                  columns={[
                    {
                      key: 'd',
                      header: 'Ngày',
                      render: (r) => <span className="num">{formatDateKey(r.date)}</span>,
                    },
                    {
                      key: 'p',
                      header: 'Tiết',
                      render: (r) => (r.periodNumber ? `Tiết ${r.periodNumber}` : 'Cả ngày'),
                    },
                    {
                      key: 's',
                      header: 'Loại',
                      render: (r) => (
                        <Badge color={STATUS_BADGE[r.status]}>{ATTENDANCE_LABELS[r.status]}</Badge>
                      ),
                    },
                    { key: 'n', header: 'Ghi chú', render: (r) => r.note ?? '' },
                  ]}
                />
              </Card>
              <Card title="Đơn xin nghỉ đã gửi">
                {q.data.leaveRequests.length === 0 && (
                  <div className="py-4 text-mut">Chưa gửi đơn nào.</div>
                )}
                {q.data.leaveRequests.map((x) => (
                  <div
                    key={x.id}
                    className="flex items-start gap-3 border-b border-line py-3 last:border-b-0"
                  >
                    <span
                      className="grid h-[34px] w-[34px] flex-none place-items-center rounded-lg"
                      style={{
                        color: `var(--${REQ_BADGE[x.status]})`,
                        background: `color-mix(in srgb, var(--${REQ_BADGE[x.status]}) 15%, transparent)`,
                      }}
                    >
                      <Icon name="note" size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="num text-[13px]">
                        {formatDateKey(x.fromDate)}
                        {x.toDate !== x.fromDate ? ` – ${formatDateKey(x.toDate)}` : ''} ·{' '}
                        {x.session ? SESSION_LABEL[x.session] : 'Cả ngày'}
                      </div>
                      <div className="text-xs text-mut">{x.reason}</div>
                    </div>
                    <Badge color={REQ_BADGE[x.status]}>{REQUEST_STATUS_LABELS[x.status]}</Badge>
                  </div>
                ))}
              </Card>
            </div>
          </div>
          <InfoBox icon="alert">
            Học sinh nghỉ quá 45 buổi/năm học (cộng dồn có phép và không phép) sẽ không được xét lên
            lớp theo Thông tư 22/2021.
          </InfoBox>
        </>
      )}
      <LeaveForm
        open={open}
        onClose={() => setOpen(false)}
        parentName={profile.data?.parentName ?? null}
        homeroom={q.data?.homeroomTeacher ?? null}
      />
    </>
  );
}

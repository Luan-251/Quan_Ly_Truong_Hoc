import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DAY_OF_WEEK_LABELS,
  LESSON_STATUS_LABELS,
  formatDateKey,
  isoDayOfWeek,
  type AdjustmentInput,
  type AdjustmentItem,
  type AdjustmentPreview,
} from '@school/shared';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  DatePicker,
  InfoBox,
  Input,
  LoadingState,
  Select,
  Table,
  toast,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { useClasses } from '../hooks';

type Session = 'all' | 'am' | 'pm' | 'custom';
const SESSIONS: Record<Session, [string, number, number]> = {
  all: ['Cả ngày (tiết 1–9)', 1, 9],
  am: ['Buổi sáng (tiết 1–5)', 1, 5],
  pm: ['Buổi chiều (tiết 6–9)', 6, 9],
  custom: ['Chọn tiết cụ thể', 1, 9],
};
const TYPES: Record<AdjustmentInput['type'], string> = {
  DAY_OFF: 'Nghỉ học – hủy các tiết',
  MAKEUP: 'Học bù theo TKB của ngày khác',
  SHORTEN: 'Rút ngắn thời lượng tiết',
  ACTIVITY: 'Hoạt động thay thời khóa biểu',
  RESCHEDULE: 'Dời giờ các tiết',
};

const emptyForm = {
  date: '',
  scope: 'SCHOOL' as AdjustmentInput['scope'],
  scopeGrade: 11,
  scopeClassId: '',
  session: 'all' as Session,
  fromPeriod: 1,
  toPeriod: 9,
  type: 'DAY_OFF' as AdjustmentInput['type'],
  shortenMinutes: 35,
  sourceDayOfWeek: 1,
  activityName: '',
  shiftMinutes: 30,
  reason: '',
  responsible: '',
  notify: true,
};

/**
 * Điều chỉnh lịch theo ngày (quản trị): thiết lập theo thứ tự
 * ngày → phạm vi → buổi / tiết → loại điều chỉnh → lý do, người phụ trách.
 * Xem trước tự động (lỗi, cảnh báo, ảnh hưởng, bảng giờ trước → sau) rồi mới Áp dụng.
 */
export function AdjustmentsPanel() {
  const qc = useQueryClient();
  const classes = useClasses();
  const [f, setF] = useState(emptyForm);
  const set = (p: Partial<typeof emptyForm>) => setF((x) => ({ ...x, ...p }));
  const list = useQuery({
    queryKey: ['adjustments'],
    queryFn: () => api.get<AdjustmentItem[]>('/adjustments').then((r) => r.data),
  });

  const payload = (): AdjustmentInput => {
    const [, a, b] = SESSIONS[f.session];
    return {
      date: f.date,
      scope: f.scope,
      scopeGrade: f.scope === 'GRADE' ? f.scopeGrade : undefined,
      scopeClassId: f.scope === 'CLASS' ? f.scopeClassId || classes.data?.[0]?.id : undefined,
      fromPeriod: f.session === 'custom' ? f.fromPeriod : a,
      toPeriod: f.session === 'custom' ? f.toPeriod : b,
      type: f.type,
      shortenMinutes: f.type === 'SHORTEN' ? f.shortenMinutes : undefined,
      sourceDayOfWeek: f.type === 'MAKEUP' ? f.sourceDayOfWeek : undefined,
      activityName: f.type === 'ACTIVITY' ? f.activityName : undefined,
      shiftMinutes: f.type === 'RESCHEDULE' ? f.shiftMinutes : undefined,
      reason: f.reason,
      responsible: f.responsible,
      notify: f.notify,
    };
  };

  // Xem trước tự động sau khi ngừng gõ 400ms
  const [preview, setPreview] = useState<AdjustmentPreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const key = JSON.stringify(f);
  useEffect(() => {
    if (!f.date) {
      setPreview(null);
      return;
    }
    if (f.session === 'custom' && f.fromPeriod > f.toPeriod) return;
    const t = setTimeout(() => {
      setPreviewing(true);
      api
        .post<AdjustmentPreview>('/adjustments/preview', payload())
        .then((r) => setPreview(r.data))
        .catch((e) => toast(errorMessage(e), 'error'))
        .finally(() => setPreviewing(false));
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const apply = useMutation({
    mutationFn: () => api.post<AdjustmentPreview>('/adjustments', payload()).then((r) => r.data),
    onSuccess: (r) => {
      toast(
        `Đã áp dụng: ${r.lessonCount} tiết của ${r.classCount} lớp được cập nhật trên thời khóa biểu`,
      );
      setF({ ...emptyForm, scope: f.scope, scopeGrade: f.scopeGrade });
      void qc.invalidateQueries({ queryKey: ['adjustments'] });
      void qc.invalidateQueries({ queryKey: ['timetable'] });
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/adjustments/${id}`),
    onSuccess: () => {
      toast('Đã hủy điều chỉnh, thời khóa biểu trở về như trước', 'warning');
      void qc.invalidateQueries({ queryKey: ['adjustments'] });
      void qc.invalidateQueries({ queryKey: ['timetable'] });
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });

  const periodOptions = Array.from({ length: 9 }, (_, i) => ({
    value: String(i + 1),
    label: `Tiết ${i + 1}`,
  }));
  const canApply =
    !!preview && preview.errors.length === 0 && preview.lessonCount > 0 && !previewing;

  return (
    <>
      <div className="grid grid-cols-1 gap-5 min-[1100px]:grid-cols-2">
        <Card title="Thiết lập điều chỉnh">
          <div className="grid gap-3 sm:grid-cols-2">
            <DatePicker label="1. Ngày áp dụng" value={f.date} onChange={(d) => set({ date: d })} />
            <Select
              label="2. Phạm vi"
              value={f.scope}
              onChange={(e) => set({ scope: e.target.value as AdjustmentInput['scope'] })}
              options={[
                { value: 'SCHOOL', label: 'Toàn trường' },
                { value: 'GRADE', label: 'Theo khối' },
                { value: 'CLASS', label: 'Theo lớp' },
              ]}
            />
            {f.scope === 'GRADE' && (
              <Select
                label="Khối"
                value={String(f.scopeGrade)}
                onChange={(e) => set({ scopeGrade: Number(e.target.value) })}
                options={[10, 11, 12].map((g) => ({ value: String(g), label: `Khối ${g}` }))}
              />
            )}
            {f.scope === 'CLASS' && (
              <Select
                label="Lớp"
                value={f.scopeClassId || classes.data?.[0]?.id}
                onChange={(e) => set({ scopeClassId: e.target.value })}
                options={(classes.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
              />
            )}
            <Select
              className={f.scope === 'SCHOOL' ? '' : 'sm:col-span-2'}
              label="3. Buổi / tiết"
              value={f.session}
              onChange={(e) => set({ session: e.target.value as Session })}
              options={Object.entries(SESSIONS).map(([v, [l]]) => ({ value: v, label: l }))}
            />
            {f.session === 'custom' && (
              <>
                <Select
                  label="Từ tiết"
                  value={String(f.fromPeriod)}
                  onChange={(e) => set({ fromPeriod: Number(e.target.value) })}
                  options={periodOptions}
                />
                <Select
                  label="Đến tiết"
                  value={String(f.toPeriod)}
                  error={f.fromPeriod > f.toPeriod ? '“Đến tiết” phải sau “Từ tiết”' : undefined}
                  onChange={(e) => set({ toPeriod: Number(e.target.value) })}
                  options={periodOptions}
                />
              </>
            )}
            <Select
              className="sm:col-span-2"
              label="4. Loại điều chỉnh"
              value={f.type}
              onChange={(e) => set({ type: e.target.value as AdjustmentInput['type'] })}
              options={Object.entries(TYPES).map(([value, label]) => ({ value, label }))}
            />
            {f.type === 'MAKEUP' && (
              <Select
                className="sm:col-span-2"
                label="Học theo TKB của"
                value={String(f.sourceDayOfWeek)}
                onChange={(e) => set({ sourceDayOfWeek: Number(e.target.value) })}
                options={[1, 2, 3, 4, 5, 6].map((d) => ({
                  value: String(d),
                  label: DAY_OF_WEEK_LABELS[d] as string,
                }))}
              />
            )}
            {f.type === 'SHORTEN' && (
              <Select
                className="sm:col-span-2"
                label="Thời lượng mỗi tiết"
                value={String(f.shortenMinutes)}
                onChange={(e) => set({ shortenMinutes: Number(e.target.value) })}
                options={[40, 35, 30, 25].map((m) => ({ value: String(m), label: `${m} phút` }))}
              />
            )}
            {f.type === 'ACTIVITY' && (
              <Input
                className="sm:col-span-2"
                label="Tên hoạt động"
                placeholder="VD: Ngoại khóa Bảo tàng Lịch sử"
                value={f.activityName}
                onChange={(e) => set({ activityName: e.target.value })}
              />
            )}
            {f.type === 'RESCHEDULE' && (
              <Select
                className="sm:col-span-2"
                label="Dời giờ"
                value={String(f.shiftMinutes)}
                onChange={(e) => set({ shiftMinutes: Number(e.target.value) })}
                options={[-60, -30, -15, 15, 30, 45, 60].map((m) => ({
                  value: String(m),
                  label: `${m > 0 ? 'Muộn hơn' : 'Sớm hơn'} ${Math.abs(m)} phút`,
                }))}
              />
            )}
            <div className="field-label sm:col-span-2">
              <label htmlFor="adj-reason">5. Lý do (hiện cho giáo viên, học sinh)</label>
              <textarea
                id="adj-reason"
                rows={2}
                className="input min-h-[60px] resize-y"
                placeholder="VD: Trường làm điểm thi HSG cấp thành phố"
                value={f.reason}
                maxLength={300}
                onChange={(e) => set({ reason: e.target.value })}
              />
            </div>
            <Input
              className="sm:col-span-2"
              label="Người phụ trách"
              placeholder="VD: Thầy Phúc – Phó Hiệu trưởng"
              value={f.responsible}
              onChange={(e) => set({ responsible: e.target.value })}
            />
          </div>
        </Card>
        <Card
          title="Xem trước"
          actions={previewing && <span className="text-xs text-mut">Đang tính…</span>}
        >
          {!f.date ? (
            <div className="text-xs text-mut">Chọn ngày để xem trước ảnh hưởng.</div>
          ) : !preview ? (
            <LoadingState />
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                <Badge color="cyan">
                  {DAY_OF_WEEK_LABELS[isoDayOfWeek(f.date)]}, {formatDateKey(f.date)}
                </Badge>
                <Badge color="pri">{preview.title}</Badge>
              </div>
              {preview.errors.map((e) => (
                <InfoBox key={e} tone="red">
                  {e}
                </InfoBox>
              ))}
              {preview.warnings.map((e) => (
                <InfoBox key={e} tone="amber">
                  {e}
                </InfoBox>
              ))}
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    ['Lớp ảnh hưởng', preview.classCount, 'text-pri'],
                    ['Tiết thay đổi', preview.lessonCount, 'text-amber'],
                    ['Học sinh', preview.studentCount.toLocaleString('vi-VN'), 'text-green'],
                  ] as const
                ).map(([l, v, c]) => (
                  <div key={l} className="rounded-lg bg-card2 px-3 py-2.5">
                    <div className={`num text-xl font-bold ${c}`}>{v}</div>
                    <div className="text-xs text-mut">{l}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {preview.classNames.slice(0, 12).map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-line bg-card2 px-2.5 py-0.5 text-xs"
                  >
                    {c}
                  </span>
                ))}
                {preview.classNames.length > 12 && (
                  <span className="text-xs text-mut">+{preview.classNames.length - 12} lớp</span>
                )}
              </div>
              {preview.rows.length > 0 && (
                <>
                  <div className="text-[11px] font-semibold tracking-wide text-dim">
                    CHI TIẾT LỚP {preview.sampleClass} (GIỜ TRƯỚC → SAU)
                  </div>
                  <Table
                    rows={preview.rows}
                    rowKey={(r) => String(r.periodNumber)}
                    columns={[
                      { key: 'p', header: 'Tiết', render: (r) => `Tiết ${r.periodNumber}` },
                      {
                        key: 'b',
                        header: 'Hiện tại',
                        render: (r) => (
                          <>
                            {r.before ?? <span className="text-dim">Trống</span>}
                            <div className="num text-[11px] text-mut">{r.beforeTime}</div>
                          </>
                        ),
                      },
                      {
                        key: 'a',
                        header: 'Sau điều chỉnh',
                        render: (r) =>
                          r.status ? (
                            <>
                              <span className={`ttag st-${r.status} mr-1.5`}>
                                {LESSON_STATUS_LABELS[r.status]}
                              </span>
                              {r.after}
                              <div className="num text-[11px] text-mut">{r.afterTime}</div>
                            </>
                          ) : (
                            <span className="text-dim">Không đổi</span>
                          ),
                      },
                    ]}
                  />
                </>
              )}
              <div className="flex flex-wrap items-center justify-end gap-3">
                <label className="mr-auto flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--pri)]"
                    checked={f.notify}
                    onChange={(e) => set({ notify: e.target.checked })}
                  />
                  Gửi thông báo cho học sinh các lớp
                </label>
                <Button
                  variant="primary"
                  icon="check"
                  disabled={!canApply}
                  loading={apply.isPending}
                  onClick={() => apply.mutate()}
                >
                  Áp dụng điều chỉnh
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
      <Card title="Điều chỉnh đã áp dụng">
        <Table
          rows={list.data ?? []}
          rowKey={(a) => a.id}
          empty="Chưa có điều chỉnh nào."
          columns={[
            {
              key: 'd',
              header: 'Ngày',
              render: (a) => (
                <span className="num">
                  {DAY_OF_WEEK_LABELS[isoDayOfWeek(a.date)]}, {formatDateKey(a.date)}
                </span>
              ),
            },
            { key: 't', header: 'Điều chỉnh', render: (a) => a.title },
            { key: 's', header: 'Phạm vi', render: (a) => `${a.scopeLabel} · ${a.periodLabel}` },
            { key: 'n', header: 'Số tiết', align: 'center', render: (a) => a.lessonCount },
            {
              key: 'r',
              header: 'Lý do / phụ trách',
              render: (a) => (
                <>
                  {a.reason}
                  <div className="text-[11px] text-mut">{a.responsible}</div>
                </>
              ),
            },
            {
              key: 'x',
              header: '',
              align: 'right',
              render: (a) => (
                <Button
                  size="sm"
                  variant="danger"
                  icon="trash"
                  loading={remove.isPending}
                  onClick={() => {
                    if (window.confirm('Xóa điều chỉnh này? Thời khóa biểu sẽ trở về như trước.'))
                      remove.mutate(a.id);
                  }}
                >
                  Xóa
                </Button>
              ),
            },
          ]}
        />
      </Card>
    </>
  );
}

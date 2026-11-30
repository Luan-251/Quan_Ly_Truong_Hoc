import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DAY_OF_WEEK_LABELS,
  LESSON_STATUS_LABELS,
  addDays,
  formatDateKey,
  isoDayOfWeek,
  schoolWeekNumber,
  type DateKey,
  type Lesson,
  type LessonEditInput,
  type LessonStatus,
  type TimetableRange,
} from '@school/shared';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Icon,
  InfoBox,
  Input,
  LoadingState,
  PageHeader,
  Segmented,
  Select,
  toast,
  FILL_GRID,
  ScrollArea,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { MonthNav, ViewModeSwitch, WeekNav } from '@/features/timetable/components/CalendarNav';
import { DayDetailModal, MonthCalendar } from '@/features/timetable/components/MonthView';
import { TimetableLegend } from '@/features/timetable/components/WeekGrid';
import { useCalendarState, useSchoolYear } from '@/features/timetable/hooks';
import { lessonClass, lessonsByDate } from '@/features/timetable/utils';
import { api, errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { useClasses, useSubjects } from '../hooks';

const EDIT_STATUSES: { value: LessonStatus; label: string }[] = [
  { value: 'NORMAL', label: 'Bình thường' },
  { value: 'SWAPPED', label: 'Đổi tiết' },
  { value: 'MAKEUP', label: 'Dạy bù' },
  { value: 'MOVED', label: 'Dời' },
  { value: 'CANCELLED', label: 'Hủy' },
];

interface Sel {
  date: DateKey;
  period: number;
}

/** Khung sửa một tiết (bên phải lưới) */
function EditPanel({
  classId,
  className,
  sel,
  lesson,
  weekStart,
  semesterWeeksLeft,
  onDone,
  onCancel,
}: {
  classId: string;
  className: string;
  sel: Sel;
  lesson: Lesson | undefined;
  weekStart: DateKey;
  semesterWeeksLeft: number;
  onDone: () => void;
  onCancel: () => void;
}) {
  const subjects = useSubjects();
  const [status, setStatus] = useState<LessonStatus>('NORMAL');
  const [subjectId, setSubjectId] = useState('');
  const [room, setRoom] = useState('');
  const [note, setNote] = useState('');
  const [toDate, setToDate] = useState(sel.date);
  const [toPeriod, setToPeriod] = useState(sel.period);
  const [weeks, setWeeks] = useState(1);
  const [notify, setNotify] = useState(true);
  useEffect(() => {
    setStatus(lesson ? lesson.status : 'MAKEUP');
    setSubjectId(lesson?.subject?.id ?? '');
    setRoom(lesson?.room ?? '');
    setNote(lesson?.note ?? '');
    setToDate(sel.date);
    setToPeriod(sel.period);
    setWeeks(1);
  }, [sel, lesson]);
  const save = useMutation({
    mutationFn: (v: LessonEditInput) => api.put('/timetable/lessons', v),
  });
  const reset = useMutation({
    mutationFn: () =>
      api.post('/timetable/lessons/reset', {
        classId,
        date: sel.date,
        periodNumber: sel.period,
        weeks,
      }),
  });
  const moving = toDate !== sel.date || toPeriod !== sel.period;

  const submit = async () => {
    if (!subjectId && status !== 'MOVED' && status !== 'CANCELLED') {
      toast('Chọn môn học', 'warning');
      return;
    }
    try {
      await save.mutateAsync({
        classId,
        date: sel.date,
        periodNumber: sel.period,
        status: moving && status === 'NORMAL' ? 'SWAPPED' : status,
        subjectId: subjectId || null,
        room: room.trim() || null,
        note: note.trim() || null,
        moveToDate: moving ? toDate : undefined,
        moveToPeriod: moving ? toPeriod : undefined,
        weeks,
        notify,
      });
      toast(notify ? `Đã lưu và gửi thông báo cho lớp ${className}` : 'Đã lưu thay đổi');
      onDone();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <Card
      title={lesson ? 'Sửa buổi học' : 'Thêm buổi học'}
      actions={
        <Badge color="cyan">
          {DAY_OF_WEEK_LABELS[isoDayOfWeek(sel.date)]} {formatDateKey(sel.date).slice(0, 5)} · Tiết{' '}
          {sel.period}
        </Badge>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Lớp" value={className} readOnly />
          <Input label="Phòng" value={room} onChange={(e) => setRoom(e.target.value)} />
          <Select
            label="Ngày"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            options={Array.from({ length: 6 }, (_, i) => addDays(weekStart, i)).map((d) => ({
              value: d,
              label: `${DAY_OF_WEEK_LABELS[isoDayOfWeek(d)]} · ${formatDateKey(d).slice(0, 5)}`,
            }))}
          />
          <Select
            label="Tiết"
            value={String(toPeriod)}
            onChange={(e) => setToPeriod(Number(e.target.value))}
            options={Array.from({ length: 9 }, (_, i) => ({
              value: String(i + 1),
              label: `Tiết ${i + 1}`,
            }))}
          />
          <Select
            className="sm:col-span-2"
            label="Môn học (giáo viên theo phân công)"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            options={[
              { value: '', label: '—' },
              ...(subjects.data ?? []).map((s) => ({ value: s.id, label: s.name })),
            ]}
          />
        </div>
        <div className="field-label">
          <span>Trạng thái</span>
          <Segmented
            label="Trạng thái tiết"
            value={status}
            onChange={setStatus}
            options={EDIT_STATUSES}
          />
        </div>
        <Select
          label="Áp dụng"
          value={String(weeks)}
          onChange={(e) => setWeeks(Number(e.target.value))}
          options={[
            { value: '1', label: 'Chỉ tuần này' },
            ...(semesterWeeksLeft > 1
              ? [
                  {
                    value: String(semesterWeeksLeft),
                    label: `Từ tuần này đến hết học kỳ (${semesterWeeksLeft} tuần)`,
                  },
                ]
              : []),
          ]}
        />
        <div className="field-label">
          <label htmlFor="tkb-note">Ghi chú (hiện cho GV và học sinh)</label>
          <textarea
            id="tkb-note"
            rows={3}
            className="input min-h-[70px] resize-y"
            placeholder="VD: Thầy Khải đi tập huấn, đổi với tiết Toán..."
            value={note}
            maxLength={300}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--pri)]"
            checked={notify}
            onChange={(e) => setNotify(e.target.checked)}
          />
          Gửi thông báo cho lớp và giáo viên
        </label>
        <InfoBox>
          Đổi Ngày / Tiết sẽ dời buổi: ô cũ đánh dấu “Đã dời”, ô mới tạo buổi học kèm ghi chú.
        </InfoBox>
        <div className="flex flex-wrap justify-end gap-2.5">
          {lesson && lesson.status !== 'NORMAL' && (
            <Button
              icon="refresh"
              loading={reset.isPending}
              onClick={async () => {
                try {
                  await reset.mutateAsync();
                  toast('Đã khôi phục theo thời khóa biểu gốc');
                  onDone();
                } catch (e) {
                  toast(errorMessage(e), 'error');
                }
              }}
            >
              Khôi phục gốc
            </Button>
          )}
          <Button onClick={onCancel}>Bỏ chọn</Button>
          <Button
            variant="primary"
            icon="check"
            loading={save.isPending}
            onClick={() => void submit()}
          >
            Lưu
          </Button>
        </div>
      </div>
    </Card>
  );
}

/** Lưới sửa TKB theo tiết: hàng = tiết 1–9, cột = Thứ 2 → Thứ 7 */
function EditorGrid({
  data,
  weekStart,
  sel,
  onPick,
}: {
  data: TimetableRange;
  weekStart: DateKey;
  sel: Sel | null;
  onPick: (s: Sel) => void;
}) {
  const dates = Array.from({ length: 6 }, (_, i) => addDays(weekStart, i));
  const byDate = lessonsByDate(data.lessons);
  const dayOf = new Map(data.days.map((d) => [d.date, d]));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[600px] table-fixed border-collapse text-xs">
        <caption className="sr-only">Lưới sửa thời khóa biểu</caption>
        <thead>
          <tr>
            <th className="w-[62px] border border-line bg-card2 p-2 text-mut">Tiết</th>
            {dates.map((d) => (
              <th
                key={d}
                className={cn(
                  'border border-line bg-card2 p-2 text-pri',
                  dayOf.get(d)?.holiday && 'text-red',
                )}
              >
                {DAY_OF_WEEK_LABELS[isoDayOfWeek(d)]}
                <div className="num font-normal text-mut">{formatDateKey(d).slice(0, 5)}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.periods.map((p) => (
            <tr key={p.number}>
              <th scope="row" className="border border-line p-2 text-left font-semibold">
                Tiết {p.number}
                <div className="num font-normal text-mut">{p.startTime}</div>
              </th>
              {dates.map((d) => {
                const day = dayOf.get(d);
                const l = (byDate.get(d) ?? []).find((x) => x.periodNumber === p.number);
                const selected = sel?.date === d && sel.period === p.number;
                if (day?.holiday || day?.off)
                  return (
                    <td key={d} className="border border-line p-1 text-center text-[11px] text-red">
                      {day.holiday ? 'Nghỉ' : '—'}
                    </td>
                  );
                return (
                  <td key={d} className="border border-line p-1">
                    <button
                      type="button"
                      onClick={() => onPick({ date: d, period: p.number })}
                      aria-label={`${DAY_OF_WEEK_LABELS[isoDayOfWeek(d)]} tiết ${p.number}: ${l?.subject?.name ?? 'trống'}`}
                      className={cn(
                        'flex min-h-[44px] w-full flex-col items-start rounded border p-1.5 text-left',
                        l
                          ? cn(
                              'tcard',
                              lessonClass(l),
                              (l.status === 'MOVED' || l.status === 'CANCELLED') && 'dimmed',
                            )
                          : 'border-dashed border-line2 text-dim hover:border-pri hover:text-pri',
                        selected && 'outline outline-[3px] outline-offset-1 outline-pri',
                      )}
                    >
                      {l ? (
                        <>
                          <b className="!text-[12px]">
                            {l.subject?.shortName ?? l.activityName ?? 'HĐ'}
                          </b>
                          <span className="text-[10.5px]">{l.room ?? ''}</span>
                          {l.status !== 'NORMAL' && (
                            <span className={`ttag st-${l.status} mt-0.5`}>
                              {LESSON_STATUS_LABELS[l.status]}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[11px]">+ Thêm</span>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Quản trị: Thời khóa biểu & buổi học — sửa từng tiết, đổi tiết, dạy bù, dời, hủy */
export function AdminTimetablePage() {
  const qc = useQueryClient();
  const cal = useCalendarState();
  const year = useSchoolYear();
  const classes = useClasses();
  const [classId, setClassId] = useState<string>();
  const cls =
    classes.data?.find((c) => c.id === classId) ??
    classes.data?.find((c) => c.name === '11A3') ??
    classes.data?.[0];
  const monthMode = cal.mode === 'thang';
  const from = monthMode ? cal.monthFrom : cal.weekStart;
  const to = monthMode ? cal.monthTo : addDays(cal.weekStart, 6);
  const q = useQuery({
    queryKey: ['timetable', 'admin', cls?.id, from, to],
    queryFn: () =>
      api
        .get<TimetableRange>(`/timetable/classes/${cls?.id}`, { params: { from, to } })
        .then((r) => r.data),
    enabled: !!cls,
  });
  const [sel, setSel] = useState<Sel | null>(null);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const [grade, setGrade] = useState<'10' | '11' | '12'>('11');
  useEffect(() => setSel(null), [cls?.id, cal.weekStart]);

  const sem = year.data?.semesters.find(
    (s) => s.startDate <= cal.weekStart && cal.weekStart <= s.endDate,
  );
  const weeksLeft = sem
    ? Math.floor((Date.parse(sem.endDate) - Date.parse(cal.weekStart)) / (7 * 86_400_000)) + 1
    : 1;
  const selLesson = sel
    ? q.data?.lessons.find((l) => l.date === sel.date && l.periodNumber === sel.period)
    : undefined;
  const changed = (q.data?.lessons ?? []).filter((l) => l.status !== 'NORMAL');
  const day = dayKey ? (q.data?.days.find((d) => d.date === dayKey) ?? null) : null;

  return (
    <>
      <PageHeader
        crumb={crumbOf('ADMIN', 'thoi-khoa-bieu')}
        title="Thời khóa biểu & buổi học"
        actions={
          <>
            <Segmented
              label="Khối"
              value={grade}
              onChange={(g) => {
                setGrade(g);
                setClassId(classes.data?.find((c) => c.grade === Number(g))?.id);
              }}
              options={(['10', '11', '12'] as const).map((g) => ({ value: g, label: `Khối ${g}` }))}
            />
            {classes.data && (
              <Select
                aria-label="Lớp"
                value={cls?.id}
                onChange={(e) => setClassId(e.target.value)}
                options={classes.data
                  .filter((c) => c.grade === Number(grade))
                  .map((c) => ({ value: c.id, label: `Lớp ${c.name}` }))}
              />
            )}
            <ViewModeSwitch value={cal.mode} onChange={cal.setMode} />
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        {monthMode ? (
          <MonthNav
            year={cal.year}
            month={cal.month}
            onStep={cal.stepMonth}
            onToday={cal.goToday}
          />
        ) : (
          <WeekNav
            weekStart={cal.weekStart}
            yearStart={year.data?.startDate}
            onStep={cal.stepWeek}
            onToday={cal.goToday}
          />
        )}
        <span className="text-xs text-mut">
          {monthMode
            ? 'Bấm vào một ngày để xem các tiết.'
            : 'Bấm vào tiết để sửa, bấm ô trống để thêm buổi học / dạy bù.'}
        </span>
      </div>
      <div className={cn(FILL_GRID, 'min-[1100px]:grid-cols-[minmax(0,1fr)_400px]')}>
        <Card
          fill
          title={cls ? `Lớp ${cls.name} · GVCN ${cls.homeroomTeacher ?? '—'}` : 'Lớp'}
          actions={
            !monthMode &&
            year.data && (
              <Badge color="cyan">
                Tuần {schoolWeekNumber(year.data.startDate, cal.weekStart)}
              </Badge>
            )
          }
        >
          <ScrollArea fill>
            {q.isLoading || !q.data ? (
              q.isError ? (
                <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
              ) : (
                <LoadingState />
              )
            ) : monthMode ? (
              <MonthCalendar days={q.data.days} lessons={q.data.lessons} onDayClick={setDayKey} />
            ) : (
              <>
                <EditorGrid data={q.data} weekStart={cal.weekStart} sel={sel} onPick={setSel} />
                <TimetableLegend />
              </>
            )}
          </ScrollArea>
        </Card>
        <ScrollArea className="flex flex-col gap-5">
          {!monthMode &&
            (sel && cls ? (
              <EditPanel
                classId={cls.id}
                className={cls.name}
                sel={sel}
                lesson={selLesson}
                weekStart={cal.weekStart}
                semesterWeeksLeft={weeksLeft}
                onCancel={() => setSel(null)}
                onDone={() => {
                  void qc.invalidateQueries({ queryKey: ['timetable'] });
                  void qc.invalidateQueries({ queryKey: ['dashboard'] });
                }}
              />
            ) : (
              <Card title="Sửa buổi học">
                <div className="flex flex-col items-center gap-2 py-5 text-center">
                  <span className="grid h-12 w-12 place-items-center rounded-lg bg-card2 text-pri">
                    <Icon name="edit" size={22} />
                  </span>
                  <b>Chưa chọn tiết nào</b>
                  <span className="text-xs text-mut">
                    Chọn một ô trên lưới để đổi môn, phòng, dời buổi, đánh dấu dạy bù hoặc hủy tiết,
                    kèm ghi chú gửi tới giáo viên và học sinh.
                  </span>
                </div>
              </Card>
            ))}
          <Card title={monthMode ? 'Điều chỉnh trong tháng' : 'Điều chỉnh trong tuần'}>
            {changed.length === 0 && <div className="text-xs text-mut">Không có điều chỉnh.</div>}
            {changed.map((l) => (
              <button
                key={`${l.date}${l.periodNumber}`}
                type="button"
                onClick={() => {
                  if (!monthMode) setSel({ date: l.date, period: l.periodNumber });
                }}
                className="mb-2.5 w-full rounded-lg border-l-[3px] border-amber bg-card2 px-3.5 py-2.5 text-left"
              >
                <div className="flex items-center gap-2">
                  <b className="flex-1 text-[13px]">{l.subject?.name ?? 'Tiết học'}</b>
                  <Badge color={l.status === 'MOVED' || l.status === 'CANCELLED' ? 'red' : 'amber'}>
                    {LESSON_STATUS_LABELS[l.status]}
                  </Badge>
                </div>
                <div className="text-xs text-mut">
                  {DAY_OF_WEEK_LABELS[isoDayOfWeek(l.date)]} {formatDateKey(l.date)} · Tiết{' '}
                  {l.periodNumber}
                </div>
                {l.note && <div className="mt-1 text-xs">{l.note}</div>}
              </button>
            ))}
          </Card>
        </ScrollArea>
      </div>
      <DayDetailModal
        day={day}
        lessons={day ? (lessonsByDate(q.data?.lessons ?? []).get(day.date) ?? []) : []}
        yearStart={year.data?.startDate}
        contextLabel={cls ? `Lớp ${cls.name}` : ''}
        onClose={() => setDayKey(null)}
        onViewWeek={(d) => {
          setDayKey(null);
          cal.setView('tuan', d);
        }}
      />
    </>
  );
}

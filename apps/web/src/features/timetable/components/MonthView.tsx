import {
  DAY_OF_WEEK_LABELS,
  formatDateKey,
  isoDayOfWeek,
  schoolWeekNumber,
  todayKey,
  type DateKey,
  type Lesson,
  type TimetableDay,
} from '@school/shared';
import { Badge, Button, Card, InfoBox, Modal, Note } from '@/components/ui';
import { cn } from '@/lib/cn';
import {
  OFF_LABELS,
  countLessons,
  dayKind,
  isActiveLesson,
  lessonClass,
  lessonTitle,
  lessonsByDate,
  statusLabel,
} from '../utils';

const WEEK = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

interface MonthProps {
  days: TimetableDay[];
  lessons: Lesson[];
  onDayClick: (date: DateKey) => void;
}

/** Nội dung ngắn trong ô ngày: "7 tiết · 2 TH", tên môn thi, tên ngày nghỉ */
function dayLabel(day: TimetableDay, lessons: Lesson[]): string {
  const kind = dayKind(day, lessons);
  const active = lessons.filter(isActiveLesson);
  const prac = active.filter((l) => l.lessonType === 'PRACTICE').length;
  if (kind === 'nghi') return day.holiday?.name ?? 'Nghỉ';
  if (kind === 'off') return day.off && day.off !== 'SUNDAY' ? OFF_LABELS[day.off] : '';
  if (kind === 'thi') {
    const names = day.exams.length ? day.exams.map((e) => e.subjectName).join(', ') : 'Kiểm tra';
    return active.length ? `${names} · ${active.length} tiết` : names;
  }
  return `${active.length} tiết${prac ? ` · ${prac} TH` : ''}`;
}

/** Lịch tháng: tô màu ngày học / ngày thi / ngày nghỉ / chủ nhật; bấm một ngày để xem chi tiết. */
export function MonthCalendar({ days, lessons, onDayClick }: MonthProps) {
  const byDate = lessonsByDate(lessons);
  const today = todayKey();
  const first = days[0]?.date;
  const blanks = first ? isoDayOfWeek(first) - 1 : 0;
  return (
    <>
      <div className="mcal bg-checker">
        {WEEK.map((w) => (
          <div key={w} className="mh">
            {w}
          </div>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <div key={`b${i}`} className="md" aria-hidden="true" />
        ))}
        {days.map((day) => {
          const ls = byDate.get(day.date) ?? [];
          const kind = dayKind(day, ls);
          const active = ls.filter(isActiveLesson);
          const hasPractice = kind !== 'nghi' && active.some((l) => l.lessonType === 'PRACTICE');
          const hasExam = day.exams.length > 0 || active.some((l) => l.exam);
          return (
            <button
              key={day.date}
              type="button"
              onClick={() => onDayClick(day.date)}
              aria-label={`${DAY_OF_WEEK_LABELS[isoDayOfWeek(day.date)]} ${formatDateKey(day.date)}`}
              className={cn('md', `m-${kind}`, day.date === today && 'today')}
            >
              <span className="dn num">{Number(day.date.slice(8))}</span>
              <span className="ml">{dayLabel(day, ls)}</span>
              <span className="mk">
                {hasPractice && <i className="mk-pr" title="Có tiết thực hành" />}
                {hasExam && <i className="mk-ex" title="Có kiểm tra / thi" />}
                {day.event && <i className="mk-ev" title={day.event.name} />}
                {day.adjustments.length > 0 && <i className="mk-adj" title="Có điều chỉnh lịch" />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mt-3.5 flex flex-wrap gap-4 text-xs text-mut">
        <span className="inline-flex items-center gap-1.5">
          <i className="swatch m-hoc" /> Ngày học
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="swatch m-thi" /> Có kiểm tra / thi
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="swatch m-nghi" /> Nghỉ lễ
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="swatch m-off" /> Chủ nhật / không học
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="mkl mk-pr" /> Có thực hành
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="mkl mk-ev" /> Sự kiện
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="mkl mk-adj" /> Điều chỉnh lịch
        </span>
      </div>
    </>
  );
}

/** Thẻ tóm tắt tháng: số ngày học / thi / nghỉ, danh sách thi, ngày nghỉ – sự kiện – điều chỉnh */
export function MonthSummary({
  year,
  month,
  days,
  lessons,
}: {
  year: number;
  month: number;
  days: TimetableDay[];
  lessons: Lesson[];
}) {
  const byDate = lessonsByDate(lessons);
  const c = { hoc: 0, thi: 0, nghi: 0 };
  const notes: { key: string; color: string; title: string; when: string }[] = [];
  for (const d of days) {
    const ls = byDate.get(d.date) ?? [];
    const k = dayKind(d, ls);
    if (k === 'hoc' || (k === 'thi' && countLessons(ls) > 0)) c.hoc++;
    if (k === 'thi') c.thi++;
    if (k === 'nghi') c.nghi++;
    const when = `${DAY_OF_WEEK_LABELS[isoDayOfWeek(d.date)]} ${formatDateKey(d.date)}`;
    if (d.holiday && !notes.some((n) => n.title === d.holiday?.name))
      notes.push({ key: `h${d.date}`, color: 'mk-hol', title: d.holiday.name, when });
    if (d.event) notes.push({ key: `e${d.date}`, color: 'mk-ev', title: d.event.name, when });
    for (const a of d.adjustments)
      notes.push({ key: a.id, color: 'mk-adj', title: a.title, when: `${when} · ${a.reason}` });
  }
  const exams = days.flatMap((d) => d.exams.map((e) => ({ ...e, date: d.date })));
  return (
    <Card title={`Tháng ${month}/${year}`}>
      <div className="grid grid-cols-3 gap-2.5">
        {(
          [
            ['Ngày học', c.hoc, 'text-pri'],
            ['Ngày thi', c.thi, 'text-amber'],
            ['Ngày nghỉ', c.nghi, 'text-red'],
          ] as const
        ).map(([l, v, cls]) => (
          <div key={l} className="rounded-lg bg-card2 px-3 py-2.5">
            <div className={cn('num text-xl font-bold', cls)}>{v}</div>
            <div className="text-xs text-mut">{l}</div>
          </div>
        ))}
      </div>
      <div className="mt-2.5 text-xs text-mut">Tổng {countLessons(lessons)} tiết trong tháng</div>
      <div className="mb-1.5 mt-4 text-[11px] font-semibold tracking-wide text-dim">
        KIỂM TRA / THI
      </div>
      {exams.length ? (
        exams.map((e) => (
          <div key={e.id} className="flex items-center gap-2.5 py-1.5">
            <span className="swatch k-exam" />
            <div className="min-w-0 flex-1">
              <div className="text-[13px]">{e.subjectName}</div>
              <div className="text-xs text-mut">
                {DAY_OF_WEEK_LABELS[isoDayOfWeek(e.date)]} {formatDateKey(e.date)} · {e.startTime} ·{' '}
                {e.title}
              </div>
            </div>
          </div>
        ))
      ) : (
        <div className="text-xs text-dim">Không có.</div>
      )}
      <div className="mb-1.5 mt-4 text-[11px] font-semibold tracking-wide text-dim">
        NGÀY NGHỈ, SỰ KIỆN, ĐIỀU CHỈNH
      </div>
      {notes.length ? (
        notes.map((n) => (
          <div key={n.key} className="flex items-center gap-2.5 py-1.5">
            <i className={cn('mkl', n.color)} />
            <div className="min-w-0 flex-1">
              <div className="text-[13px]">{n.title}</div>
              <div className="text-xs text-mut">{n.when}</div>
            </div>
          </div>
        ))
      ) : (
        <div className="text-xs text-dim">Không có.</div>
      )}
    </Card>
  );
}

/** Hộp chi tiết một ngày (bấm vào ô ngày trên lịch tháng) */
export function DayDetailModal({
  day,
  lessons,
  yearStart,
  contextLabel,
  onClose,
  onViewWeek,
}: {
  day: TimetableDay | null;
  lessons: Lesson[];
  yearStart?: string;
  contextLabel: string;
  onClose: () => void;
  onViewWeek: (date: DateKey) => void;
}) {
  if (!day) return null;
  const sorted = [...lessons].sort(
    (a, b) => a.periodNumber - b.periodNumber || a.className.localeCompare(b.className),
  );
  const showLessons = !day.off && !day.holiday;
  return (
    <Modal
      open
      wide
      title={`${DAY_OF_WEEK_LABELS[isoDayOfWeek(day.date)]}, ${formatDateKey(day.date)}`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Đóng</Button>
          {showLessons && (
            <Button variant="primary" icon="cal" onClick={() => onViewWeek(day.date)}>
              Xem tuần này
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-wrap gap-2">
        {yearStart && <Badge color="cyan">Tuần {schoolWeekNumber(yearStart, day.date)}</Badge>}
        {day.semesterName && <Badge color="pri">{day.semesterName}</Badge>}
        <Badge color="mut">{contextLabel}</Badge>
      </div>
      {day.holiday && (
        <InfoBox tone="red" icon="door">
          Nghỉ: {day.holiday.name}
        </InfoBox>
      )}
      {day.off && !day.holiday && (
        <InfoBox tone="dim" icon="clock">
          {OFF_LABELS[day.off]} – không có tiết học.
        </InfoBox>
      )}
      {day.event && (
        <InfoBox tone="purple" icon="star">
          Sự kiện: {day.event.name}
        </InfoBox>
      )}
      {day.adjustments.map((a) => (
        <InfoBox key={a.id} tone="amber" icon="alert">
          {a.title} · {a.reason}
        </InfoBox>
      ))}
      {day.exams.map((e) => (
        <Note key={e.id} color="#ffd84d">
          <b>{e.subjectName}</b>
          <div className="text-xs text-mut">
            {e.startTime} · {e.title} · {e.room ?? '—'}
          </div>
        </Note>
      ))}
      {showLessons && sorted.length > 0 && (
        <div className="flex flex-col">
          {sorted.map((l) => (
            <div
              key={`${l.classId}${l.periodNumber}`}
              className="flex items-center gap-2.5 border-b border-line py-2 last:border-b-0"
            >
              <span className="num w-[118px] flex-none text-xs text-mut">
                Tiết {l.periodNumber} · {l.startTime}–{l.endTime}
              </span>
              <span className={cn('swatch', lessonClass(l))} />
              <div className="min-w-0 flex-1">
                <div className={cn('text-[13px]', !isActiveLesson(l) && 'line-through opacity-60')}>
                  {lessonTitle(l)} · {l.className}
                </div>
                <div className="text-xs text-mut">
                  {[l.room, l.teacherName, l.note].filter(Boolean).join(' · ')}
                </div>
              </div>
              {l.status !== 'NORMAL' && <Badge color="amber">{statusLabel(l)}</Badge>}
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

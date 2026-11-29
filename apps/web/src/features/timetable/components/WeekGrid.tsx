import {
  DAY_OF_WEEK_LABELS,
  addDays,
  formatDateKey,
  todayKey,
  type DateKey,
  type Lesson,
  type PeriodInfo,
  type SessionOfDay,
  type TimetableDay,
} from '@school/shared';
import { cn } from '@/lib/cn';
import {
  isActiveLesson,
  lessonClass,
  lessonTitle,
  lessonsByDate,
  mergeLessons,
  statusLabel,
  type LessonBlock,
} from '../utils';

const SESSIONS: { key: SessionOfDay; label: string }[] = [
  { key: 'MORNING', label: 'Sáng' },
  { key: 'AFTERNOON', label: 'Chiều' },
  { key: 'EVENING', label: 'Tối' },
];

/** Ngôi sao vàng cho tiết Chào cờ */
export function FlagStar() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path
        fill="#ffde00"
        d="M12 1.8l2.7 7.4 7.8.2-6.2 4.8 2.2 7.6L12 17.4l-6.5 4.4 2.2-7.6-6.2-4.8 7.8-.2z"
      />
    </svg>
  );
}

interface WeekGridProps {
  weekStart: DateKey;
  days: TimetableDay[];
  lessons: Lesson[];
  periods: PeriodInfo[];
  /** Lịch dạy của giáo viên: hiện tên lớp thay vì tên giáo viên */
  teacherView?: boolean;
  onLessonClick?: (block: LessonBlock) => void;
}

/**
 * Thời khóa biểu tuần dạng bảng "Ca học × Ngày":
 * hàng = Sáng / Chiều / Tối, cột = Thứ 2 → Chủ nhật; mỗi ô chứa các thẻ môn (gộp tiết liền nhau).
 */
export function WeekGrid({
  weekStart,
  days,
  lessons,
  periods,
  teacherView,
  onLessonClick,
}: WeekGridProps) {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const byDate = lessonsByDate(lessons);
  const dayOf = new Map(days.map((d) => [d.date, d]));
  const today = todayKey();
  const sessionOf = new Map(periods.map((p) => [p.number, p.session]));

  return (
    <div className="overflow-x-auto">
      <div className="tt-grid bg-checker" role="table" aria-label="Thời khóa biểu tuần">
        <div className="tt-dh" role="columnheader">
          Ca học
        </div>
        {dates.map((d, i) => (
          <div
            key={d}
            role="columnheader"
            className={cn('tt-dh', d === today && 'today', dayOf.get(d)?.holiday && 'hol')}
          >
            {DAY_OF_WEEK_LABELS[i + 1]}
            <small className="num">{formatDateKey(d)}</small>
          </div>
        ))}
        {SESSIONS.map((s, ri) => {
          const last = ri === SESSIONS.length - 1;
          return [
            <div key={s.key} role="rowheader" className={cn('tt-ca', last && 'tt-last')}>
              {s.label}
            </div>,
            ...dates.map((d, i) => {
              const day = dayOf.get(d);
              const inSession = (byDate.get(d) ?? []).filter(
                (l) => sessionOf.get(l.periodNumber) === s.key,
              );
              const showHoliday = day?.holiday && s.key !== 'EVENING';
              return (
                <div
                  key={`${s.key}${d}`}
                  role="cell"
                  className={cn('tt-cell', i === 6 && 'sun', last && 'tt-last')}
                >
                  {showHoliday ? (
                    <div className="tcard k-hol">
                      <b>Nghỉ</b>
                      <div>{day.holiday?.name}</div>
                    </div>
                  ) : (
                    mergeLessons(inSession).map((b) => (
                      <LessonCard
                        key={`${b.first.classId}${b.first.periodNumber}`}
                        block={b}
                        teacherView={teacherView}
                        onClick={onLessonClick ? () => onLessonClick(b) : undefined}
                      />
                    ))
                  )}
                </div>
              );
            }),
          ];
        })}
      </div>
    </div>
  );
}

/** Thẻ môn: tên môn, mã môn - lớp, "Tiết: a - b", giờ, phòng, GV */
export function LessonCard({
  block,
  teacherView,
  onClick,
}: {
  block: LessonBlock;
  teacherView?: boolean;
  onClick?: () => void;
}) {
  const l = block.first;
  const flag = l.lessonType === 'FLAG_CEREMONY';
  const periods =
    block.first.periodNumber === block.last.periodNumber
      ? `${l.periodNumber}`
      : `${l.periodNumber} - ${block.last.periodNumber}`;
  const examTag = l.exam
    ? l.exam.kind === 'QUIZ'
      ? 'KT 15 phút'
      : (l.exam.title.split(' –')[0] ?? l.exam.title)
    : null;
  const lines = [
    `${l.subject?.code ?? 'HĐ'} - ${l.className}`,
    `Tiết: ${periods}`,
    `Giờ: ${l.startTime} – ${block.last.endTime}`,
    `Phòng: ${l.room ?? '—'}`,
    teacherView ? null : `GV: ${l.teacherName ?? '—'}`,
  ].filter(Boolean);
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      title={`${lessonTitle(l)} · ${statusLabel(l)}`}
      className={cn('tcard', lessonClass(l), !isActiveLesson(l) && 'dimmed')}
    >
      {flag && <FlagStar />}
      <b>{teacherView ? `${lessonTitle(l)} · ${l.className}` : lessonTitle(l)}</b>
      {lines.map((x) => (
        <div key={x}>{x}</div>
      ))}
      {(examTag || l.status !== 'NORMAL') && (
        <div className="tgs">
          {examTag && <span className="ttag t-exam">{examTag}</span>}
          {l.status !== 'NORMAL' && <span className={`ttag st-${l.status}`}>{statusLabel(l)}</span>}
        </div>
      )}
    </Tag>
  );
}

/** Chú thích màu loại tiết + nhãn trạng thái */
export function TimetableLegend() {
  return (
    <div className="mt-3.5 flex flex-wrap gap-4 text-xs text-mut">
      <span className="inline-flex items-center gap-1.5">
        <i className="swatch k-lt" /> Lý thuyết
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="swatch k-prac" /> Thực hành
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="swatch k-exam" /> Kiểm tra / thi
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="swatch k-flag" /> Chào cờ
      </span>
      <span className="inline-flex items-center gap-1.5">
        <i className="swatch k-hol" /> Nghỉ lễ
      </span>
      <span className="inline-flex items-center gap-1.5">
        <b className="ttag st-SWAPPED">Đổi tiết</b> <b className="ttag st-MOVED">Đã dời / hủy</b>
      </span>
    </div>
  );
}

import {
  eachDay,
  isoDayOfWeek,
  timeToMinutes,
  type DateKey,
  type Lesson,
  type LessonStatus,
  type LessonType,
  type PeriodInfo,
  type SemesterInfo,
  type SubjectBrief,
  type TimetableDay,
} from '@school/shared';

/*
 * "Giải" thời khóa biểu: từ TKB chuẩn theo tuần + các thay đổi theo ngày
 * (đổi tiết, dạy bù, dời, hủy, rút ngắn, hoạt động) + lịch thi + ngày nghỉ
 * → danh sách tiết học CỤ THỂ cho từng ngày.
 *
 * Hàm thuần (không gọi CSDL) để dễ viết test. Service nạp dữ liệu rồi gọi hàm này.
 */

export interface ClassRef {
  id: string;
  name: string;
  grade: number;
}

export interface SlotRef {
  classId: string;
  semesterId: string;
  dayOfWeek: number;
  periodNumber: number;
  subject: SubjectBrief;
  teacherId: string | null;
  teacherName: string | null;
  room: string | null;
  lessonType: LessonType;
}

export interface OverrideRef {
  classId: string;
  date: DateKey;
  periodNumber: number;
  status: LessonStatus;
  subject: SubjectBrief | null;
  /** Loại tiết mặc định của môn thay thế */
  subjectDefaultLesson: LessonType | null;
  teacherId: string | null;
  teacherName: string | null;
  room: string | null;
  lessonType: LessonType | null;
  startTime: string | null;
  endTime: string | null;
  note: string | null;
  activityName: string | null;
}

export interface ExamRef {
  id: string;
  classId: string | null;
  grade: number | null;
  date: DateKey;
  startTime: string;
  durationMinutes: number;
  title: string;
  kind: 'QUIZ' | 'MIDTERM' | 'FINAL';
  subject: SubjectBrief;
  room: string | null;
}

export interface HolidayRef {
  name: string;
  startDate: DateKey;
  endDate: DateKey;
  type: 'HOLIDAY' | 'EVENT';
  scope: string;
}

export interface AdjustmentRef {
  id: string;
  date: DateKey;
  scope: 'SCHOOL' | 'GRADE' | 'CLASS';
  scopeGrade: number | null;
  scopeClassId: string | null;
  title: string;
  reason: string;
}

export interface ResolveInput {
  from: DateKey;
  to: DateKey;
  year: { startDate: DateKey; endDate: DateKey };
  semesters: SemesterInfo[];
  periods: PeriodInfo[];
  classes: ClassRef[];
  slots: SlotRef[];
  overrides: OverrideRef[];
  exams: ExamRef[];
  holidays: HolidayRef[];
  adjustments: AdjustmentRef[];
  /** Chỉ lấy các tiết do giáo viên này dạy (lịch dạy) */
  teacherId?: string;
}

/** Ngày nghỉ / sự kiện có áp dụng cho lớp không ("Toàn trường", "Khối 11", "11A3") */
export function holidayApplies(scope: string, cls: ClassRef): boolean {
  const s = scope.trim();
  return s === 'Toàn trường' || s === `Khối ${cls.grade}` || s === cls.name;
}

export function adjustmentApplies(a: AdjustmentRef, cls: ClassRef): boolean {
  if (a.scope === 'SCHOOL') return true;
  if (a.scope === 'GRADE') return a.scopeGrade === cls.grade;
  return a.scopeClassId === cls.id;
}

/** Các tiết bị một buổi thi chiếm: từ tiết bắt đầu trước/đúng giờ thi, đủ số tiết 45 phút. */
export function examPeriods(exam: ExamRef, periods: PeriodInfo[]): number[] {
  const t = timeToMinutes(exam.startTime);
  let first = periods[0]?.number ?? 1;
  for (const p of periods) if (timeToMinutes(p.startTime) <= t) first = p.number;
  const n = Math.max(1, Math.ceil(exam.durationMinutes / 45));
  // Không vượt sang buổi khác (sáng 1–5, chiều 6–9)
  const session = periods.find((p) => p.number === first)?.session;
  return periods
    .filter((p) => p.number >= first && p.number < first + n && p.session === session)
    .map((p) => p.number);
}

const overlaps = (h: HolidayRef, day: DateKey) => h.startDate <= day && day <= h.endDate;

export function resolveTimetable(input: ResolveInput): { days: TimetableDay[]; lessons: Lesson[] } {
  const { periods } = input;
  const periodOf = new Map(periods.map((p) => [p.number, p]));
  const slotKey = (c: string, s: string, d: number, p: number) => `${c}|${s}|${d}|${p}`;
  const slots = new Map(
    input.slots.map((s) => [slotKey(s.classId, s.semesterId, s.dayOfWeek, s.periodNumber), s]),
  );
  const overrides = new Map(
    input.overrides.map((o) => [`${o.classId}|${o.date}|${o.periodNumber}`, o]),
  );

  const days: TimetableDay[] = [];
  const lessons: Lesson[] = [];

  for (const date of eachDay(input.from, input.to)) {
    const dow = isoDayOfWeek(date);
    const semester = input.semesters.find((s) => s.startDate <= date && date <= s.endDate);
    const off =
      dow === 7
        ? 'SUNDAY'
        : date < input.year.startDate || date > input.year.endDate
          ? 'OUT_OF_YEAR'
          : !semester
            ? 'BREAK'
            : null;

    // Ngày nghỉ lễ chỉ hiển thị cho cả ngày khi áp dụng cho MỌI lớp đang xem
    const dayHolidays = input.holidays.filter((h) => overlaps(h, date));
    const holidayFor = (cls: ClassRef) =>
      dayHolidays.find((h) => h.type === 'HOLIDAY' && holidayApplies(h.scope, cls));
    const allHoliday =
      input.classes.length > 0 && input.classes.every((c) => holidayFor(c) !== undefined);
    const holiday = allHoliday ? holidayFor(input.classes[0] as ClassRef) : undefined;
    const event = dayHolidays.find(
      (h) => h.type === 'EVENT' && input.classes.some((c) => holidayApplies(h.scope, c)),
    );
    const dayExams = input.exams.filter(
      (e) =>
        e.date === date &&
        input.classes.some(
          (c) => e.classId === c.id || (e.classId === null && e.grade === c.grade),
        ),
    );
    const dayAdjustments = input.adjustments.filter(
      (a) => a.date === date && input.classes.some((c) => adjustmentApplies(a, c)),
    );

    days.push({
      date,
      holiday: holiday ? { name: holiday.name } : null,
      event: event ? { name: event.name } : null,
      off,
      semesterName: semester?.name ?? null,
      adjustments: dayAdjustments.map((a) => ({ id: a.id, title: a.title, reason: a.reason })),
      exams: dayExams.map((e) => ({
        id: e.id,
        title: e.title,
        subjectName: e.subject.name,
        startTime: e.startTime,
        room: e.room,
      })),
    });

    if (off || !semester) continue;

    for (const cls of input.classes) {
      if (holidayFor(cls)) continue;
      const classExams = dayExams.filter(
        (e) => e.classId === cls.id || (e.classId === null && e.grade === cls.grade),
      );
      // Ngày thi tập trung cuối kỳ: các tiết học thường của lớp được nghỉ, chỉ còn buổi thi
      const finalDay = classExams.some((e) => e.kind === 'FINAL');
      const examAt = new Map<number, ExamRef>();
      for (const e of classExams) for (const p of examPeriods(e, periods)) examAt.set(p, e);

      for (const period of periods) {
        const p = period.number;
        const base = finalDay ? undefined : slots.get(slotKey(cls.id, semester.id, dow, p));
        const ov = overrides.get(`${cls.id}|${date}|${p}`);
        const exam = examAt.get(p);
        if (!base && !ov && !exam) continue;

        let lesson: Lesson = {
          date,
          periodNumber: p,
          startTime: periodOf.get(p)?.startTime ?? '',
          endTime: periodOf.get(p)?.endTime ?? '',
          classId: cls.id,
          className: cls.name,
          subject: base?.subject ?? null,
          teacherName: base?.teacherName ?? null,
          room: base?.room ?? null,
          lessonType: base?.lessonType ?? 'THEORY',
          status: 'NORMAL',
          note: null,
          activityName: null,
          exam: null,
        };
        let teacherId = base?.teacherId ?? null;

        if (ov) {
          lesson.status = ov.status;
          lesson.note = ov.note;
          if (ov.status !== 'MOVED' && ov.status !== 'CANCELLED') {
            if (ov.subject) {
              lesson.subject = ov.subject;
              lesson.lessonType = ov.lessonType ?? ov.subjectDefaultLesson ?? lesson.lessonType;
            } else if (ov.lessonType) {
              lesson.lessonType = ov.lessonType;
            }
            if (ov.teacherId) {
              teacherId = ov.teacherId;
              lesson.teacherName = ov.teacherName;
            }
            lesson.room = ov.room ?? lesson.room;
            lesson.startTime = ov.startTime ?? lesson.startTime;
            lesson.endTime = ov.endTime ?? lesson.endTime;
            lesson.activityName = ov.activityName;
            if (ov.status === 'ACTIVITY' && !ov.subject) lesson.lessonType = 'PRACTICE';
          }
        }

        if (exam && lesson.status !== 'CANCELLED') {
          lesson.exam = { id: exam.id, title: exam.title, kind: exam.kind };
          lesson.lessonType = 'EXAM';
          // Kiểm tra 15 phút diễn ra trong tiết học bình thường → giữ môn của tiết
          if (!lesson.subject || exam.kind !== 'QUIZ') {
            lesson = {
              ...lesson,
              subject: exam.subject,
              room: exam.room ?? lesson.room,
              teacherName: lesson.subject?.id === exam.subject.id ? lesson.teacherName : null,
            };
            if (lesson.subject?.id !== base?.subject.id) teacherId = null;
          }
        }

        if (!lesson.subject && !lesson.activityName) continue;
        if (input.teacherId && teacherId !== input.teacherId) continue;
        lessons.push(lesson);
      }
    }
  }
  return { days, lessons };
}

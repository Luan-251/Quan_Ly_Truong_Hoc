import { DEFAULT_PERIODS, type SubjectBrief } from '@school/shared';
import { examPeriods, holidayApplies, resolveTimetable, type ResolveInput } from './resolve';

const subj = (code: string, name: string): SubjectBrief => ({
  id: code,
  code,
  name,
  shortName: name,
  color: '#000',
});
const TOAN = subj('TOAN', 'Toán');
const HOA = subj('HOA', 'Hóa học');
const TIN = subj('TIN', 'Tin học');
const periods = DEFAULT_PERIODS.map((p) => ({
  number: p.number,
  startTime: p.start,
  endTime: p.end,
  session: p.session,
}));
const cls = { id: 'c1', name: '11A3', grade: 11 };

function input(extra: Partial<ResolveInput> = {}): ResolveInput {
  return {
    from: '2026-11-30', // Thứ 2
    to: '2026-12-06', // Chủ nhật
    year: { startDate: '2026-09-05', endDate: '2027-05-31' },
    semesters: [
      { id: 's1', name: 'Học kỳ I', order: 1, startDate: '2026-09-05', endDate: '2027-01-10' },
    ],
    periods,
    classes: [cls],
    slots: [
      // Thứ 2 tiết 1–2 Toán, Thứ 4 tiết 3 Hóa, Thứ 4 tiết 6 Tin
      ...[1, 2].map((p) => ({
        classId: 'c1',
        semesterId: 's1',
        dayOfWeek: 1,
        periodNumber: p,
        subject: TOAN,
        teacherId: 't-toan',
        teacherName: 'Thầy Bảo',
        room: 'A201',
        lessonType: 'THEORY' as const,
      })),
      {
        classId: 'c1',
        semesterId: 's1',
        dayOfWeek: 3,
        periodNumber: 3,
        subject: HOA,
        teacherId: 't-ha',
        teacherName: 'Cô Hà',
        room: 'A201',
        lessonType: 'THEORY',
      },
      {
        classId: 'c1',
        semesterId: 's1',
        dayOfWeek: 3,
        periodNumber: 6,
        subject: TIN,
        teacherId: 't-tin',
        teacherName: 'Thầy Khải',
        room: 'Phòng máy B3',
        lessonType: 'PRACTICE',
      },
    ],
    overrides: [],
    exams: [],
    holidays: [],
    adjustments: [],
    ...extra,
  };
}

describe('resolveTimetable', () => {
  it('builds concrete lessons for each weekday and marks Sunday off', () => {
    const r = resolveTimetable(input());
    expect(r.lessons).toHaveLength(4);
    expect(r.days).toHaveLength(7);
    expect(r.days[6]?.off).toBe('SUNDAY');
    expect(r.lessons[0]).toMatchObject({ date: '2026-11-30', periodNumber: 1, startTime: '07:00' });
  });

  it('applies moved / swapped overrides', () => {
    const r = resolveTimetable(
      input({
        overrides: [
          {
            classId: 'c1',
            date: '2026-12-02',
            periodNumber: 6,
            status: 'MOVED',
            subject: null,
            subjectDefaultLesson: null,
            teacherId: null,
            teacherName: null,
            room: null,
            lessonType: null,
            startTime: null,
            endTime: null,
            note: 'Đã dời',
            activityName: null,
          },
          {
            classId: 'c1',
            date: '2026-11-30',
            periodNumber: 6,
            status: 'SWAPPED',
            subject: TIN,
            subjectDefaultLesson: 'PRACTICE',
            teacherId: null,
            teacherName: null,
            room: 'Phòng máy B3',
            lessonType: null,
            startTime: null,
            endTime: null,
            note: null,
            activityName: null,
          },
        ],
      }),
    );
    const moved = r.lessons.find((l) => l.date === '2026-12-02' && l.periodNumber === 6);
    expect(moved).toMatchObject({ status: 'MOVED', subject: TIN });
    const swapped = r.lessons.find((l) => l.date === '2026-11-30' && l.periodNumber === 6);
    expect(swapped).toMatchObject({ status: 'SWAPPED', lessonType: 'PRACTICE' });
  });

  it('places a 15-minute quiz inside the normal lesson', () => {
    const r = resolveTimetable(
      input({
        exams: [
          {
            id: 'e1',
            classId: 'c1',
            grade: null,
            date: '2026-12-02',
            startTime: '08:40',
            durationMinutes: 15,
            title: 'Kiểm tra 15 phút',
            kind: 'QUIZ',
            subject: HOA,
            room: 'A201',
          },
        ],
      }),
    );
    const l = r.lessons.find((x) => x.date === '2026-12-02' && x.periodNumber === 3);
    expect(l).toMatchObject({ lessonType: 'EXAM', subject: HOA, exam: { id: 'e1' } });
    expect(r.days[2]?.exams).toHaveLength(1);
  });

  it('skips lessons on holidays and only keeps the teacher own lessons', () => {
    const r = resolveTimetable(
      input({
        holidays: [
          {
            name: 'Nghỉ lễ',
            startDate: '2026-11-30',
            endDate: '2026-11-30',
            type: 'HOLIDAY',
            scope: 'Toàn trường',
          },
        ],
        teacherId: 't-ha',
      }),
    );
    expect(r.days[0]?.holiday?.name).toBe('Nghỉ lễ');
    expect(r.lessons.map((l) => l.subject?.code)).toEqual(['HOA']);
  });

  it('final exam day replaces regular lessons with the exam', () => {
    const r = resolveTimetable(
      input({
        exams: [
          {
            id: 'e2',
            classId: null,
            grade: 11,
            date: '2026-11-30',
            startTime: '07:30',
            durationMinutes: 90,
            title: 'Cuối kỳ I',
            kind: 'FINAL',
            subject: HOA,
            room: 'A105',
          },
        ],
      }),
    );
    const monday = r.lessons.filter((l) => l.date === '2026-11-30');
    expect(monday.map((l) => l.periodNumber)).toEqual([1, 2]);
    expect(monday.every((l) => l.subject?.code === 'HOA' && l.lessonType === 'EXAM')).toBe(true);
  });
});

describe('helpers', () => {
  it('maps exam time to periods within one session', () => {
    const e = { startTime: '09:00', durationMinutes: 45 } as Parameters<typeof examPeriods>[0];
    expect(examPeriods(e, periods)).toEqual([3]);
    const long = { startTime: '10:30', durationMinutes: 120 } as Parameters<typeof examPeriods>[0];
    expect(examPeriods(long, periods)).toEqual([5]);
  });

  it('matches holiday scopes', () => {
    expect(holidayApplies('Toàn trường', cls)).toBe(true);
    expect(holidayApplies('Khối 11', cls)).toBe(true);
    expect(holidayApplies('Khối 10', cls)).toBe(false);
    expect(holidayApplies('11A3', cls)).toBe(true);
  });
});

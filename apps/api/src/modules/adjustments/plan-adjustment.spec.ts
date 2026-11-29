import { DEFAULT_PERIODS, type AdjustmentInput, type Lesson } from '@school/shared';
import { planAdjustment, shortenedTimes, type PlanContext } from './plan-adjustment';

const periods = DEFAULT_PERIODS.map((p) => ({
  number: p.number,
  startTime: p.start,
  endTime: p.end,
  session: p.session,
}));

const lesson = (classId: string, p: number, name = 'Toán'): Lesson => ({
  date: '2026-12-08',
  periodNumber: p,
  startTime: periods[p - 1]!.startTime,
  endTime: periods[p - 1]!.endTime,
  classId,
  className: classId,
  subject: { id: name, code: name, name, shortName: name, color: '#000' },
  teacherName: null,
  room: 'A201',
  lessonType: 'THEORY',
  status: 'NORMAL',
  note: null,
  activityName: null,
  exam: null,
});

const ctx = (extra: Partial<PlanContext> = {}): PlanContext => ({
  today: '2026-11-30',
  year: { startDate: '2026-09-05', endDate: '2027-05-31' },
  semesters: [{ name: 'Học kỳ I', startDate: '2026-09-05', endDate: '2027-01-10' }],
  periods,
  classes: [
    { id: 'c1', name: '11A3', grade: 11, studentCount: 40 },
    { id: 'c2', name: '11A4', grade: 11, studentCount: 38 },
  ],
  lessons: [lesson('c1', 1), lesson('c1', 2, 'Lý'), lesson('c2', 1)],
  holidayName: null,
  sourceSlots: [],
  existing: [],
  ...extra,
});

const input = (extra: Partial<AdjustmentInput> = {}): AdjustmentInput => ({
  date: '2026-12-08', // Thứ 3
  scope: 'GRADE',
  scopeGrade: 11,
  fromPeriod: 1,
  toPeriod: 5,
  type: 'DAY_OFF',
  reason: 'Trường làm điểm thi',
  responsible: 'Thầy Phúc',
  notify: true,
  ...extra,
});

describe('planAdjustment', () => {
  it('cancels existing lessons for a day off and counts affected students', () => {
    const r = planAdjustment(input(), ctx());
    expect(r.errors).toEqual([]);
    expect(r.lessonCount).toBe(3);
    expect(r.classCount).toBe(2);
    expect(r.studentCount).toBe(78);
    expect(r.overrides.every((o) => o.status === 'CANCELLED')).toBe(true);
    expect(r.rows[0]).toMatchObject({ periodNumber: 1, before: 'Toán', after: 'Nghỉ' });
  });

  it('rejects Sunday, out-of-year, holidays and overlapping adjustments', () => {
    expect(planAdjustment(input({ date: '2026-12-06' }), ctx()).errors[0]).toMatch(/Chủ nhật/);
    expect(planAdjustment(input({ date: '2027-07-01' }), ctx()).errors.join()).toMatch(
      /ngoài năm học/,
    );
    expect(planAdjustment(input(), ctx({ holidayName: 'Lễ' })).errors.join()).toMatch(/ngày nghỉ/);
    const overlap = ctx({
      existing: [{ title: 'Nghỉ học', classIds: ['c1'], fromPeriod: 3, toPeriod: 9 }],
    });
    expect(planAdjustment(input(), overlap).errors.join()).toMatch(/Trùng/);
  });

  it('warns for past dates and requires reason + responsible person', () => {
    const r = planAdjustment(input({ date: '2026-11-24', reason: '', responsible: '' }), ctx());
    expect(r.warnings.join()).toMatch(/đã qua/);
    expect(r.errors).toEqual(
      expect.arrayContaining([expect.stringMatching(/lý do/), expect.stringMatching(/phụ trách/)]),
    );
  });

  it('teaches makeup from another weekday and cancels periods without a source lesson', () => {
    const r = planAdjustment(
      input({
        type: 'MAKEUP',
        sourceDayOfWeek: 5,
        scope: 'CLASS',
        scopeClassId: 'c1',
        toPeriod: 2,
      }),
      ctx({
        classes: [{ id: 'c1', name: '11A3', grade: 11, studentCount: 40 }],
        sourceSlots: [
          {
            classId: 'c1',
            periodNumber: 1,
            subjectId: 'hoa',
            subjectName: 'Hóa học',
            teacherId: 't',
            room: 'A201',
          },
        ],
      }),
    );
    expect(r.overrides.map((o) => [o.periodNumber, o.status, o.subjectId])).toEqual([
      [1, 'MAKEUP', 'hoa'],
      [2, 'CANCELLED', null],
    ]);
    // Dạy bù theo TKB chính ngày đó → lỗi
    expect(planAdjustment(input({ type: 'MAKEUP', sourceDayOfWeek: 2 }), ctx()).errors[0]).toMatch(
      /thứ khác/,
    );
  });

  it('shortens periods keeping original breaks', () => {
    const t = shortenedTimes(periods, [1, 2, 3, 4, 5], 35);
    // 07:00–07:35, nghỉ 5' → 07:40–08:15, nghỉ 5' → 08:20–08:55, nghỉ 15' → 09:10–09:45, 09:50–10:25
    expect(t.get(1)).toEqual({ start: '07:00', end: '07:35' });
    expect(t.get(2)).toEqual({ start: '07:40', end: '08:15' });
    expect(t.get(4)).toEqual({ start: '09:10', end: '09:45' });
    expect(t.get(5)).toEqual({ start: '09:50', end: '10:25' });
  });

  it('shifts times when rescheduling', () => {
    const r = planAdjustment(input({ type: 'RESCHEDULE', shiftMinutes: 30, toPeriod: 1 }), ctx());
    expect(r.overrides[0]).toMatchObject({ startTime: '07:30', endTime: '08:15' });
  });
});

import type { Lesson, TimetableDay } from '@school/shared';
import { countLessons, dayKind, mergeLessons } from './utils';

const lesson = (p: number, over: Partial<Lesson> = {}): Lesson => ({
  date: '2026-11-30',
  periodNumber: p,
  startTime: `0${6 + p}:00`,
  endTime: `0${6 + p}:45`,
  classId: 'c1',
  className: '11A3',
  subject: { id: 'toan', code: 'TOAN', name: 'Toán', shortName: 'Toán', color: '#000' },
  teacherName: 'Thầy Bảo',
  room: 'A201',
  lessonType: 'THEORY',
  status: 'NORMAL',
  note: null,
  activityName: null,
  exam: null,
  ...over,
});

const day = (over: Partial<TimetableDay> = {}): TimetableDay => ({
  date: '2026-11-30',
  holiday: null,
  event: null,
  off: null,
  semesterName: 'Học kỳ I',
  adjustments: [],
  exams: [],
  ...over,
});

describe('timetable utils', () => {
  it('merges consecutive identical periods', () => {
    const blocks = mergeLessons([lesson(2), lesson(1), lesson(4)]);
    expect(blocks.map((b) => [b.first.periodNumber, b.last.periodNumber])).toEqual([
      [1, 2],
      [4, 4],
    ]);
  });

  it('does not merge when status differs', () => {
    const blocks = mergeLessons([lesson(1), lesson(2, { status: 'MOVED' })]);
    expect(blocks).toHaveLength(2);
  });

  it('counts only active lessons', () => {
    expect(countLessons([lesson(1), lesson(2, { status: 'CANCELLED' })])).toBe(1);
  });

  it('classifies days for the month view', () => {
    expect(dayKind(day(), [lesson(1)])).toBe('hoc');
    expect(dayKind(day({ holiday: { name: 'Lễ' } }), [])).toBe('nghi');
    expect(dayKind(day({ off: 'SUNDAY' }), [])).toBe('off');
    expect(dayKind(day(), [lesson(1, { exam: { id: 'e', title: 'KT', kind: 'QUIZ' } })])).toBe(
      'thi',
    );
  });
});

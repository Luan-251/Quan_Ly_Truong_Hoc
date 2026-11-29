import type { DateKey, SchoolYearInfo, TimetableRange } from '@school/shared';
import { api } from '@/lib/api-client';

/** Nguồn dữ liệu lịch: TKB của học sinh hoặc lịch dạy của giáo viên. */
export type TimetableSource = 'student' | 'teacher';

const PATH: Record<TimetableSource, string> = {
  student: '/timetable/me',
  teacher: '/timetable/teaching',
};

export const timetableApi = {
  range: (source: TimetableSource, from: DateKey, to: DateKey) =>
    api.get<TimetableRange>(PATH[source], { params: { from, to } }).then((r) => r.data),
  currentYear: () => api.get<SchoolYearInfo>('/school-years/current').then((r) => r.data),
};

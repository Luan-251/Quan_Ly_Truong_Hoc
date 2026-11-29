import type { GradeReport, SemesterOption } from '@school/shared';
import { api } from '@/lib/api-client';

export const gradesApi = {
  myOptions: () => api.get<SemesterOption[]>('/grades/me/options').then((r) => r.data),
  myReport: (semester?: string) =>
    api.get<GradeReport>('/grades/me', { params: { semester } }).then((r) => r.data),
};

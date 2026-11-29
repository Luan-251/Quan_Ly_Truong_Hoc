import type {
  GradeReport,
  GradeSheetKey,
  GradeSheetView,
  SaveGradeSheetInput,
  SemesterOption,
  TeachingSheetSummary,
} from '@school/shared';
import { api } from '@/lib/api-client';

export const gradesApi = {
  myOptions: () => api.get<SemesterOption[]>('/grades/me/options').then((r) => r.data),
  myReport: (semester?: string) =>
    api.get<GradeReport>('/grades/me', { params: { semester } }).then((r) => r.data),
  teaching: (semesterId: string) =>
    api
      .get<TeachingSheetSummary[]>('/grade-sheets/teaching', { params: { semesterId } })
      .then((r) => r.data),
  sheet: (key: GradeSheetKey) =>
    api.get<GradeSheetView>('/grade-sheets/view', { params: key }).then((r) => r.data),
  save: (input: SaveGradeSheetInput) =>
    api.put<GradeSheetView>('/grade-sheets', input).then((r) => r.data),
  submit: (key: GradeSheetKey) =>
    api.post<GradeSheetView>('/grade-sheets/submit', key).then((r) => r.data),
};

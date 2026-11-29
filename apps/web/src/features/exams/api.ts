import type { ExamItem } from '@school/shared';
import { api } from '@/lib/api-client';

export const examsApi = {
  mine: () => api.get<ExamItem[]>('/exams/me').then((r) => r.data),
};

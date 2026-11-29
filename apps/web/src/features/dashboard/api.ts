import type { StudentDashboard } from '@school/shared';
import { api } from '@/lib/api-client';

export const dashboardApi = {
  student: () => api.get<StudentDashboard>('/dashboard/student').then((r) => r.data),
};

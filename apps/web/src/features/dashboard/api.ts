import type { StudentDashboard, TeacherDashboard } from '@school/shared';
import { api } from '@/lib/api-client';

export const dashboardApi = {
  teacher: () => api.get<TeacherDashboard>('/dashboard/teacher').then((r) => r.data),
  student: () => api.get<StudentDashboard>('/dashboard/student').then((r) => r.data),
};

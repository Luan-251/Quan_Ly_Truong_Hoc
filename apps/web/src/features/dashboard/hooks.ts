import { useQuery } from '@tanstack/react-query';
import { dashboardApi } from './api';

export function useStudentDashboard() {
  return useQuery({ queryKey: ['dashboard', 'student'], queryFn: dashboardApi.student });
}

export function useTeacherDashboard() {
  return useQuery({ queryKey: ['dashboard', 'teacher'], queryFn: dashboardApi.teacher });
}

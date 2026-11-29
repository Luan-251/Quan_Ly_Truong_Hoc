import type { ClassBrief, SubjectRow } from '@school/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

/** Danh sách lớp năm học hiện tại (dùng ở nhiều trang quản trị) */
export function useClasses(grade?: number) {
  return useQuery({
    queryKey: ['classes', grade ?? 'all'],
    queryFn: () => api.get<ClassBrief[]>('/classes', { params: { grade } }).then((r) => r.data),
    staleTime: 60_000,
  });
}

/** Danh sách môn học */
export function useSubjects() {
  return useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get<SubjectRow[]>('/subjects').then((r) => r.data),
    staleTime: 5 * 60_000,
  });
}

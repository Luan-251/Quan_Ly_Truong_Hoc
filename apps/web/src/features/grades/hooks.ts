import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { gradesApi } from './api';

/** Các học kỳ có thể chọn (mới nhất trước) */
export function useMySemesterOptions() {
  return useQuery({ queryKey: ['grades', 'me', 'options'], queryFn: gradesApi.myOptions });
}

/** Kết quả học tập theo học kỳ (undefined = học kỳ mới nhất) */
export function useMyGradeReport(semester?: string) {
  return useQuery({
    queryKey: ['grades', 'me', semester ?? 'latest'],
    queryFn: () => gradesApi.myReport(semester),
    placeholderData: keepPreviousData,
  });
}

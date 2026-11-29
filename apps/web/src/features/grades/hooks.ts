import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GradeSheetKey } from '@school/shared';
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

/** Tóm tắt bảng điểm các lớp giáo viên dạy trong học kỳ */
export function useTeachingSheets(semesterId: string | undefined) {
  return useQuery({
    queryKey: ['grade-sheets', 'teaching', semesterId],
    queryFn: () => gradesApi.teaching(semesterId as string),
    enabled: !!semesterId,
  });
}

export function useGradeSheet(key: GradeSheetKey | null) {
  return useQuery({
    queryKey: ['grade-sheets', 'view', key],
    queryFn: () => gradesApi.sheet(key as GradeSheetKey),
    enabled: !!key,
  });
}

/** Lưu nháp / nộp: cập nhật lại bảng điểm và tóm tắt */
export function useSaveGradeSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: gradesApi.save,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['grade-sheets'] }),
  });
}

export function useSubmitGradeSheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: gradesApi.submit,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['grade-sheets'] }),
  });
}

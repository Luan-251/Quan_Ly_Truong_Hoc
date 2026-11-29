import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { attendanceApi } from './api';

export function useMyAttendance() {
  return useQuery({ queryKey: ['attendance', 'me'], queryFn: attendanceApi.mine });
}

export function useCreateLeave() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: attendanceApi.createLeave,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance'] }),
  });
}

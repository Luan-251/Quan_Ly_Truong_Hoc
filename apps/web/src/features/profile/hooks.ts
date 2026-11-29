import { useMutation, useQuery } from '@tanstack/react-query';
import { profileApi } from './api';

export function useStudentProfile() {
  return useQuery({ queryKey: ['profile', 'student'], queryFn: profileApi.student });
}

export function useRequestProfileUpdate() {
  return useMutation({ mutationFn: profileApi.requestUpdate });
}

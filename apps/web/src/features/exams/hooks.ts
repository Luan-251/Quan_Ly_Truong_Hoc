import { useQuery } from '@tanstack/react-query';
import { examsApi } from './api';

export function useMyExams() {
  return useQuery({ queryKey: ['exams', 'me'], queryFn: examsApi.mine });
}

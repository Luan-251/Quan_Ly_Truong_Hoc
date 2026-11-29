import type { LeaveRequestInput, LeaveRequestItem, MyAttendance } from '@school/shared';
import { api } from '@/lib/api-client';

export const attendanceApi = {
  mine: () => api.get<MyAttendance>('/attendance/me').then((r) => r.data),
  createLeave: (input: LeaveRequestInput) =>
    api.post<LeaveRequestItem>('/leave-requests', input).then((r) => r.data),
};

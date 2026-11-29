import type { ProfileUpdateRequestInput, StudentProfile, TeacherProfile } from '@school/shared';
import { api } from '@/lib/api-client';

export const profileApi = {
  teacher: () => api.get<TeacherProfile>('/teachers/me').then((r) => r.data),
  student: () => api.get<StudentProfile>('/students/me').then((r) => r.data),
  requestUpdate: (input: ProfileUpdateRequestInput) =>
    api.post('/profile-update-requests', input).then((r) => r.data),
};

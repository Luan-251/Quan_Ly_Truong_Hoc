import type { ProfileUpdateRequestInput, StudentProfile } from '@school/shared';
import { api } from '@/lib/api-client';

export const profileApi = {
  student: () => api.get<StudentProfile>('/students/me').then((r) => r.data),
  requestUpdate: (input: ProfileUpdateRequestInput) =>
    api.post('/profile-update-requests', input).then((r) => r.data),
};

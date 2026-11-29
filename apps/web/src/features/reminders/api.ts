import type { ReminderItem } from '@school/shared';
import { api } from '@/lib/api-client';

export const remindersApi = {
  mine: () => api.get<ReminderItem[]>('/reminders/me').then((r) => r.data),
  unreadCount: () =>
    api.get<{ count: number }>('/reminders/me/unread-count').then((r) => r.data.count),
  read: (id: string) => api.post(`/reminders/${id}/read`),
  readAll: () => api.post('/reminders/me/read-all'),
};

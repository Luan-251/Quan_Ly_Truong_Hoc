import { useQuery } from '@tanstack/react-query';
import type { Role } from '@school/shared';
import { useUnreadReminders } from '@/features/reminders/hooks';
import { api } from '@/lib/api-client';

/**
 * Số đếm hiện trên menu (chấm đỏ): nhắc nhở chưa xem, tin nhắn chưa đọc.
 * Trả về map: key mục menu → số.
 */
export function useMenuBadges(role: Role): Record<string, number> {
  const reminders = useUnreadReminders(role === 'STUDENT');
  const messages = useQuery({
    queryKey: ['messages', 'unread'],
    queryFn: () => api.get<{ count: number }>('/messages/unread-count').then((r) => r.data.count),
    enabled: role !== 'ADMIN',
    refetchInterval: 120_000,
  });
  return {
    'nhac-nho': reminders.data ?? 0,
    'so-lien-lac': messages.data ?? 0,
  };
}

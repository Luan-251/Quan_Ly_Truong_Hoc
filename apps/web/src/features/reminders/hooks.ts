import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { remindersApi } from './api';

export function useMyReminders() {
  return useQuery({ queryKey: ['reminders', 'me'], queryFn: remindersApi.mine });
}

/** Số nhắc nhở chưa xem (hiện trên sidebar / thanh trên cùng / trang chủ) */
export function useUnreadReminders(enabled = true) {
  return useQuery({
    queryKey: ['reminders', 'unread'],
    queryFn: remindersApi.unreadCount,
    enabled,
    refetchInterval: 120_000,
  });
}

/** Sau khi đánh dấu đã xem: tải lại danh sách + số chưa xem + trang chủ */
function useInvalidate() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: ['reminders'] });
    void qc.invalidateQueries({ queryKey: ['dashboard'] });
  };
}

export function useReadReminder() {
  const done = useInvalidate();
  return useMutation({ mutationFn: remindersApi.read, onSuccess: done });
}

export function useReadAllReminders() {
  const done = useInvalidate();
  return useMutation({ mutationFn: remindersApi.readAll, onSuccess: done });
}

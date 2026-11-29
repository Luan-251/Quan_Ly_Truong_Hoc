import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { messagesApi } from './api';

export function useThreads() {
  return useQuery({
    queryKey: ['messages', 'threads'],
    queryFn: messagesApi.threads,
    refetchInterval: 30_000,
  });
}

export function useThread(userId: string | null) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: ['messages', 'thread', userId],
    queryFn: async () => {
      const data = await messagesApi.thread(userId as string);
      // Mở hội thoại = đã đọc → cập nhật số chưa đọc ở danh sách
      void qc.invalidateQueries({ queryKey: ['messages', 'threads'] });
      void qc.invalidateQueries({ queryKey: ['messages', 'unread'] });
      return data;
    },
    enabled: !!userId,
    refetchInterval: 30_000,
  });
}

export function useContacts(enabled: boolean) {
  return useQuery({ queryKey: ['messages', 'contacts'], queryFn: messagesApi.contacts, enabled });
}

export function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: messagesApi.send,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['messages'] }),
  });
}

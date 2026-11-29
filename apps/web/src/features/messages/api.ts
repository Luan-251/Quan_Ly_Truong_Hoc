import type { Contact, MessageItem, SendMessageInput, ThreadSummary } from '@school/shared';
import { api } from '@/lib/api-client';

export const messagesApi = {
  contacts: () => api.get<Contact[]>('/messages/contacts').then((r) => r.data),
  threads: () => api.get<ThreadSummary[]>('/messages/threads').then((r) => r.data),
  thread: (userId: string) =>
    api.get<MessageItem[]>(`/messages/threads/${userId}`).then((r) => r.data),
  send: (input: SendMessageInput) => api.post<MessageItem>('/messages', input).then((r) => r.data),
};

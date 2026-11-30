import type { Role } from '@school/shared';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  toast,
  FILL_GRID,
  ScrollArea,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { useContacts, useSendMessage, useThread, useThreads } from '../hooks';

/** Hộp soạn tin nhắn mới: chọn người nhận trong danh sách được phép */
function NewMessageModal({
  open,
  onClose,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  onSent: (userId: string) => void;
}) {
  const contacts = useContacts(open);
  const send = useSendMessage();
  const [to, setTo] = useState('');
  const [body, setBody] = useState('');
  const list = contacts.data ?? [];
  const submit = async () => {
    const recipientId = to || list[0]?.userId;
    if (!recipientId || !body.trim()) return toast('Nhập nội dung tin nhắn', 'warning');
    try {
      await send.mutateAsync({ recipientId, body });
      toast('Đã gửi tin nhắn');
      setBody('');
      onSent(recipientId);
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };
  return (
    <Modal
      open={open}
      title="Tin nhắn mới"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button
            variant="primary"
            icon="send"
            loading={send.isPending}
            onClick={() => void submit()}
          >
            Gửi
          </Button>
        </>
      }
    >
      {contacts.isLoading ? (
        <LoadingState />
      ) : (
        <>
          <Select
            label="Gửi đến"
            value={to || list[0]?.userId}
            onChange={(e) => setTo(e.target.value)}
            options={list.map((c) => ({ value: c.userId, label: `${c.name} – ${c.role}` }))}
          />
          <div className="field-label">
            <label htmlFor="new-msg">Nội dung</label>
            <textarea
              id="new-msg"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="input min-h-[84px] resize-y"
            />
          </div>
        </>
      )}
    </Modal>
  );
}

/** Sổ liên lạc điện tử (dùng chung học sinh / giáo viên): danh sách hội thoại + khung chat. */
export function MessagesPage({ role }: { role: Role }) {
  const [params, setParams] = useSearchParams();
  const threads = useThreads();
  const list = threads.data ?? [];
  const selected = params.get('voi') ?? list[0]?.contact.userId ?? null;
  const thread = useThread(selected);
  const current = list.find((t) => t.contact.userId === selected)?.contact;
  const send = useSendMessage();
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);

  // Cuộn xuống tin nhắn mới nhất
  useEffect(() => {
    const c = chatRef.current;
    if (c) c.scrollTop = c.scrollHeight;
  }, [thread.data]);

  const pick = (userId: string) => setParams({ voi: userId }, { replace: true });
  const submit = async () => {
    if (!selected || !text.trim()) return;
    try {
      await send.mutateAsync({ recipientId: selected, body: text });
      setText('');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <>
      <PageHeader
        crumb={crumbOf(role, 'so-lien-lac')}
        title="Sổ liên lạc điện tử"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
            Tin nhắn mới
          </Button>
        }
      />
      {threads.isLoading ? (
        <LoadingState />
      ) : threads.isError ? (
        <Card>
          <ErrorState
            message={errorMessage(threads.error)}
            onRetry={() => void threads.refetch()}
          />
        </Card>
      ) : list.length === 0 ? (
        <Card>
          <EmptyState
            icon="msg"
            title="Chưa có tin nhắn"
            description="Bấm “Tin nhắn mới” để liên lạc với giáo viên hoặc nhà trường."
          />
        </Card>
      ) : (
        <div className={cn(FILL_GRID, 'min-[1100px]:grid-cols-[320px_minmax(0,1fr)]')}>
          <Card fill title="Hội thoại">
            <ScrollArea fill className="flex flex-col gap-1">
              {list.map((t) => (
                <button
                  key={t.contact.userId}
                  type="button"
                  onClick={() => pick(t.contact.userId)}
                  aria-current={t.contact.userId === selected}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg p-2.5 text-left hover:bg-hov',
                    t.contact.userId === selected &&
                      'bg-[color-mix(in_srgb,var(--pri)_12%,transparent)]',
                  )}
                >
                  <Avatar
                    name={t.contact.name.replace(/^(Cô|Thầy) /, '')}
                    color={t.contact.avatarColor}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <div className={cn('text-[13px]', t.unread > 0 && 'font-semibold')}>
                      {t.contact.name}
                    </div>
                    <div className="text-xs text-mut">{t.contact.role}</div>
                    <div className="truncate text-xs text-dim">{t.lastMessage.body}</div>
                  </div>
                  {t.unread > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[10px] font-bold text-white">
                      {t.unread}
                    </span>
                  )}
                </button>
              ))}
            </ScrollArea>
          </Card>
          <Card
            fill
            title={current?.name ?? 'Hội thoại'}
            actions={current && <Badge color="mut">{current.role}</Badge>}
          >
            <div
              ref={chatRef}
              className="flex max-h-[420px] min-h-[200px] flex-col gap-2.5 overflow-auto px-0.5 py-1 md:max-h-none md:min-h-0 md:flex-1"
              aria-live="polite"
            >
              {thread.isLoading && <LoadingState />}
              {(thread.data ?? []).map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'max-w-[76%] whitespace-pre-wrap rounded-xl px-3 py-2.5 text-[13px]',
                    m.mine
                      ? 'self-end bg-[color-mix(in_srgb,var(--pri)_18%,transparent)]'
                      : 'bg-card2',
                  )}
                >
                  {m.body}
                  <small className="mt-1 block text-[11px] text-mut">
                    {formatDateTime(m.createdAt)}
                  </small>
                </div>
              ))}
            </div>
            <form
              className="mt-3.5 flex shrink-0 gap-2.5"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              <input
                className="input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Nhập tin nhắn..."
                aria-label="Tin nhắn"
                maxLength={2000}
              />
              <Button type="submit" variant="primary" icon="send" loading={send.isPending}>
                Gửi
              </Button>
            </form>
          </Card>
        </div>
      )}
      <NewMessageModal
        open={open}
        onClose={() => setOpen(false)}
        onSent={(id) => {
          setOpen(false);
          pick(id);
        }}
      />
    </>
  );
}

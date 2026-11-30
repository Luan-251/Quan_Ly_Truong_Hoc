import { REMINDER_TYPE_LABELS, type ReminderItem, type ReminderType } from '@school/shared';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Icon,
  LoadingState,
  PageHeader,
  Tabs,
  toast,
  FILL_GRID,
  ScrollArea,
} from '@/components/ui';
import { crumbOf, menuPath } from '@/app/menu';
import { errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';
import { useMyReminders, useReadAllReminders, useReadReminder } from '../hooks';

type Filter = 'all' | 'new' | ReminderType;
const TYPE_COLOR: Record<ReminderType, 'amber' | 'pri' | 'purple'> = {
  EXAM: 'amber',
  HOMEWORK: 'pri',
  NOTICE: 'purple',
};

/** Học sinh: Nhắc nhở (lọc theo loại, xem chi tiết, đánh dấu đã xem) */
export function StudentRemindersPage() {
  const q = useMyReminders();
  const read = useReadReminder();
  const readAll = useReadAllReminders();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<string | null>(null);
  const all = q.data ?? [];
  const unread = all.filter((r) => !r.readAt).length;
  const list = all.filter((r) =>
    filter === 'all' ? true : filter === 'new' ? !r.readAt : r.type === filter,
  );
  const current = all.find((r) => r.id === selected) ?? list[0];

  const open = (r: ReminderItem) => {
    setSelected(r.id);
    if (!r.readAt) read.mutate(r.id);
  };

  return (
    <>
      <PageHeader
        crumb={crumbOf('STUDENT', 'nhac-nho')}
        title="Nhắc nhở"
        actions={
          <Button
            icon="check"
            disabled={unread === 0}
            loading={readAll.isPending}
            onClick={() =>
              readAll.mutate(undefined, {
                onSuccess: () => toast('Đã đánh dấu tất cả là đã xem'),
                onError: (e) => toast(errorMessage(e), 'error'),
              })
            }
          >
            Đánh dấu tất cả đã xem
          </Button>
        }
      />
      {q.isLoading ? (
        <LoadingState />
      ) : q.isError ? (
        <Card>
          <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
        </Card>
      ) : (
        <div className={cn(FILL_GRID, 'min-[1100px]:grid-cols-[minmax(0,1fr)_400px]')}>
          <Card fill title="Danh sách">
            <Tabs
              value={filter}
              onChange={setFilter}
              items={[
                { value: 'all', label: 'Tất cả' },
                { value: 'new', label: `Chưa xem (${unread})` },
                { value: 'EXAM', label: 'Thi – kiểm tra' },
                { value: 'HOMEWORK', label: 'Bài tập' },
                { value: 'NOTICE', label: 'Nhà trường' },
              ]}
            />
            <ScrollArea fill>
              {list.length === 0 && <div className="py-4 text-mut">Không có nhắc nhở nào.</div>}
              {list.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => open(r)}
                  className={cn(
                    'flex w-full items-start gap-3 border-b border-line py-3 pl-2 text-left last:border-b-0 hover:bg-hov',
                    r.id === current?.id && 'bg-[color-mix(in_srgb,var(--pri)_7%,transparent)]',
                  )}
                >
                  <span
                    className="grid h-[34px] w-[34px] flex-none place-items-center rounded-lg"
                    style={{
                      color: `var(--${TYPE_COLOR[r.type]})`,
                      background: `color-mix(in srgb, var(--${TYPE_COLOR[r.type]}) 15%, transparent)`,
                    }}
                  >
                    <Icon name="bell" size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className={cn('text-[13px]', !r.readAt && 'font-semibold')}>{r.title}</div>
                    <div className="text-xs text-mut">
                      {r.senderName} · {formatDateTime(r.createdAt)}
                    </div>
                  </div>
                  {!r.readAt && (
                    <i
                      className="mt-1.5 h-2 w-2 flex-none rounded-full bg-pri"
                      aria-label="Chưa xem"
                    />
                  )}
                </button>
              ))}
            </ScrollArea>
          </Card>
          {current && (
            <Card fill title="Chi tiết">
              <ScrollArea fill className="flex flex-col gap-3">
                <div>
                  <Badge color={TYPE_COLOR[current.type]}>
                    {REMINDER_TYPE_LABELS[current.type]}
                  </Badge>
                </div>
                <div className="text-[17px] font-semibold">{current.title}</div>
                <div className="text-xs text-mut">
                  {current.senderName} · {formatDateTime(current.createdAt)}
                </div>
                <div className="whitespace-pre-wrap">{current.body}</div>
                <div>
                  <Button icon="msg" onClick={() => navigate(menuPath('STUDENT', 'so-lien-lac'))}>
                    Trả lời qua Sổ liên lạc
                  </Button>
                </div>
              </ScrollArea>
            </Card>
          )}
        </div>
      )}
    </>
  );
}

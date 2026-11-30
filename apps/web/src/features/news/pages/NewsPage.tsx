import { useQuery } from '@tanstack/react-query';
import type { NewsItem, Role } from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Icon,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  type BadgeColor,
  type IconName,
  ScrollArea,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { formatDate } from '@/lib/format';

const CATEGORIES = ['Sự kiện', 'Học vụ', 'Thành tích', 'Tuyển sinh', 'Thông báo'];
const COLOR: Record<string, BadgeColor> = {
  'Sự kiện': 'purple',
  'Học vụ': 'pri',
  'Thành tích': 'green',
  'Tuyển sinh': 'amber',
  'Thông báo': 'red',
};
const ICONS: IconName[] = ['star', 'news', 'school', 'users'];

/** Tin tức nhà trường (dùng chung mọi vai trò) */
export function NewsPage({ role }: { role: Role }) {
  const [category, setCategory] = useState('');
  const [open, setOpen] = useState<NewsItem | null>(null);
  const q = useQuery({
    queryKey: ['news', category],
    queryFn: () =>
      api
        .get<NewsItem[]>('/news', { params: { category: category || undefined } })
        .then((r) => r.data),
  });
  return (
    <>
      <PageHeader
        crumb={crumbOf(role, 'tin-tuc')}
        title="Tin tức nhà trường"
        actions={
          <Select
            aria-label="Chuyên mục"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: '', label: 'Tất cả chuyên mục' },
              ...CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />
        }
      />
      {q.isLoading ? (
        <LoadingState />
      ) : q.isError ? (
        <Card>
          <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
        </Card>
      ) : (q.data ?? []).length === 0 ? (
        <Card>
          <EmptyState icon="news" title="Chưa có tin trong chuyên mục này" />
        </Card>
      ) : (
        <ScrollArea
          fill
          className="grid grid-cols-1 content-start gap-5 md:grid-cols-2 min-[1100px]:grid-cols-3"
        >
          {(q.data ?? []).map((n, i) => {
            const c = COLOR[n.category] ?? 'pri';
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => setOpen(n)}
                className="flex min-w-0 flex-col gap-3 rounded-[10px] border border-line bg-card px-5 pb-5 pt-4 text-left hover:border-line2"
              >
                <div
                  className="grid h-24 w-full place-items-center rounded-lg"
                  style={{
                    color: `var(--${c})`,
                    background: `linear-gradient(135deg, color-mix(in srgb, var(--${c}) 40%, var(--card)), var(--card))`,
                  }}
                >
                  <Icon name={ICONS[i % ICONS.length] as IconName} size={34} />
                </div>
                <div className="flex gap-2">
                  <Badge color={c}>{n.category}</Badge>
                  {n.isPinned && <Badge color="mut">Ghim</Badge>}
                </div>
                <div className="text-[15px] font-semibold">{n.title}</div>
                <div className="text-xs text-mut">{n.summary}</div>
                <div className="text-xs text-dim">{formatDate(n.publishedAt)}</div>
              </button>
            );
          })}
        </ScrollArea>
      )}
      <Modal
        open={!!open}
        title={open?.title ?? ''}
        onClose={() => setOpen(null)}
        footer={<Button onClick={() => setOpen(null)}>Đóng</Button>}
      >
        {open && (
          <>
            <div>
              <Badge color={COLOR[open.category] ?? 'pri'}>{open.category}</Badge>
            </div>
            <div className="text-xs text-mut">Đăng ngày {formatDate(open.publishedAt)}</div>
            <p className="m-0 whitespace-pre-wrap">{open.content}</p>
          </>
        )}
      </Modal>
    </>
  );
}

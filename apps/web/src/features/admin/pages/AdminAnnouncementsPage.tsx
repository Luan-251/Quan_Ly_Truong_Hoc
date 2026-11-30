import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { todayKey, type NewsInput, type NewsItem } from '@school/shared';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  DatePicker,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  Table,
  Tabs,
  toast,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import {
  ReminderComposer,
  type ReminderTarget,
} from '@/features/reminders/components/ReminderComposer';
import { api, errorMessage } from '@/lib/api-client';
import { formatDate } from '@/lib/format';
import { useClasses } from '../hooks';

const CATEGORIES: NewsInput['category'][] = [
  'Sự kiện',
  'Học vụ',
  'Thành tích',
  'Tuyển sinh',
  'Thông báo',
];

function NewsModal({ item, onClose }: { item: NewsItem | 'new' | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [v, setV] = useState<NewsInput>({
    title: '',
    summary: '',
    content: '',
    category: 'Thông báo',
    isPinned: false,
    publishedAt: todayKey(),
  });
  useEffect(() => {
    if (item && item !== 'new')
      setV({
        title: item.title,
        summary: item.summary,
        content: item.content,
        category: item.category as NewsInput['category'],
        isPinned: item.isPinned,
        publishedAt: item.publishedAt.slice(0, 10),
      });
    else if (item === 'new')
      setV({
        title: '',
        summary: '',
        content: '',
        category: 'Thông báo',
        isPinned: false,
        publishedAt: todayKey(),
      });
  }, [item]);
  const save = useMutation({
    mutationFn: () =>
      item && item !== 'new' ? api.patch(`/news/${item.id}`, v) : api.post('/news', v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['news'] });
      toast('Đã lưu tin');
      onClose();
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  if (!item) return null;
  return (
    <Modal
      open
      wide
      title={item === 'new' ? 'Đăng tin mới' : 'Sửa tin'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button
            variant="primary"
            icon="send"
            loading={save.isPending}
            onClick={() => save.mutate()}
          >
            {item === 'new' ? 'Đăng tin' : 'Lưu'}
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          className="sm:col-span-2"
          label="Tiêu đề"
          value={v.title}
          onChange={(e) => setV({ ...v, title: e.target.value })}
        />
        <Select
          label="Chuyên mục"
          value={v.category}
          onChange={(e) => setV({ ...v, category: e.target.value as NewsInput['category'] })}
          options={CATEGORIES.map((c) => ({ value: c, label: c }))}
        />
        <DatePicker
          label="Ngày đăng"
          value={v.publishedAt}
          onChange={(d) => d && setV({ ...v, publishedAt: d })}
        />
        <div className="field-label sm:col-span-2">
          <label htmlFor="news-summary">Tóm tắt</label>
          <textarea
            id="news-summary"
            rows={2}
            className="input resize-y"
            value={v.summary}
            maxLength={400}
            onChange={(e) => setV({ ...v, summary: e.target.value })}
          />
        </div>
        <div className="field-label sm:col-span-2">
          <label htmlFor="news-content">Nội dung</label>
          <textarea
            id="news-content"
            rows={6}
            className="input resize-y"
            value={v.content}
            onChange={(e) => setV({ ...v, content: e.target.value })}
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-[13px]">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--pri)]"
            checked={v.isPinned}
            onChange={(e) => setV({ ...v, isPinned: e.target.checked })}
          />
          Ghim lên đầu
        </label>
      </div>
    </Modal>
  );
}

/** Quản trị: Thông báo & nhắc nhở — gửi nhắc nhở toàn trường / khối / lớp và đăng tin tức */
export function AdminAnnouncementsPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'nhacnho' | 'tintuc'>('nhacnho');
  const classes = useClasses();
  const news = useQuery({
    queryKey: ['news', 'admin'],
    queryFn: () => api.get<NewsItem[]>('/news', { params: { all: '1' } }).then((r) => r.data),
    enabled: tab === 'tintuc',
  });
  const [editing, setEditing] = useState<NewsItem | 'new' | null>(null);
  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/news/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['news'] });
      toast('Đã xóa tin', 'warning');
    },
  });
  const targets: ReminderTarget[] = [
    { value: 'school', label: 'Toàn trường', payload: { target: 'SCHOOL' } },
    ...[10, 11, 12].map((g) => ({
      value: `g${g}`,
      label: `Khối ${g}`,
      payload: { target: 'GRADE' as const, grade: g },
    })),
    ...(classes.data ?? []).map((c) => ({
      value: c.id,
      label: `Lớp ${c.name}`,
      payload: { target: 'CLASS' as const, classId: c.id },
    })),
  ];
  return (
    <>
      <PageHeader crumb={crumbOf('ADMIN', 'thong-bao')} title="Thông báo & nhắc nhở" />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'nhacnho', label: 'Gửi nhắc nhở' },
          { value: 'tintuc', label: 'Tin tức' },
        ]}
      />
      {tab === 'nhacnho' ? (
        <ReminderComposer targets={targets} />
      ) : (
        <Card
          fill
          title="Tin tức"
          actions={
            <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
              Đăng tin
            </Button>
          }
        >
          {news.isLoading ? (
            <LoadingState />
          ) : (
            <Table
              rows={news.data ?? []}
              rowKey={(n) => n.id}
              onRowClick={setEditing}
              columns={[
                {
                  key: 't',
                  header: 'Tiêu đề',
                  render: (n) => (
                    <>
                      {n.title}
                      {n.isPinned && (
                        <Badge color="mut" className="ml-2">
                          Ghim
                        </Badge>
                      )}
                    </>
                  ),
                },
                { key: 'c', header: 'Chuyên mục', render: (n) => n.category },
                {
                  key: 'd',
                  header: 'Ngày đăng',
                  render: (n) => (
                    <span className="num">
                      {formatDate(n.publishedAt)}
                      {new Date(n.publishedAt) > new Date() && (
                        <Badge color="amber" className="ml-2">
                          Hẹn đăng
                        </Badge>
                      )}
                    </span>
                  ),
                },
                {
                  key: 'x',
                  header: '',
                  align: 'right',
                  render: (n) => (
                    <Button
                      size="sm"
                      variant="danger"
                      icon="trash"
                      aria-label={`Xóa tin ${n.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`Xóa tin "${n.title}"?`)) del.mutate(n.id);
                      }}
                    />
                  ),
                },
              ]}
            />
          )}
        </Card>
      )}
      <NewsModal item={editing} onClose={() => setEditing(null)} />
    </>
  );
}

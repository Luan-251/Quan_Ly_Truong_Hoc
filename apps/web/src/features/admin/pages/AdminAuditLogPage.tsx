import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { AuditLogItem } from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Icon,
  LoadingState,
  PageHeader,
  Segmented,
  Sub,
  Table,
  type BadgeColor,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { toCsv } from '@/lib/csv';
import { saveBlob } from '@/lib/download';
import { formatDateTime } from '@/lib/format';

type Cat = '' | 'auth' | 'data' | 'tkb' | 'namhoc' | 'tb' | 'other';
const CATS: Record<Exclude<Cat, ''>, [string, BadgeColor]> = {
  tkb: ['TKB', 'cyan'],
  tb: ['Thông báo', 'purple'],
  auth: ['Tài khoản', 'amber'],
  data: ['Dữ liệu', 'green'],
  namhoc: ['Năm học', 'pri'],
  other: ['Khác', 'mut'],
};

/** Quản trị: Nhật ký hoạt động (mọi thay đổi dữ liệu đều được ghi) */
export function AdminAuditLogPage() {
  const [cat, setCat] = useState<Cat>('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ['audit-logs', cat, q, page],
    queryFn: () =>
      api
        .get<{ items: AuditLogItem[]; total: number; pageSize: number }>('/audit-logs', {
          params: { category: cat || undefined, q: q || undefined, page, pageSize: 30 },
        })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  });
  const pages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1;
  const exportCsv = () => {
    const rows = list.data?.items ?? [];
    saveBlob(
      new Blob(
        [
          toCsv([
            ['Thời gian', 'Người thực hiện', 'Hành động', 'Chi tiết', 'IP'],
            ...rows.map((l) => [
              formatDateTime(l.createdAt),
              l.username ?? 'hệ thống',
              l.label,
              l.detail ?? l.action,
              l.ip ?? '',
            ]),
          ]),
        ],
        { type: 'text/csv;charset=utf-8' },
      ),
      'NhatKy.csv',
    );
  };
  return (
    <>
      <PageHeader
        crumb={crumbOf('ADMIN', 'nhat-ky')}
        title="Nhật ký hoạt động"
        actions={
          <Button icon="download" onClick={exportCsv}>
            Xuất trang này (CSV)
          </Button>
        }
      />
      <Card
        fill
        title="Hoạt động"
        actions={list.data && <span className="text-xs text-mut">{list.data.total} dòng</span>}
      >
        <div className="mb-3 flex shrink-0 flex-wrap items-center gap-2.5">
          <Segmented
            label="Nhóm"
            value={cat}
            onChange={(v) => {
              setCat(v);
              setPage(1);
            }}
            options={[
              { value: '' as Cat, label: 'Tất cả' },
              ...Object.entries(CATS).map(([k, [l]]) => ({ value: k as Cat, label: l })),
            ]}
          />
          <div className="relative min-w-[220px] flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-mut">
              <Icon name="search" size={16} />
            </span>
            <input
              className="input pl-9"
              placeholder="Tìm theo người dùng, hành động, chi tiết..."
              aria-label="Tìm trong nhật ký"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
        {list.isLoading ? (
          <LoadingState />
        ) : list.isError ? (
          <ErrorState message={errorMessage(list.error)} onRetry={() => void list.refetch()} />
        ) : (
          <>
            <Table
              caption="Nhật ký hoạt động"
              rows={list.data?.items ?? []}
              rowKey={(l) => l.id}
              empty="Không có hoạt động phù hợp."
              columns={[
                {
                  key: 't',
                  header: 'Thời gian',
                  render: (l) => <span className="num text-xs">{formatDateTime(l.createdAt)}</span>,
                },
                {
                  key: 'u',
                  header: 'Người thực hiện',
                  render: (l) => (
                    <>
                      {l.username ?? 'hệ thống'}
                      {l.fullName && <Sub>{l.fullName}</Sub>}
                    </>
                  ),
                },
                {
                  key: 'c',
                  header: 'Nhóm',
                  render: (l) => {
                    const c = CATS[l.category as Exclude<Cat, ''>] ?? CATS.other;
                    return <Badge color={c[1]}>{c[0]}</Badge>;
                  },
                },
                {
                  key: 'a',
                  header: 'Hành động',
                  render: (l) => (
                    <>
                      {l.label}
                      <Sub>{l.detail ?? l.action}</Sub>
                    </>
                  ),
                },
                {
                  key: 'ip',
                  header: 'IP',
                  render: (l) => <span className="num text-xs text-mut">{l.ip ?? '—'}</span>,
                },
              ]}
            />
            <div className="mt-3 flex shrink-0 items-center justify-end gap-2.5 text-xs text-mut">
              <Button
                size="sm"
                icon="left"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                aria-label="Trang trước"
              />
              <span className="num">
                Trang {page}/{pages}
              </span>
              <Button
                size="sm"
                icon="right"
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
                aria-label="Trang sau"
              />
            </div>
          </>
        )}
      </Card>
    </>
  );
}

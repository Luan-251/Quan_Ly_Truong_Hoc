import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ROLE_LABELS, type CreatedAccount, type Role } from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Icon,
  InfoBox,
  KeyValue,
  LoadingState,
  Modal,
  PageHeader,
  Segmented,
  Select,
  Table,
  Tabs,
  toast,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { useCurrentUser } from '@/features/auth/store';
import { api, errorMessage } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';

interface UserRow {
  id: string;
  username: string;
  role: Role;
  fullName: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
}
interface Page {
  items: UserRow[];
  total: number;
  page: number;
  pageSize: number;
}

/** Ma trận phân quyền (chỉ xem): quyền được kiểm tra ở backend bằng @Roles */
const MATRIX: [string, boolean, boolean, boolean][] = [
  ['Xem TKB, điểm, lịch thi của chính mình', true, false, false],
  ['Gửi đơn xin nghỉ, làm khảo sát', true, true, false],
  ['Nhập điểm, nộp & khóa (lớp mình dạy)', false, true, false],
  ['Điểm danh, duyệt đơn (lớp CN), gửi nhắc nhở lớp', false, true, false],
  ['Sổ liên lạc', true, true, true],
  ['Sửa dữ liệu gốc: học sinh, giáo viên, lớp, môn', false, false, true],
  ['Sửa TKB, điều chỉnh lịch, lịch thi, năm học', false, false, true],
  ['Mở khóa bảng điểm, tài khoản, nhật ký', false, false, true],
];

/** Quản trị: Tài khoản & phân quyền */
export function AdminAccountsPage() {
  const me = useCurrentUser();
  const qc = useQueryClient();
  const [role, setRole] = useState<'all' | Role>('all');
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState<'accounts' | 'matrix'>('accounts');
  const list = useQuery({
    queryKey: ['users', role, status, q, page],
    queryFn: () =>
      api
        .get<Page>('/users', {
          params: {
            role: role === 'all' ? undefined : role,
            status: status || undefined,
            q: q || undefined,
            page,
            pageSize: 20,
          },
        })
        .then((r) => r.data),
  });
  const lock = useMutation({
    mutationFn: (v: { id: string; locked: boolean }) =>
      api.post(`/users/${v.id}/lock`, { locked: v.locked }),
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: ['users'] });
      toast(
        v.locked ? 'Đã khóa tài khoản và đăng xuất mọi thiết bị' : 'Đã mở khóa tài khoản',
        v.locked ? 'warning' : 'success',
      );
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const [reset, setReset] = useState<CreatedAccount | null>(null);
  const doReset = useMutation({
    mutationFn: (id: string) =>
      api.post<CreatedAccount>(`/users/${id}/reset-password`).then((r) => r.data),
    onSuccess: (r) => {
      void qc.invalidateQueries({ queryKey: ['users'] });
      setReset(r);
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const data = list.data;
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <PageHeader crumb={crumbOf('ADMIN', 'tai-khoan')} title="Tài khoản & phân quyền" />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'accounts', label: 'Tài khoản' },
          { value: 'matrix', label: 'Phân quyền theo vai trò' },
        ]}
      />
      {tab === 'accounts' && (
        <Card
          fill
          title="Tài khoản"
          actions={
            data && (
              <span className="text-xs text-mut">
                {data.total.toLocaleString('vi-VN')} tài khoản
              </span>
            )
          }
        >
          <div className="mb-3 flex shrink-0 flex-wrap items-center gap-2.5">
            <Segmented
              label="Vai trò"
              value={role}
              onChange={(v) => {
                setRole(v);
                setPage(1);
              }}
              options={[
                { value: 'all', label: 'Tất cả' },
                { value: 'STUDENT', label: 'Học sinh' },
                { value: 'TEACHER', label: 'Giáo viên' },
                { value: 'ADMIN', label: 'Quản trị' },
              ]}
            />
            <Select
              aria-label="Trạng thái"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              options={[
                { value: '', label: 'Mọi trạng thái' },
                { value: 'locked', label: 'Đã khóa' },
                { value: 'pending', label: 'Chưa đổi mật khẩu lần đầu' },
              ]}
            />
            <div className="relative min-w-[220px] flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-mut">
                <Icon name="search" size={16} />
              </span>
              <input
                className="input pl-9"
                placeholder="Tìm theo mã đăng nhập hoặc họ tên..."
                aria-label="Tìm tài khoản"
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
                stickyFirst
                caption="Danh sách tài khoản"
                rows={data?.items ?? []}
                rowKey={(u) => u.id}
                columns={[
                  {
                    key: 'u',
                    header: 'Tài khoản',
                    render: (u) => <span className="text-pri">{u.username}</span>,
                  },
                  { key: 'n', header: 'Họ tên', render: (u) => u.fullName },
                  { key: 'r', header: 'Vai trò', render: (u) => ROLE_LABELS[u.role] },
                  {
                    key: 's',
                    header: 'Trạng thái',
                    render: (u) => (
                      <span className="flex flex-wrap gap-1.5">
                        <Badge color={u.isActive ? 'green' : 'red'}>
                          {u.isActive ? 'Hoạt động' : 'Đã khóa'}
                        </Badge>
                        {u.mustChangePassword && <Badge color="amber">Chưa đổi MK</Badge>}
                      </span>
                    ),
                  },
                  {
                    key: 'l',
                    header: 'Đăng nhập gần nhất',
                    render: (u) => (
                      <span className="num text-xs">
                        {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}
                      </span>
                    ),
                  },
                  {
                    key: 'a',
                    header: '',
                    align: 'right',
                    render: (u) => (
                      <span className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          icon="key"
                          onClick={() => {
                            if (window.confirm(`Đặt lại mật khẩu cho ${u.username}?`))
                              doReset.mutate(u.id);
                          }}
                        >
                          Đặt lại MK
                        </Button>
                        <Button
                          size="sm"
                          variant={u.isActive ? 'danger' : 'default'}
                          icon="lock"
                          disabled={u.id === me?.id}
                          onClick={() => lock.mutate({ id: u.id, locked: u.isActive })}
                        >
                          {u.isActive ? 'Khóa' : 'Mở khóa'}
                        </Button>
                      </span>
                    ),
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
      )}
      {tab === 'matrix' && (
        <Card title="Phân quyền theo vai trò">
          <Table
            rows={MATRIX}
            rowKey={(r) => r[0]}
            columns={[
              { key: 'f', header: 'Chức năng', render: (r) => r[0] },
              ...(['Học sinh', 'Giáo viên', 'Quản trị'] as const).map((h, i) => ({
                key: h,
                header: h,
                align: 'center' as const,
                render: (r: (typeof MATRIX)[number]) =>
                  r[i + 1] ? (
                    <span className="inline-flex text-green" aria-label="Có quyền">
                      <Icon name="check" size={16} />
                    </span>
                  ) : (
                    <span className="text-dim" aria-label="Không có quyền">
                      —
                    </span>
                  ),
              })),
            ]}
          />
          <InfoBox className="mt-3" icon="shield">
            Quyền được kiểm tra ở máy chủ cho từng yêu cầu (không chỉ ẩn nút ở giao diện). Học sinh
            chỉ xem dữ liệu của mình; giáo viên chỉ thao tác lớp mình dạy.
          </InfoBox>
        </Card>
      )}
      <Modal
        open={!!reset}
        title="Đã đặt lại mật khẩu"
        onClose={() => setReset(null)}
        footer={
          <Button variant="primary" onClick={() => setReset(null)}>
            Đã ghi lại
          </Button>
        }
      >
        <KeyValue label="Tài khoản" value={reset?.username} />
        <KeyValue
          label="Mật khẩu tạm"
          value={<span className="num select-all">{reset?.temporaryPassword}</span>}
        />
        <InfoBox tone="amber" icon="lock">
          Mật khẩu tạm chỉ hiện MỘT lần. Người dùng bắt buộc đổi mật khẩu ở lần đăng nhập tới; các
          phiên đăng nhập cũ đã bị thu hồi.
        </InfoBox>
      </Modal>
    </>
  );
}

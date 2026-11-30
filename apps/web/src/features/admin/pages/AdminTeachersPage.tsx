import { useQuery, useQueryClient } from '@tanstack/react-query';
import { TEACHER_STATUS_LABELS, type AdminTeacherRow, type CreatedAccount } from '@school/shared';
import { useState } from 'react';
import {
  Avatar,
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
  StatCard,
  Table,
  toast,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { TeacherFormModal, type TeacherFormResult } from '../components/TeacherFormModal';
import { useClasses, useSubjects } from '../hooks';

/** Quản trị: Giáo viên & phân công */
export function AdminTeachersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const q = useQuery({
    queryKey: ['teachers', 'admin', search],
    queryFn: () =>
      api
        .get<AdminTeacherRow[]>('/teachers', { params: { q: search || undefined } })
        .then((r) => r.data),
  });
  const classes = useClasses();
  const subjects = useSubjects();
  const [editing, setEditing] = useState<AdminTeacherRow | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [account, setAccount] = useState<CreatedAccount | null>(null);
  const rows = q.data ?? [];

  const save = async (r: TeacherFormResult) => {
    setSaving(true);
    try {
      let id = editing?.id;
      if (editing) {
        await api.patch(`/teachers/${editing.id}`, r.info);
      } else {
        const res = await api.post<{ teacher: AdminTeacherRow; account: CreatedAccount }>(
          '/teachers',
          r.info,
        );
        id = res.data.teacher.id;
        setAccount(res.data.account);
      }
      if (r.assignment && id) await api.put(`/teachers/${id}/assignments`, r.assignment);
      void qc.invalidateQueries({ queryKey: ['teachers'] });
      void qc.invalidateQueries({ queryKey: ['classes'] });
      setOpen(false);
      if (editing) toast(`Đã lưu phân công ${r.info.fullName}`);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  const departments = new Set(rows.map((t) => t.department)).size;
  return (
    <>
      <PageHeader
        crumb={crumbOf('ADMIN', 'giao-vien')}
        title="Giáo viên & phân công"
        actions={
          <Button
            variant="primary"
            icon="plus"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            Thêm giáo viên
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1100px]:grid-cols-4">
        <StatCard icon="users" tone="pri" label="Giáo viên" value={rows.length} />
        <StatCard icon="layers" tone="purple" label="Tổ chuyên môn" value={departments} />
        <StatCard
          icon="clock"
          tone="green"
          label="Tổng tiết / tuần"
          value={rows.reduce((a, t) => a + t.weeklyLessons, 0).toLocaleString('vi-VN')}
        />
        <StatCard
          icon="alert"
          tone="amber"
          label="Vượt định mức"
          value={`${rows.filter((t) => t.weeklyLessons > t.weeklyQuota).length} GV`}
        />
      </div>
      <Card
        fill
        title="Danh sách giáo viên"
        actions={<span className="text-xs text-mut">Bấm để sửa phân công</span>}
      >
        <div className="relative mb-3 shrink-0">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-mut">
            <Icon name="search" size={16} />
          </span>
          <input
            className="input pl-9"
            placeholder="Tìm theo tên, mã, môn, tổ..."
            aria-label="Tìm giáo viên"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {q.isLoading ? (
          <LoadingState />
        ) : q.isError ? (
          <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
        ) : (
          <Table
            caption="Danh sách giáo viên"
            rows={rows}
            rowKey={(t) => t.id}
            onRowClick={(t) => {
              setEditing(t);
              setOpen(true);
            }}
            columns={[
              {
                key: 'c',
                header: 'Mã GV',
                render: (t) => <span className="text-pri">{t.code}</span>,
              },
              {
                key: 'n',
                header: 'Họ tên',
                render: (t) => (
                  <div className="flex min-w-[160px] items-center gap-2.5">
                    <Avatar name={t.fullName} color={t.avatarColor} size={28} />
                    {t.fullName}
                  </div>
                ),
              },
              { key: 'd', header: 'Tổ', render: (t) => t.department },
              { key: 'm', header: 'Môn', render: (t) => t.mainSubject?.name ?? '—' },
              {
                key: 'l',
                header: 'Lớp dạy',
                render: (t) => (
                  <span className="text-xs">{t.classes.map((c) => c.name).join(', ') || '—'}</span>
                ),
              },
              {
                key: 'p',
                header: 'Tiết/tuần',
                align: 'center',
                render: (t) => (
                  <b className={cn('num', t.weeklyLessons > t.weeklyQuota && 'text-amber')}>
                    {t.weeklyLessons}
                  </b>
                ),
              },
              { key: 'h', header: 'Chủ nhiệm', render: (t) => t.homeroomClass?.name ?? '—' },
              {
                key: 's',
                header: 'Trạng thái',
                render: (t) => (
                  <Badge color={t.status === 'ACTIVE' ? 'green' : 'amber'}>
                    {TEACHER_STATUS_LABELS[t.status]}
                  </Badge>
                ),
              },
            ]}
          />
        )}
      </Card>
      <TeacherFormModal
        open={open}
        teacher={editing}
        classes={classes.data ?? []}
        subjects={subjects.data ?? []}
        saving={saving}
        onClose={() => setOpen(false)}
        onSubmit={save}
      />
      <Modal
        open={!!account}
        title="Đã tạo tài khoản giáo viên"
        onClose={() => setAccount(null)}
        footer={
          <Button variant="primary" onClick={() => setAccount(null)}>
            Đã ghi lại
          </Button>
        }
      >
        <KeyValue label="Mã đăng nhập" value={account?.username} />
        <KeyValue
          label="Mật khẩu tạm"
          value={<span className="num select-all">{account?.temporaryPassword}</span>}
        />
        <InfoBox tone="amber" icon="lock">
          Mật khẩu tạm chỉ hiện MỘT lần; giáo viên bắt buộc đổi ở lần đăng nhập đầu.
        </InfoBox>
      </Modal>
    </>
  );
}

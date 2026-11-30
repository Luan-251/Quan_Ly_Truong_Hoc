import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  STUDENT_STATUS_LABELS,
  formatDateKey,
  type AdminStudentRow,
  type CreatedAccount,
  type StudentInput,
} from '@school/shared';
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
  Segmented,
  Select,
  StatCard,
  Table,
  toast,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { StudentFormModal } from '../components/StudentFormModal';
import { useClasses } from '../hooks';

type Grade = '10' | '11' | '12';

/** Quản trị: Hồ sơ học sinh — lọc lớp theo khối, tìm kiếm, thêm / sửa / xóa */
export function AdminStudentsPage() {
  const qc = useQueryClient();
  const [grade, setGrade] = useState<Grade>('11');
  const classes = useClasses(Number(grade));
  const [classId, setClassId] = useState<string>();
  const cls = classes.data?.find((c) => c.id === classId) ?? classes.data?.[0];
  const [search, setSearch] = useState('');
  const list = useQuery({
    queryKey: ['students', cls?.id, search],
    queryFn: () =>
      api
        .get<AdminStudentRow[]>('/students', {
          params: { classId: search.trim() ? undefined : cls?.id, q: search || undefined },
        })
        .then((r) => r.data),
    enabled: !!cls || !!search.trim(),
  });
  const [editing, setEditing] = useState<AdminStudentRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [account, setAccount] = useState<CreatedAccount | null>(null);

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['students'] });
    void qc.invalidateQueries({ queryKey: ['classes'] });
  };
  const save = useMutation({
    mutationFn: (v: StudentInput) =>
      editing
        ? api.patch(`/students/${editing.id}`, v).then((r) => r.data)
        : api
            .post<{ student: AdminStudentRow; account: CreatedAccount }>('/students', v)
            .then((r) => r.data),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/students/${id}`),
    onSuccess: invalidate,
  });

  const rows = list.data ?? [];
  const openForm = (s: AdminStudentRow | null) => {
    setEditing(s);
    setFormOpen(true);
  };

  return (
    <>
      <PageHeader
        crumb={crumbOf('ADMIN', 'hoc-sinh')}
        title="Hồ sơ học sinh"
        actions={
          <Button variant="primary" icon="plus" onClick={() => openForm(null)}>
            Thêm học sinh
          </Button>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1100px]:grid-cols-4">
        <StatCard
          icon="users"
          tone="pri"
          label={`Sĩ số lớp ${cls?.name ?? ''}`}
          value={cls?.studentCount ?? '—'}
        />
        <StatCard
          icon="user"
          tone="purple"
          label="Nữ / Nam"
          value={cls ? `${cls.femaleCount} / ${cls.studentCount - cls.femaleCount}` : '—'}
        />
        <StatCard
          icon="alert"
          tone="amber"
          label="Bảo lưu / chuyển đến / đi"
          value={rows.filter((s) => s.status !== 'STUDYING').length}
        />
        <StatCard
          icon="id"
          tone="green"
          label="GV chủ nhiệm"
          value={cls?.homeroomTeacher ?? '—'}
          valueClassName="text-base"
        />
      </div>
      <Card
        fill
        title="Danh sách học sinh"
        actions={<span className="text-xs text-mut">Bấm vào một dòng để sửa</span>}
      >
        <div className="mb-3 flex shrink-0 flex-wrap items-center gap-2.5">
          <Segmented
            label="Khối"
            value={grade}
            onChange={(g) => {
              setGrade(g);
              setClassId(undefined);
            }}
            options={(['10', '11', '12'] as Grade[]).map((g) => ({ value: g, label: `Khối ${g}` }))}
          />
          {classes.data && (
            <Select
              aria-label="Lớp"
              value={cls?.id}
              onChange={(e) => setClassId(e.target.value)}
              options={classes.data.map((c) => ({
                value: c.id,
                label: `Lớp ${c.name} (${c.studentCount})`,
              }))}
            />
          )}
          <div className="relative min-w-[220px] flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-mut">
              <Icon name="search" size={16} />
            </span>
            <input
              className="input pl-9"
              placeholder="Tìm toàn trường theo tên, mã, phụ huynh, SĐT..."
              aria-label="Tìm học sinh"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        {list.isLoading || classes.isLoading ? (
          <LoadingState />
        ) : list.isError ? (
          <ErrorState message={errorMessage(list.error)} onRetry={() => void list.refetch()} />
        ) : (
          <Table
            stickyFirst
            caption="Danh sách học sinh"
            rows={rows}
            rowKey={(s) => s.id}
            onRowClick={openForm}
            empty={search ? 'Không tìm thấy học sinh phù hợp.' : 'Lớp chưa có học sinh.'}
            columns={[
              {
                key: 'c',
                header: 'Mã HS',
                render: (s) => <span className="text-pri">{s.code}</span>,
              },
              {
                key: 'n',
                header: 'Họ tên',
                render: (s) => (
                  <div className="flex min-w-[170px] items-center gap-2.5">
                    <Avatar name={s.fullName} color={s.avatarColor} size={28} />
                    {s.fullName}
                  </div>
                ),
              },
              ...(search
                ? [{ key: 'l', header: 'Lớp', render: (s: AdminStudentRow) => s.className }]
                : []),
              {
                key: 'd',
                header: 'Ngày sinh',
                render: (s) => <span className="num">{formatDateKey(s.dateOfBirth)}</span>,
              },
              {
                key: 'g',
                header: 'Giới tính',
                render: (s) => (s.gender === 'FEMALE' ? 'Nữ' : 'Nam'),
              },
              { key: 'p', header: 'Phụ huynh', render: (s) => s.parentName ?? '—' },
              {
                key: 't',
                header: 'Điện thoại',
                render: (s) => <span className="num">{s.parentPhone ?? '—'}</span>,
              },
              {
                key: 's',
                header: 'Trạng thái',
                render: (s) => (
                  <Badge color={s.status === 'STUDYING' ? 'green' : 'amber'}>
                    {STUDENT_STATUS_LABELS[s.status]}
                  </Badge>
                ),
              },
              {
                key: 'e',
                header: '',
                render: () => (
                  <span className="text-mut">
                    <Icon name="edit" size={16} />
                  </span>
                ),
              },
            ]}
          />
        )}
      </Card>

      <StudentFormModal
        open={formOpen}
        student={editing}
        defaultClassId={cls?.id}
        classes={classes.data ?? []}
        saving={save.isPending}
        onClose={() => setFormOpen(false)}
        onDelete={() => setConfirmDelete(true)}
        onSubmit={async (v) => {
          try {
            const r = await save.mutateAsync(v);
            setFormOpen(false);
            if (!editing && r && 'account' in r) setAccount(r.account);
            else toast(`Đã lưu hồ sơ ${v.fullName}`);
          } catch (e) {
            toast(errorMessage(e), 'error');
          }
        }}
      />

      <Modal
        open={confirmDelete}
        title="Xóa hồ sơ học sinh?"
        onClose={() => setConfirmDelete(false)}
        footer={
          <>
            <Button onClick={() => setConfirmDelete(false)}>Hủy</Button>
            <Button
              variant="danger"
              icon="trash"
              loading={remove.isPending}
              onClick={async () => {
                if (!editing) return;
                try {
                  await remove.mutateAsync(editing.id);
                  toast(`Đã xóa hồ sơ ${editing.fullName}`, 'warning');
                  setConfirmDelete(false);
                  setFormOpen(false);
                } catch (e) {
                  setConfirmDelete(false);
                  toast(errorMessage(e), 'error');
                }
              }}
            >
              Xóa vĩnh viễn
            </Button>
          </>
        }
      >
        <div>
          Hồ sơ <b>{editing?.fullName}</b> ({editing?.code}) và tài khoản đăng nhập sẽ bị xóa vĩnh
          viễn. Chỉ xóa được khi học sinh chưa có điểm, chuyên cần hay học phí.
        </div>
        <InfoBox tone="amber">
          Nếu học sinh chuyển trường, hãy đổi trạng thái sang “Chuyển đi” để giữ lịch sử.
        </InfoBox>
      </Modal>

      <Modal
        open={!!account}
        title="Đã tạo tài khoản học sinh"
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
          Mật khẩu tạm chỉ hiện MỘT lần. Hãy giao cho học sinh / phụ huynh; học sinh bắt buộc đổi
          mật khẩu ở lần đăng nhập đầu.
        </InfoBox>
      </Modal>
    </>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  LESSON_TYPE_STYLES,
  type AdminTeacherRow,
  type ClassDetail,
  type SubjectRow,
} from '@school/shared';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  KeyValue,
  LoadingState,
  Modal,
  PageHeader,
  Segmented,
  Select,
  StatCard,
  Table,
  Tabs,
  toast,
  ScrollArea,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { fmtScore } from '@/lib/score';
import { useClasses, useSubjects } from '../hooks';

const COMBINATIONS = [
  'KHTN (Lý–Hóa–Sinh–Tin)',
  'KHXH (Sử–Địa–GDKT&PL–Tin)',
  'Kết hợp (Lý–Hóa–Địa–Tin)',
];
const comboColor = (c: string | null) =>
  c?.startsWith('KHTN') ? 'green' : c?.startsWith('KHXH') ? 'purple' : 'cyan';

/** Hộp chi tiết lớp: sửa phòng, tổ hợp, GVCN; xem phân công các môn */
function ClassModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['classes', 'detail', id],
    queryFn: () => api.get<ClassDetail>(`/classes/${id}`).then((r) => r.data),
    enabled: !!id,
  });
  const teachers = useQuery({
    queryKey: ['teachers', 'admin', ''],
    queryFn: () => api.get<AdminTeacherRow[]>('/teachers').then((r) => r.data),
    enabled: !!id,
  });
  const [room, setRoom] = useState('');
  const [combo, setCombo] = useState('');
  const [hr, setHr] = useState('');
  useEffect(() => {
    if (q.data) {
      setRoom(q.data.room ?? '');
      setCombo(q.data.combination ?? '');
      setHr(q.data.homeroomTeacherId ?? '');
    }
  }, [q.data]);
  const save = useMutation({
    mutationFn: () =>
      api.patch(`/classes/${id}`, { room, combination: combo, homeroomTeacherId: hr || null }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['classes'] });
      void qc.invalidateQueries({ queryKey: ['teachers'] });
      toast(`Đã lưu lớp ${q.data?.name}`);
      onClose();
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  if (!id) return null;
  const d = q.data;
  return (
    <Modal
      open
      wide
      title={d ? `Lớp ${d.name}` : 'Lớp'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Đóng</Button>
          <Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>
            Lưu thay đổi
          </Button>
        </>
      }
    >
      {!d ? (
        <LoadingState />
      ) : (
        <>
          <div className="grid gap-2 sm:grid-cols-3">
            <KeyValue label="Sĩ số" value={`${d.studentCount} (${d.femaleCount} nữ)`} />
            <KeyValue label="Khối" value={d.grade} />
            <KeyValue label="TB lớp (tạm tính)" value={fmtScore(d.average)} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Phòng học" value={room} onChange={(e) => setRoom(e.target.value)} />
            <Select
              label="Tổ hợp"
              value={combo}
              onChange={(e) => setCombo(e.target.value)}
              options={[
                { value: '', label: '—' },
                ...COMBINATIONS.map((c) => ({ value: c, label: c })),
              ]}
            />
            <Select
              label="GV chủ nhiệm"
              value={hr}
              onChange={(e) => setHr(e.target.value)}
              options={[
                { value: '', label: 'Chưa phân' },
                ...(teachers.data ?? [])
                  .filter((t) => t.status === 'ACTIVE' || t.id === hr)
                  .map((t) => ({
                    value: t.id,
                    label: `${t.title}${t.homeroomClass && t.homeroomClass.id !== d.id ? ` (đang CN ${t.homeroomClass.name})` : ''}`,
                  })),
              ]}
            />
          </div>
          <div className="text-[11px] font-semibold tracking-wide text-dim">
            PHÂN CÔNG GIẢNG DẠY
          </div>
          <Table
            rows={d.assignments}
            rowKey={(a) => a.subjectId}
            columns={[
              { key: 's', header: 'Môn', render: (a) => a.subjectName },
              {
                key: 't',
                header: 'Giáo viên',
                render: (a) => a.teacherName ?? <span className="text-amber">Chưa phân công</span>,
              },
            ]}
          />
          <div className="text-xs text-mut">
            Đổi giáo viên dạy từng môn ở trang Giáo viên &amp; phân công.
          </div>
        </>
      )}
    </Modal>
  );
}

/** Hộp sửa môn học */
function SubjectModal({ subject, onClose }: { subject: SubjectRow | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [v, setV] = useState<SubjectRow | null>(subject);
  useEffect(() => setV(subject), [subject]);
  const save = useMutation({
    mutationFn: (s: SubjectRow) =>
      api.patch(`/subjects/${s.id}`, {
        name: s.name,
        shortName: s.shortName,
        color: s.color,
        weeklyPeriods: s.weeklyPeriods,
        isScored: s.isScored,
        defaultLesson: s.defaultLesson,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['subjects'] });
      toast('Đã lưu môn học');
      onClose();
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  if (!v) return null;
  const set = (p: Partial<SubjectRow>) => setV({ ...v, ...p });
  return (
    <Modal
      open
      title={`Môn ${v.name}`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button variant="primary" loading={save.isPending} onClick={() => save.mutate(v)}>
            Lưu
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Mã môn" value={v.code} readOnly />
        <Input label="Tên môn" value={v.name} onChange={(e) => set({ name: e.target.value })} />
        <Input
          label="Tên ngắn"
          value={v.shortName}
          onChange={(e) => set({ shortName: e.target.value })}
        />
        <div className="field-label">
          <label htmlFor="sub-color">Màu hiển thị</label>
          <input
            id="sub-color"
            type="color"
            className="h-[37px] w-full cursor-pointer rounded-md border border-line2 bg-inp p-1"
            value={v.color}
            onChange={(e) => set({ color: e.target.value })}
          />
        </div>
        <Input
          label="Số tiết / tuần"
          type="number"
          inputMode="numeric"
          value={v.weeklyPeriods}
          onChange={(e) => set({ weeklyPeriods: Number(e.target.value) })}
        />
        <Select
          label="Loại tiết mặc định"
          value={v.defaultLesson}
          onChange={(e) => set({ defaultLesson: e.target.value as SubjectRow['defaultLesson'] })}
          options={Object.entries(LESSON_TYPE_STYLES).map(([value, s]) => ({
            value,
            label: s.label,
          }))}
        />
        <Select
          label="Cách đánh giá"
          value={v.isScored ? '1' : '0'}
          onChange={(e) => set({ isScored: e.target.value === '1' })}
          options={[
            { value: '1', label: 'Tính điểm số' },
            { value: '0', label: 'Nhận xét (Đạt / Chưa đạt)' },
          ]}
        />
      </div>
    </Modal>
  );
}

/** Quản trị: Lớp & môn học — chọn khối → thẻ từng lớp → chi tiết lớp (sửa được) */
export function AdminClassesPage() {
  const [tab, setTab] = useState<'lop' | 'mon'>('lop');
  const [grade, setGrade] = useState<'10' | '11' | '12'>('11');
  const classes = useClasses(Number(grade));
  const subjects = useSubjects();
  const [openId, setOpenId] = useState<string | null>(null);
  const [subject, setSubject] = useState<SubjectRow | null>(null);
  const list = classes.data ?? [];
  const total = list.reduce((a, c) => a + c.studentCount, 0);

  return (
    <>
      <PageHeader crumb={crumbOf('ADMIN', 'lop-mon')} title="Lớp & môn học" />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'lop', label: 'Lớp học' },
          { value: 'mon', label: 'Môn học' },
        ]}
      />
      {tab === 'lop' ? (
        <>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Segmented
              label="Khối"
              value={grade}
              onChange={setGrade}
              options={(['10', '11', '12'] as const).map((g) => ({ value: g, label: `Khối ${g}` }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5">
            <StatCard icon="layers" tone="pri" label={`Số lớp khối ${grade}`} value={list.length} />
            <StatCard icon="users" tone="green" label="Tổng học sinh" value={total} />
            <StatCard
              icon="chart"
              tone="purple"
              label="Sĩ số trung bình"
              value={list.length ? (total / list.length).toFixed(1).replace('.', ',') : '—'}
            />
          </div>
          {classes.isLoading ? (
            <LoadingState />
          ) : classes.isError ? (
            <Card>
              <ErrorState
                message={errorMessage(classes.error)}
                onRetry={() => void classes.refetch()}
              />
            </Card>
          ) : (
            <ScrollArea
              fill
              className="grid content-start gap-4"
              style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' }}
            >
              {list.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setOpenId(c.id)}
                  className="flex flex-col gap-3 rounded-xl border border-line bg-card p-[18px] text-left hover:border-pri hover:bg-card2"
                >
                  <div className="flex items-center">
                    <span className="flex-1 text-2xl font-bold leading-none">{c.name}</span>
                    {c.combination && (
                      <Badge color={comboColor(c.combination)}>{c.combination.split(' ')[0]}</Badge>
                    )}
                  </div>
                  <div className="grid grid-cols-[62px_1fr] gap-x-2.5 gap-y-1.5 text-[13px]">
                    <span className="text-mut">GVCN</span>
                    <b className="font-semibold">{c.homeroomTeacher ?? '—'}</b>
                    <span className="text-mut">Phòng</span>
                    <b className="font-semibold">{c.room ?? '—'}</b>
                    <span className="text-mut">Sĩ số</span>
                    <b className="font-semibold">
                      {c.studentCount} ({c.femaleCount} nữ)
                    </b>
                  </div>
                </button>
              ))}
            </ScrollArea>
          )}
        </>
      ) : (
        <Card fill title="Môn học" actions={<span className="text-xs text-mut">Bấm để sửa</span>}>
          {subjects.isLoading ? (
            <LoadingState />
          ) : (
            <Table
              rows={subjects.data ?? []}
              rowKey={(s) => s.id}
              onRowClick={setSubject}
              columns={[
                {
                  key: 'c',
                  header: 'Mã',
                  render: (s) => <span className="text-pri">{s.code}</span>,
                },
                {
                  key: 'n',
                  header: 'Tên môn',
                  render: (s) => (
                    <span className="inline-flex items-center gap-2">
                      <i className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
                      {s.name}
                    </span>
                  ),
                },
                { key: 'sn', header: 'Tên ngắn', render: (s) => s.shortName },
                { key: 'w', header: 'Tiết/tuần', align: 'center', render: (s) => s.weeklyPeriods },
                {
                  key: 'l',
                  header: 'Loại tiết',
                  render: (s) => LESSON_TYPE_STYLES[s.defaultLesson].label,
                },
                {
                  key: 's',
                  header: 'Đánh giá',
                  render: (s) => (
                    <Badge color={s.isScored ? 'pri' : 'mut'}>
                      {s.isScored ? 'Điểm số' : 'Nhận xét'}
                    </Badge>
                  ),
                },
              ]}
            />
          )}
        </Card>
      )}
      <ClassModal id={openId} onClose={() => setOpenId(null)} />
      <SubjectModal subject={subject} onClose={() => setSubject(null)} />
    </>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  DAY_OF_WEEK_LABELS,
  formatDateKey,
  isoDayOfWeek,
  type AdminExamRow,
  type AdminTeacherRow,
  type ExamInput,
} from '@school/shared';
import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  DatePicker,
  ErrorState,
  Input,
  LoadingState,
  Modal,
  PageHeader,
  Segmented,
  Select,
  Sub,
  Table,
  toast,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { api, errorMessage } from '@/lib/api-client';
import { useClasses, useSubjects } from '../hooks';

const KIND_LABEL = { QUIZ: 'Kiểm tra', MIDTERM: 'Giữa kỳ', FINAL: 'Cuối kỳ' } as const;
type GradeFilter = 'all' | '10' | '11' | '12';

const empty = (): ExamInput & { target: 'grade' | 'class' } => ({
  target: 'grade',
  subjectId: '',
  grade: 11,
  classId: null,
  kind: 'FINAL',
  title: 'Cuối kỳ I',
  date: '',
  startTime: '07:30',
  durationMinutes: 90,
  room: '',
});

function ExamModal({ exam, onClose }: { exam: AdminExamRow | 'new' | null; onClose: () => void }) {
  const qc = useQueryClient();
  const subjects = useSubjects();
  const classes = useClasses();
  const teachers = useQuery({
    queryKey: ['teachers', 'admin', ''],
    queryFn: () => api.get<AdminTeacherRow[]>('/teachers').then((r) => r.data),
    enabled: !!exam,
  });
  const [v, setV] = useState(empty());
  const [proctors, setProctors] = useState<string[]>([]);
  useEffect(() => {
    if (exam && exam !== 'new') {
      setV({
        target: exam.classId ? 'class' : 'grade',
        subjectId: exam.subjectId,
        grade: exam.grade ?? 11,
        classId: exam.classId,
        kind: exam.kind,
        title: exam.title,
        date: exam.date,
        startTime: exam.startTime,
        durationMinutes: exam.durationMinutes,
        room: exam.room ?? '',
      });
      setProctors(exam.proctors.map((p) => p.teacherId));
    } else if (exam === 'new') {
      setV({ ...empty(), subjectId: subjects.data?.find((s) => s.isScored)?.id ?? '' });
      setProctors([]);
    }
  }, [exam, subjects.data]);
  const save = useMutation({
    mutationFn: async () => {
      const { target, ...rest } = v;
      const body = {
        ...rest,
        grade: target === 'grade' ? rest.grade : null,
        classId: target === 'class' ? rest.classId || classes.data?.[0]?.id : null,
      };
      const res =
        exam && exam !== 'new'
          ? await api.patch<AdminExamRow>(`/exams/${exam.id}`, body)
          : await api.post<AdminExamRow>('/exams', body);
      await api.put(`/exams/${res.data.id}/proctors`, { teacherIds: proctors });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['exams'] });
      void qc.invalidateQueries({ queryKey: ['timetable'] });
      toast('Đã lưu lịch thi');
      onClose();
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  if (!exam) return null;
  const set = (p: Partial<typeof v>) => setV((x) => ({ ...x, ...p }));
  return (
    <Modal
      open
      wide
      title={exam === 'new' ? 'Thêm buổi thi' : `Sửa buổi thi · ${exam.subjectName}`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button variant="primary" loading={save.isPending} onClick={() => save.mutate()}>
            Lưu
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Môn"
          value={v.subjectId}
          onChange={(e) => set({ subjectId: e.target.value })}
          options={(subjects.data ?? [])
            .filter((s) => s.isScored)
            .map((s) => ({ value: s.id, label: s.name }))}
        />
        <Select
          label="Hình thức"
          value={v.kind}
          onChange={(e) => set({ kind: e.target.value as ExamInput['kind'] })}
          options={Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))}
        />
        <Input
          className="sm:col-span-2"
          label="Tên kỳ thi"
          value={v.title}
          onChange={(e) => set({ title: e.target.value })}
        />
        <Select
          label="Đối tượng"
          value={v.target}
          onChange={(e) => set({ target: e.target.value as 'grade' | 'class' })}
          options={[
            { value: 'grade', label: 'Thi tập trung theo khối' },
            { value: 'class', label: 'Kiểm tra tại một lớp' },
          ]}
        />
        {v.target === 'grade' ? (
          <Select
            label="Khối"
            value={String(v.grade)}
            onChange={(e) => set({ grade: Number(e.target.value) })}
            options={[10, 11, 12].map((g) => ({ value: String(g), label: `Khối ${g}` }))}
          />
        ) : (
          <Select
            label="Lớp"
            value={v.classId ?? classes.data?.[0]?.id}
            onChange={(e) => set({ classId: e.target.value })}
            options={(classes.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
          />
        )}
        <DatePicker label="Ngày thi" value={v.date} onChange={(d) => set({ date: d })} />
        <Input
          label="Giờ bắt đầu (HH:MM)"
          value={v.startTime}
          onChange={(e) => set({ startTime: e.target.value })}
        />
        <Input
          label="Thời gian (phút)"
          type="number"
          value={v.durationMinutes}
          onChange={(e) => set({ durationMinutes: Number(e.target.value) })}
        />
        <Input label="Phòng" value={v.room ?? ''} onChange={(e) => set({ room: e.target.value })} />
      </div>
      <div className="text-[11px] font-semibold tracking-wide text-dim">GIÁM THỊ COI THI</div>
      <div className="flex max-h-[160px] flex-wrap gap-1.5 overflow-auto">
        {(teachers.data ?? [])
          .filter((t) => t.status === 'ACTIVE')
          .map((t) => (
            <label
              key={t.id}
              className="flex cursor-pointer items-center gap-1.5 rounded-md bg-card2 px-2.5 py-1.5 text-xs"
            >
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--pri)]"
                checked={proctors.includes(t.id)}
                onChange={(e) =>
                  setProctors((p) =>
                    e.target.checked ? [...p, t.id] : p.filter((x) => x !== t.id),
                  )
                }
              />
              {t.fullName}
            </label>
          ))}
      </div>
    </Modal>
  );
}

/** Quản trị: Lịch thi — thêm / sửa / xóa buổi thi, phân công giám thị */
export function AdminExamsPage() {
  const qc = useQueryClient();
  const [grade, setGrade] = useState<GradeFilter>('all');
  const q = useQuery({
    queryKey: ['exams', 'admin', grade],
    queryFn: () =>
      api
        .get<AdminExamRow[]>('/exams', { params: { grade: grade === 'all' ? undefined : grade } })
        .then((r) => r.data),
  });
  const [editing, setEditing] = useState<AdminExamRow | 'new' | null>(null);
  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/exams/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['exams'] });
      toast('Đã xóa buổi thi', 'warning');
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  return (
    <>
      <PageHeader
        crumb={crumbOf('ADMIN', 'lich-thi')}
        title="Lịch thi"
        actions={
          <>
            <Segmented
              label="Khối"
              value={grade}
              onChange={setGrade}
              options={[
                { value: 'all', label: 'Tất cả' },
                { value: '10', label: 'Khối 10' },
                { value: '11', label: 'Khối 11' },
                { value: '12', label: 'Khối 12' },
              ]}
            />
            <Button variant="primary" icon="plus" onClick={() => setEditing('new')}>
              Thêm môn thi
            </Button>
          </>
        }
      />
      <Card
        fill
        title="Lịch thi năm học"
        actions={<span className="text-xs text-mut">Bấm một dòng để sửa</span>}
      >
        {q.isLoading ? (
          <LoadingState />
        ) : q.isError ? (
          <ErrorState message={errorMessage(q.error)} onRetry={() => void q.refetch()} />
        ) : (
          <Table
            caption="Lịch thi"
            rows={q.data ?? []}
            rowKey={(e) => e.id}
            onRowClick={setEditing}
            empty="Chưa có lịch thi."
            columns={[
              {
                key: 'd',
                header: 'Ngày',
                render: (e) => (
                  <span className="num">
                    {formatDateKey(e.date)}
                    <Sub>{DAY_OF_WEEK_LABELS[isoDayOfWeek(e.date)]}</Sub>
                  </span>
                ),
              },
              {
                key: 't',
                header: 'Giờ',
                render: (e) => <span className="num">{e.startTime}</span>,
              },
              {
                key: 's',
                header: 'Môn / kỳ thi',
                render: (e) => (
                  <>
                    {e.subjectName}
                    <Sub>{e.title}</Sub>
                  </>
                ),
              },
              {
                key: 'k',
                header: 'Hình thức',
                render: (e) => (
                  <Badge
                    color={e.kind === 'FINAL' ? 'red' : e.kind === 'MIDTERM' ? 'amber' : 'pri'}
                  >
                    {KIND_LABEL[e.kind]}
                  </Badge>
                ),
              },
              {
                key: 'o',
                header: 'Đối tượng',
                render: (e) => (e.className ? `Lớp ${e.className}` : `Khối ${e.grade}`),
              },
              { key: 'm', header: 'Thời gian', render: (e) => `${e.durationMinutes} phút` },
              { key: 'r', header: 'Phòng', render: (e) => e.room ?? '—' },
              {
                key: 'p',
                header: 'Giám thị',
                render: (e) => (
                  <span className="text-xs">{e.proctors.map((p) => p.name).join(', ') || '—'}</span>
                ),
              },
              {
                key: 'x',
                header: '',
                align: 'right',
                render: (e) => (
                  <Button
                    size="sm"
                    variant="danger"
                    icon="trash"
                    aria-label={`Xóa ${e.subjectName} ${formatDateKey(e.date)}`}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (
                        window.confirm(
                          `Xóa buổi thi ${e.subjectName} ngày ${formatDateKey(e.date)}?`,
                        )
                      )
                        del.mutate(e.id);
                    }}
                  />
                ),
              },
            ]}
          />
        )}
      </Card>
      <ExamModal exam={editing} onClose={() => setEditing(null)} />
    </>
  );
}

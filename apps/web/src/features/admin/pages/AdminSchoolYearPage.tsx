import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addMinutes,
  formatDateKey,
  type CourseItem,
  type HolidayInfo,
  type HolidayInput,
  type SemesterInfo,
} from '@school/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import { useSchoolYear } from '@/features/timetable/hooks';
import { api, errorMessage } from '@/lib/api-client';

type Tab = 'hk' | 'nghi' | 'dieuchinh' | 'khoa';

/** Gọi API rồi tải lại dữ liệu năm học, báo kết quả */
function useAdminMutation<T>(fn: (v: T) => Promise<unknown>, ok: string, keys: string[][]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      keys.forEach((k) => void qc.invalidateQueries({ queryKey: k }));
      toast(ok);
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
}

function SemesterCard({ sem }: { sem: SemesterInfo }) {
  const [start, setStart] = useState(sem.startDate);
  const [end, setEnd] = useState(sem.endDate);
  const save = useAdminMutation(
    () => api.patch(`/semesters/${sem.id}`, { startDate: start, endDate: end }),
    `Đã lưu ${sem.name}`,
    [['school-year'], ['timetable']],
  );
  return (
    <Card title={sem.name}>
      <div className="grid gap-3 sm:grid-cols-2">
        <DatePicker label="Bắt đầu" value={start} onChange={(v) => v && setStart(v)} />
        <DatePicker label="Kết thúc" value={end} onChange={(v) => v && setEnd(v)} />
      </div>
      <div className="mt-3 flex justify-end">
        <Button variant="primary" loading={save.isPending} onClick={() => save.mutate(undefined)}>
          Lưu học kỳ
        </Button>
      </div>
    </Card>
  );
}

function PeriodsCard({
  periods,
}: {
  periods: { number: number; startTime: string; endTime: string }[];
}) {
  const [starts, setStarts] = useState(periods.map((p) => p.startTime));
  const [minutes, setMinutes] = useState(45);
  useEffect(() => setStarts(periods.map((p) => p.startTime)), [periods]);
  const bad = (t: string) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
  const save = useAdminMutation(
    () => api.put('/periods', { starts, minutes }),
    'Đã lưu giờ các tiết',
    [['school-year'], ['timetable']],
  );
  return (
    <Card
      title="Giờ các tiết"
      actions={
        <Button
          variant="primary"
          loading={save.isPending}
          disabled={starts.some(bad)}
          onClick={() => save.mutate(undefined)}
        >
          Lưu giờ tiết
        </Button>
      }
    >
      <div className="mb-3 max-w-[200px]">
        <Input
          label="Thời lượng mỗi tiết (phút)"
          type="number"
          value={minutes}
          onChange={(e) => setMinutes(Number(e.target.value) || 45)}
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-3 min-[1100px]:grid-cols-5">
        {starts.map((t, i) => (
          <Input
            key={i}
            label={`Tiết ${i + 1} (${i < 5 ? 'sáng' : 'chiều'})`}
            value={t}
            inputMode="numeric"
            error={bad(t) ? 'HH:MM' : undefined}
            hint={bad(t) ? undefined : `đến ${addMinutes(t, minutes)}`}
            onChange={(e) => setStarts((s) => s.map((x, k) => (k === i ? e.target.value : x)))}
          />
        ))}
      </div>
    </Card>
  );
}

const SCOPES = ['Toàn trường', 'Khối 10', 'Khối 11', 'Khối 12'];

function HolidayModal({
  item,
  onClose,
}: {
  item: HolidayInfo | 'new' | null;
  onClose: () => void;
}) {
  const [v, setV] = useState<HolidayInput>({
    name: '',
    startDate: '',
    endDate: '',
    type: 'HOLIDAY',
    scope: 'Toàn trường',
  });
  useEffect(() => {
    if (item && item !== 'new')
      setV({
        name: item.name,
        startDate: item.startDate,
        endDate: item.endDate,
        type: item.type,
        scope: item.scope,
      });
    else if (item === 'new')
      setV({ name: '', startDate: '', endDate: '', type: 'HOLIDAY', scope: 'Toàn trường' });
  }, [item]);
  const save = useAdminMutation(
    (x: HolidayInput) =>
      item && item !== 'new' ? api.patch(`/holidays/${item.id}`, x) : api.post('/holidays', x),
    'Đã lưu ngày nghỉ / sự kiện',
    [['school-year'], ['timetable']],
  );
  if (!item) return null;
  return (
    <Modal
      open
      title={item === 'new' ? 'Thêm ngày nghỉ / sự kiện' : 'Sửa ngày nghỉ / sự kiện'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button
            variant="primary"
            loading={save.isPending}
            onClick={() =>
              save.mutate({ ...v, endDate: v.endDate || v.startDate }, { onSuccess: onClose })
            }
          >
            Lưu
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          className="sm:col-span-2"
          label="Tên"
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
        />
        <DatePicker
          label="Từ ngày"
          value={v.startDate}
          onChange={(d) => setV({ ...v, startDate: d })}
        />
        <DatePicker
          label="Đến ngày"
          value={v.endDate}
          onChange={(d) => setV({ ...v, endDate: d })}
        />
        <Select
          label="Loại"
          value={v.type}
          onChange={(e) => setV({ ...v, type: e.target.value as HolidayInput['type'] })}
          options={[
            { value: 'HOLIDAY', label: 'Ngày nghỉ (không học)' },
            { value: 'EVENT', label: 'Sự kiện (vẫn học)' },
          ]}
        />
        <Select
          label="Phạm vi"
          value={v.scope}
          onChange={(e) => setV({ ...v, scope: e.target.value })}
          options={SCOPES.map((s) => ({ value: s, label: s }))}
        />
      </div>
    </Modal>
  );
}

function CourseModal({ item, onClose }: { item: CourseItem | 'new' | null; onClose: () => void }) {
  const [v, setV] = useState({ name: '', description: '', startDate: '', endDate: '' });
  useEffect(() => {
    if (item && item !== 'new')
      setV({
        name: item.name,
        description: item.description ?? '',
        startDate: item.startDate,
        endDate: item.endDate,
      });
    else if (item === 'new') setV({ name: '', description: '', startDate: '', endDate: '' });
  }, [item]);
  const save = useAdminMutation(
    (x: typeof v) =>
      item && item !== 'new' ? api.patch(`/courses/${item.id}`, x) : api.post('/courses', x),
    'Đã lưu khóa học',
    [['courses']],
  );
  if (!item) return null;
  return (
    <Modal
      open
      title={item === 'new' ? 'Thêm khóa học' : 'Sửa khóa học'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button
            variant="primary"
            loading={save.isPending}
            onClick={() => save.mutate(v, { onSuccess: onClose })}
          >
            Lưu
          </Button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Tên khóa"
          placeholder="Khóa 2027–2030"
          value={v.name}
          onChange={(e) => setV({ ...v, name: e.target.value })}
        />
        <Input
          label="Mô tả"
          value={v.description}
          onChange={(e) => setV({ ...v, description: e.target.value })}
        />
        <DatePicker
          label="Bắt đầu"
          value={v.startDate}
          onChange={(d) => setV({ ...v, startDate: d })}
        />
        <DatePicker
          label="Kết thúc"
          value={v.endDate}
          onChange={(d) => setV({ ...v, endDate: d })}
        />
      </div>
    </Modal>
  );
}

/**
 * Quản trị: Năm học & khóa học — học kỳ, giờ tiết, ngày nghỉ & sự kiện, khóa học,
 * và tab "Điều chỉnh lịch theo ngày" (truyền vào từ ngoài).
 */
export function AdminSchoolYearPage({ adjustments }: { adjustments?: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab | null) ?? 'hk';
  const year = useSchoolYear();
  const courses = useQuery({
    queryKey: ['courses'],
    queryFn: () => api.get<CourseItem[]>('/courses').then((r) => r.data),
    enabled: tab === 'khoa',
  });
  const [holiday, setHoliday] = useState<HolidayInfo | 'new' | null>(null);
  const [course, setCourse] = useState<CourseItem | 'new' | null>(null);
  const del = useAdminMutation((path: string) => api.delete(path), 'Đã xóa', [
    ['school-year'],
    ['courses'],
    ['timetable'],
  ]);
  const y = year.data;

  return (
    <>
      <PageHeader
        crumb={crumbOf('ADMIN', 'nam-hoc')}
        title="Năm học & khóa học"
        actions={y && <Badge color="pri">Năm học {y.name.replace('–', ' – ')}</Badge>}
      />
      <Tabs
        value={tab}
        onChange={(t) => setParams({ tab: t }, { replace: true })}
        items={[
          { value: 'hk', label: 'Học kỳ & giờ tiết' },
          { value: 'nghi', label: 'Ngày nghỉ & sự kiện' },
          { value: 'dieuchinh', label: 'Điều chỉnh lịch theo ngày' },
          { value: 'khoa', label: 'Khóa học' },
        ]}
      />
      {!y ? (
        <LoadingState />
      ) : tab === 'hk' ? (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {y.semesters.map((s) => (
              <SemesterCard key={s.id} sem={s} />
            ))}
          </div>
          <PeriodsCard periods={y.periods} />
        </>
      ) : tab === 'nghi' ? (
        <Card
          title="Ngày nghỉ & sự kiện"
          actions={
            <Button variant="primary" icon="plus" onClick={() => setHoliday('new')}>
              Thêm
            </Button>
          }
        >
          <Table
            rows={y.holidays}
            rowKey={(h) => h.id}
            onRowClick={setHoliday}
            empty="Chưa có ngày nghỉ / sự kiện."
            columns={[
              { key: 'n', header: 'Tên', render: (h) => h.name },
              {
                key: 'd',
                header: 'Thời gian',
                render: (h) => (
                  <span className="num">
                    {formatDateKey(h.startDate)}
                    {h.endDate !== h.startDate ? ` – ${formatDateKey(h.endDate)}` : ''}
                  </span>
                ),
              },
              {
                key: 't',
                header: 'Loại',
                render: (h) => (
                  <Badge color={h.type === 'HOLIDAY' ? 'red' : 'purple'}>
                    {h.type === 'HOLIDAY' ? 'Nghỉ' : 'Sự kiện'}
                  </Badge>
                ),
              },
              { key: 's', header: 'Phạm vi', render: (h) => h.scope },
              {
                key: 'x',
                header: '',
                align: 'right',
                render: (h) => (
                  <Button
                    size="sm"
                    variant="danger"
                    icon="trash"
                    aria-label={`Xóa ${h.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (window.confirm(`Xóa "${h.name}"?`)) del.mutate(`/holidays/${h.id}`);
                    }}
                  />
                ),
              },
            ]}
          />
        </Card>
      ) : tab === 'dieuchinh' ? (
        adjustments
      ) : (
        <Card
          title="Khóa học"
          actions={
            <Button variant="primary" icon="plus" onClick={() => setCourse('new')}>
              Thêm khóa
            </Button>
          }
        >
          {courses.isLoading ? (
            <LoadingState />
          ) : (
            <Table
              rows={courses.data ?? []}
              rowKey={(c) => c.id}
              onRowClick={setCourse}
              columns={[
                { key: 'n', header: 'Khóa', render: (c) => c.name },
                { key: 'm', header: 'Mô tả', render: (c) => c.description ?? '—' },
                {
                  key: 'd',
                  header: 'Thời gian',
                  render: (c) => (
                    <span className="num">
                      {formatDateKey(c.startDate)} – {formatDateKey(c.endDate)}
                    </span>
                  ),
                },
                { key: 's', header: 'Học sinh', align: 'center', render: (c) => c.studentCount },
                {
                  key: 'x',
                  header: '',
                  align: 'right',
                  render: (c) => (
                    <Button
                      size="sm"
                      variant="danger"
                      icon="trash"
                      aria-label={`Xóa ${c.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(`Xóa "${c.name}"?`)) del.mutate(`/courses/${c.id}`);
                      }}
                    />
                  ),
                },
              ]}
            />
          )}
        </Card>
      )}
      <HolidayModal item={holiday} onClose={() => setHoliday(null)} />
      <CourseModal item={course} onClose={() => setCourse(null)} />
    </>
  );
}

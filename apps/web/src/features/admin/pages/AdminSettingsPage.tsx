import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDateKey } from '@school/shared';
import { Link } from 'react-router-dom';
import {
  Button,
  Card,
  InfoBox,
  KeyValue,
  LoadingState,
  PageHeader,
  Table,
  ThemeSwitch,
  toast,
} from '@/components/ui';
import { crumbOf, menuPath } from '@/app/menu';
import { useSchoolYear } from '@/features/timetable/hooks';
import { api, errorMessage } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';

interface LockedSheet {
  classId: string;
  subjectId: string;
  semesterId: string;
  className: string;
  subjectName: string;
  semesterName: string;
  teacherName: string;
  lockedAt: string | null;
}

/** Quản trị: Cấu hình — thông tin hệ thống, mở khóa bảng điểm, liên kết các trang thiết lập */
export function AdminSettingsPage() {
  const qc = useQueryClient();
  const year = useSchoolYear();
  const locked = useQuery({
    queryKey: ['grade-sheets', 'locked'],
    queryFn: () => api.get<LockedSheet[]>('/grade-sheets/locked').then((r) => r.data),
  });
  const unlock = useMutation({
    mutationFn: (s: LockedSheet) =>
      api.post('/grade-sheets/unlock', {
        classId: s.classId,
        subjectId: s.subjectId,
        semesterId: s.semesterId,
      }),
    onSuccess: (_d, s) => {
      void qc.invalidateQueries({ queryKey: ['grade-sheets'] });
      toast(`Đã mở khóa bảng điểm ${s.subjectName} ${s.className}`);
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
  const y = year.data;
  return (
    <>
      <PageHeader crumb={crumbOf('ADMIN', 'cau-hinh')} title="Cấu hình" />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card title="Thông tin hệ thống">
          {!y ? (
            <LoadingState />
          ) : (
            <div className="flex flex-col gap-2">
              <KeyValue label="Trường" value="THPT Sao Mai" />
              <KeyValue label="Năm học hiện tại" value={y.name.replace('–', ' – ')} />
              <KeyValue
                label="Thời gian"
                value={`${formatDateKey(y.startDate)} – ${formatDateKey(y.endDate)}`}
              />
              <KeyValue
                label="Số tiết / ngày"
                value={`${y.periods.length} (sáng 1–5, chiều 6–9)`}
              />
              <KeyValue label="Múi giờ" value="Asia/Ho_Chi_Minh · ngày dd/mm/yyyy" />
              <KeyValue label="Thang điểm" value="0–10, tối đa 2 chữ số thập phân (Thông tư 22)" />
            </div>
          )}
        </Card>
        <Card title="Giao diện & thiết lập">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="flex-1">Chế độ nền (lưu trên thiết bị này)</span>
              <ThemeSwitch />
            </div>
            <div className="text-xs text-mut">Các thiết lập nghiệp vụ nằm ở:</div>
            <div className="flex flex-wrap gap-2">
              <Link className="text-xs text-pri" to={`${menuPath('ADMIN', 'nam-hoc')}`}>
                Học kỳ & giờ tiết
              </Link>
              ·
              <Link className="text-xs text-pri" to={`${menuPath('ADMIN', 'nam-hoc')}?tab=nghi`}>
                Ngày nghỉ & sự kiện
              </Link>
              ·
              <Link
                className="text-xs text-pri"
                to={`${menuPath('ADMIN', 'nam-hoc')}?tab=dieuchinh`}
              >
                Điều chỉnh lịch
              </Link>
              ·
              <Link className="text-xs text-pri" to={menuPath('ADMIN', 'tai-khoan')}>
                Tài khoản
              </Link>
            </div>
          </div>
        </Card>
      </div>
      <Card title="Bảng điểm đã nộp & khóa">
        {locked.isLoading ? (
          <LoadingState />
        ) : (
          <Table
            rows={locked.data ?? []}
            rowKey={(s) => `${s.classId}${s.subjectId}${s.semesterId}`}
            empty="Chưa có bảng điểm nào được nộp."
            columns={[
              { key: 'c', header: 'Lớp', render: (s) => s.className },
              { key: 's', header: 'Môn', render: (s) => s.subjectName },
              { key: 'h', header: 'Học kỳ', render: (s) => s.semesterName },
              { key: 't', header: 'Giáo viên', render: (s) => s.teacherName },
              {
                key: 'l',
                header: 'Khóa lúc',
                render: (s) => (
                  <span className="num text-xs">
                    {s.lockedAt ? formatDateTime(s.lockedAt) : '—'}
                  </span>
                ),
              },
              {
                key: 'x',
                header: '',
                align: 'right',
                render: (s) => (
                  <Button
                    size="sm"
                    icon="lock"
                    onClick={() => {
                      if (
                        window.confirm(
                          `Mở khóa bảng điểm ${s.subjectName} ${s.className}? Giáo viên sẽ sửa lại được.`,
                        )
                      )
                        unlock.mutate(s);
                    }}
                  >
                    Mở khóa
                  </Button>
                ),
              },
            ]}
          />
        )}
        <InfoBox className="mt-3" tone="amber" icon="lock">
          Mở khóa khi giáo viên đề nghị sửa điểm đã nộp. Thao tác được ghi vào nhật ký hoạt động.
        </InfoBox>
      </Card>
    </>
  );
}

import { GRADE_SHEET_STATUS_LABELS, todayKey, type GradeSheetKey } from '@school/shared';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  InfoBox,
  KeyValue,
  LoadingState,
  Modal,
  PageHeader,
  Select,
  StatCard,
  toast,
} from '@/components/ui';
import { crumbOf } from '@/app/menu';
import { useSchoolYear } from '@/features/timetable/hooks';
import { errorMessage } from '@/lib/api-client';
import { formatDateTime } from '@/lib/format';
import { fmtScore } from '@/lib/score';
import { GradeGrid } from '../components/GradeGrid';
import {
  countInvalid,
  rowAverage,
  setCell,
  toEditRows,
  toPayloadRows,
  type EditRow,
} from '../grid-utils';
import { useGradeSheet, useSaveGradeSheet, useSubmitGradeSheet, useTeachingSheets } from '../hooks';

interface GradeEntryPageProps {
  /** Chỗ gắn thêm nút Nhập / Xuất Excel (GĐ3.8) */
  excelActions?: (ctx: {
    sheetKey: GradeSheetKey;
    locked: boolean;
    className: string;
  }) => ReactNode;
}

/** Giáo viên: Nhập điểm theo lớp và học kỳ — kiểm tra từng ô, lưu nháp, nộp & khóa. */
export function GradeEntryPage({ excelActions }: GradeEntryPageProps) {
  const [params, setParams] = useSearchParams();
  const year = useSchoolYear();
  const today = todayKey();
  const semesters = year.data?.semesters ?? [];
  const currentSem =
    semesters.find((s) => s.startDate <= today && today <= s.endDate) ?? semesters[0];
  const semesterId = params.get('hk') ?? currentSem?.id;
  const sheets = useTeachingSheets(semesterId);
  const list = sheets.data ?? [];
  const pick = params.get('lop');
  const chosen = list.find((s) => `${s.classId}|${s.subject.id}` === pick) ?? list[0];
  const sheetKey: GradeSheetKey | null =
    chosen && semesterId
      ? { classId: chosen.classId, subjectId: chosen.subject.id, semesterId }
      : null;
  const sheet = useGradeSheet(sheetKey);
  const save = useSaveGradeSheet();
  const submit = useSubmitGradeSheet();
  const [rows, setRows] = useState<EditRow[]>([]);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);

  // Nạp dữ liệu bảng điểm vào ô sửa khi đổi lớp / học kỳ / sau khi lưu
  useEffect(() => {
    if (sheet.data) {
      setRows(toEditRows(sheet.data.rows, sheet.data.regularColumns));
      setDirty(false);
    }
  }, [sheet.data]);

  // Cảnh báo khi đóng tab mà chưa lưu
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const locked = !!sheet.data && sheet.data.status !== 'DRAFT' && sheet.data.status !== 'NONE';
  const invalid = countInvalid(rows);
  const stats = useMemo(() => {
    const avgs = rows.map((r) => rowAverage(r)?.value).filter((x): x is number => x !== undefined);
    return {
      full: rows.filter((r) => r.regular.every((t) => t.trim() !== '')).length,
      avg: avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null,
      missingMidterm: rows.filter((r) => r.midterm.trim() === '').length,
    };
  }, [rows]);

  const setParam = (k: string, v: string) => {
    if (dirty && !window.confirm('Bảng điểm chưa lưu. Bỏ các thay đổi?')) return;
    const p = new URLSearchParams(params);
    p.set(k, v);
    setParams(p, { replace: true });
  };

  const doSave = async (silent = false) => {
    if (!sheetKey || !sheet.data) return false;
    if (invalid) {
      toast('Còn ô điểm không hợp lệ, vui lòng sửa trước khi lưu', 'error');
      return false;
    }
    try {
      await save.mutateAsync({
        ...sheetKey,
        regularColumns: sheet.data.regularColumns,
        rows: toPayloadRows(rows),
      });
      if (!silent) toast(`Đã lưu nháp lúc ${formatDateTime(new Date()).slice(11)}`);
      return true;
    } catch (e) {
      toast(errorMessage(e), 'error');
      return false;
    }
  };

  const doSubmit = async () => {
    if (!sheetKey) return;
    if (dirty && !(await doSave(true))) return;
    try {
      await submit.mutateAsync(sheetKey);
      setConfirm(false);
      toast(`Đã nộp và khóa bảng điểm ${chosen?.className}`);
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const header = (
    <PageHeader
      crumb={crumbOf('TEACHER', 'nhap-diem')}
      title={chosen ? `Nhập điểm môn ${chosen.subject.name}` : 'Nhập điểm'}
      actions={
        <>
          {list.length > 0 && (
            <Select
              aria-label="Lớp"
              value={chosen ? `${chosen.classId}|${chosen.subject.id}` : ''}
              onChange={(e) => setParam('lop', e.target.value)}
              options={list.map((s) => ({
                value: `${s.classId}|${s.subject.id}`,
                label: `Lớp ${s.className} · ${s.subject.name}`,
              }))}
            />
          )}
          {semesters.length > 0 && (
            <Select
              aria-label="Học kỳ"
              value={semesterId}
              onChange={(e) => setParam('hk', e.target.value)}
              options={semesters.map((s) => ({ value: s.id, label: s.name }))}
            />
          )}
          {sheetKey && chosen && excelActions?.({ sheetKey, locked, className: chosen.className })}
        </>
      }
    />
  );

  if (sheets.isLoading || year.isLoading)
    return (
      <>
        {header}
        <LoadingState />
      </>
    );
  if (sheets.isError)
    return (
      <>
        {header}
        <Card>
          <ErrorState message={errorMessage(sheets.error)} onRetry={() => void sheets.refetch()} />
        </Card>
      </>
    );
  if (!list.length)
    return (
      <>
        {header}
        <Card>
          <EmptyState icon="edit" title="Bạn chưa được phân công dạy môn tính điểm nào" />
        </Card>
      </>
    );

  return (
    <>
      {header}
      <div className="grid grid-cols-2 gap-3 sm:gap-5 min-[1100px]:grid-cols-4">
        <StatCard icon="users" tone="pri" label="Sĩ số" value={rows.length} />
        <StatCard
          icon="edit"
          tone="green"
          label="Đã nhập đủ TX"
          value={`${stats.full}/${rows.length}`}
        />
        <StatCard icon="chart" tone="cyan" label="TB lớp (tạm tính)" value={fmtScore(stats.avg)} />
        <StatCard
          icon="lock"
          tone={locked ? 'red' : 'amber'}
          label="Trạng thái"
          value={sheet.data ? GRADE_SHEET_STATUS_LABELS[sheet.data.status] : '—'}
        />
      </div>
      {locked ? (
        <InfoBox tone="red" icon="lock">
          Bảng điểm lớp {chosen?.className} đã được nộp và khóa
          {sheet.data?.lockedAt ? ` lúc ${formatDateTime(sheet.data.lockedAt)}` : ''}. Muốn sửa cần
          đề nghị quản trị viên mở khóa.
        </InfoBox>
      ) : (
        <InfoBox icon="alert">
          Nhập điểm thang 10, có thể dùng dấu phẩy (VD: 8,5), tối đa 2 chữ số thập phân. Ô viền đỏ
          là giá trị không hợp lệ. Ô trống nghĩa là chưa có điểm. TB môn tạm tính (*) khi chưa có
          điểm cuối kỳ. Nhấn Enter để xuống dòng dưới.
        </InfoBox>
      )}
      <Card
        fill
        title={chosen ? `Bảng điểm ${chosen.className} · ${chosen.subject.name}` : 'Bảng điểm'}
        actions={
          !locked && (
            <div className="flex flex-wrap items-center gap-2.5">
              {invalid > 0 && <span className="text-xs text-red">{invalid} ô không hợp lệ</span>}
              {dirty && <span className="text-xs text-amber">Chưa lưu</span>}
              <Button
                icon="check"
                loading={save.isPending}
                onClick={() => void doSave()}
                disabled={!dirty}
              >
                Lưu nháp
              </Button>
              <Button
                variant="primary"
                icon="lock"
                onClick={() => setConfirm(true)}
                disabled={invalid > 0}
              >
                Nộp & khóa điểm
              </Button>
            </div>
          )
        }
      >
        {sheet.isLoading ? (
          <LoadingState />
        ) : sheet.isError ? (
          <ErrorState message={errorMessage(sheet.error)} onRetry={() => void sheet.refetch()} />
        ) : (
          <GradeGrid
            rows={rows}
            regularColumns={sheet.data?.regularColumns ?? 3}
            locked={locked}
            onChange={(sid, field, value) => {
              setRows((rs) => rs.map((r) => (r.studentId === sid ? setCell(r, field, value) : r)));
              setDirty(true);
            }}
          />
        )}
      </Card>
      <Modal
        open={confirm}
        title="Nộp và khóa bảng điểm"
        onClose={() => setConfirm(false)}
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Hủy</Button>
            <Button
              variant="primary"
              icon="lock"
              loading={submit.isPending || save.isPending}
              onClick={() => void doSubmit()}
            >
              Xác nhận nộp
            </Button>
          </>
        }
      >
        <div>
          Bạn sắp nộp bảng điểm {chosen?.subject.name} lớp <b>{chosen?.className}</b>. Sau khi khóa,
          giáo viên không tự sửa được nữa.
        </div>
        {stats.missingMidterm > 0 && (
          <InfoBox tone="amber">{stats.missingMidterm} học sinh chưa có điểm giữa kỳ.</InfoBox>
        )}
        <KeyValue label="Đã nhập đủ TX" value={`${stats.full}/${rows.length}`} />
        <KeyValue label="TB lớp" value={fmtScore(stats.avg)} />
      </Modal>
    </>
  );
}

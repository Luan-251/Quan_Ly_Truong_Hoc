import { DAY_OF_WEEK_LABELS, formatDateKey, isoDayOfWeek } from '@school/shared';
import { Badge, Button, InfoBox, KeyValue, Modal, type BadgeColor } from '@/components/ui';
import { lessonTitle, statusLabel, type LessonBlock } from '../utils';

const STATUS_COLOR: Record<string, BadgeColor> = {
  NORMAL: 'pri',
  SWAPPED: 'amber',
  MAKEUP: 'amber',
  SHORTENED: 'amber',
  MOVED: 'red',
  CANCELLED: 'red',
  ACTIVITY: 'purple',
};

/** Hộp chi tiết một buổi học (bấm vào thẻ môn trên thời khóa biểu). */
export function LessonDetailModal({
  block,
  onClose,
}: {
  block: LessonBlock | null;
  onClose: () => void;
}) {
  if (!block) return null;
  const l = block.first;
  const periods =
    block.first.periodNumber === block.last.periodNumber
      ? `Tiết ${l.periodNumber}`
      : `Tiết ${l.periodNumber} – ${block.last.periodNumber}`;
  return (
    <Modal
      open
      title={lessonTitle(l)}
      onClose={onClose}
      footer={<Button onClick={onClose}>Đóng</Button>}
    >
      <div className="flex flex-wrap gap-2">
        <Badge color={STATUS_COLOR[l.status] ?? 'pri'}>{statusLabel(l)}</Badge>
        {l.exam && <Badge color="amber">{l.exam.title}</Badge>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <KeyValue
          label="Ngày"
          value={`${DAY_OF_WEEK_LABELS[isoDayOfWeek(l.date)]}, ${formatDateKey(l.date)}`}
        />
        <KeyValue label="Tiết" value={`${periods} · ${l.startTime} – ${block.last.endTime}`} />
        <KeyValue label="Lớp" value={l.className} />
        <KeyValue label="Phòng" value={l.room ?? '—'} />
        <KeyValue label="Giáo viên" value={l.teacherName ?? '—'} />
        <KeyValue label="Mã môn" value={l.subject?.code ?? '—'} />
      </div>
      {l.note && (
        <InfoBox tone={l.status === 'NORMAL' ? 'pri' : 'amber'} icon="note">
          {l.note}
        </InfoBox>
      )}
    </Modal>
  );
}

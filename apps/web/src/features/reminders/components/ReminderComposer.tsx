import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  REMINDER_TYPE_LABELS,
  type ReminderType,
  type SendReminderInput,
  type SentReminder,
} from '@school/shared';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  DatePicker,
  Icon,
  Input,
  LoadingState,
  Select,
  toast,
} from '@/components/ui';
import { api, errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/format';

export interface ReminderTarget {
  value: string;
  label: string;
  payload: Pick<SendReminderInput, 'target' | 'classId' | 'grade'>;
}

const TYPE_COLOR: Record<ReminderType, 'amber' | 'pri' | 'purple'> = {
  EXAM: 'amber',
  HOMEWORK: 'pri',
  NOTICE: 'purple',
};

/** Soạn + danh sách nhắc nhở đã gửi (dùng cho giáo viên và quản trị) */
export function ReminderComposer({ targets }: { targets: ReminderTarget[] }) {
  const qc = useQueryClient();
  const sent = useQuery({
    queryKey: ['reminders', 'sent'],
    queryFn: () => api.get<SentReminder[]>('/reminders/sent').then((r) => r.data),
  });
  const send = useMutation({
    mutationFn: (input: SendReminderInput) => api.post('/reminders', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['reminders'] }),
  });
  const [to, setTo] = useState(targets[0]?.value ?? '');
  const [type, setType] = useState<ReminderType>('HOMEWORK');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [due, setDue] = useState('');
  const [titleErr, setTitleErr] = useState<string>();

  const submit = async () => {
    const t = targets.find((x) => x.value === to) ?? targets[0];
    if (!t) return;
    if (title.trim().length < 3) {
      setTitleErr('Cần nhập tiêu đề');
      return;
    }
    try {
      await send.mutateAsync({
        ...t.payload,
        type,
        title: title.trim(),
        body: body.trim(),
        dueDate: due || undefined,
      });
      toast(`Đã gửi nhắc nhở đến ${t.label}`);
      setTitle('');
      setBody('');
      setDue('');
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <Card title="Soạn nhắc nhở" className="self-start">
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <Select
            label="Gửi đến"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            options={targets.map((t) => ({ value: t.value, label: t.label }))}
          />
          <Select
            label="Loại"
            value={type}
            onChange={(e) => setType(e.target.value as ReminderType)}
            options={(Object.keys(REMINDER_TYPE_LABELS) as ReminderType[]).map((k) => ({
              value: k,
              label: REMINDER_TYPE_LABELS[k],
            }))}
          />
          <Input
            className="sm:col-span-2"
            label="Tiêu đề"
            placeholder="VD: Nộp báo cáo thực hành trước 05/12"
            value={title}
            error={titleErr}
            maxLength={150}
            onChange={(e) => {
              setTitle(e.target.value);
              setTitleErr(undefined);
            }}
          />
          <div className="field-label sm:col-span-2">
            <label htmlFor="rem-body">Nội dung</label>
            <textarea
              id="rem-body"
              rows={4}
              className="input min-h-[84px] resize-y"
              placeholder="Mô tả chi tiết..."
              value={body}
              maxLength={2000}
              onChange={(e) => setBody(e.target.value)}
            />
          </div>
          <DatePicker label="Hạn / thời điểm (không bắt buộc)" value={due} onChange={setDue} />
          <div className="flex items-end justify-end">
            <Button type="submit" variant="primary" icon="send" loading={send.isPending}>
              Gửi nhắc nhở
            </Button>
          </div>
        </form>
      </Card>
      <Card title="Đã gửi" className="self-start">
        {sent.isLoading && <LoadingState />}
        {sent.data?.length === 0 && <div className="py-4 text-mut">Chưa gửi nhắc nhở nào.</div>}
        {(sent.data ?? []).map((s) => (
          <div
            key={s.id}
            className="flex items-start gap-3 border-b border-line py-3 last:border-b-0"
          >
            <span
              className={cn('grid h-[34px] w-[34px] flex-none place-items-center rounded-lg')}
              style={{
                color: `var(--${TYPE_COLOR[s.type]})`,
                background: `color-mix(in srgb, var(--${TYPE_COLOR[s.type]}) 15%, transparent)`,
              }}
            >
              <Icon name="bell" size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[13px]">{s.title}</div>
              <div className="text-xs text-mut">
                {s.target} · {formatDateTime(s.createdAt)}
              </div>
            </div>
            <div className="text-right">
              <Badge color={TYPE_COLOR[s.type]}>{REMINDER_TYPE_LABELS[s.type]}</Badge>
              <div className="num mt-1 text-xs text-mut">
                Đã xem {s.read}/{s.recipients}
              </div>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

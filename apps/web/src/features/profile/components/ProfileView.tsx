import { zodResolver } from '@hookform/resolvers/zod';
import { profileUpdateRequestSchema, type ProfileUpdateRequestInput } from '@school/shared';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import {
  Avatar,
  Badge,
  Button,
  Card,
  InfoBox,
  KeyValue,
  Modal,
  PageHeader,
  Select,
  Tabs,
  toast,
} from '@/components/ui';
import { ChangePasswordForm } from '@/features/auth/components/ChangePasswordForm';
import { errorMessage } from '@/lib/api-client';
import { cn } from '@/lib/cn';
import { useRequestProfileUpdate } from '../hooks';

export interface ProfileSection {
  title: string;
  rows: [string, string][];
}

interface ProfileViewProps {
  crumb: string;
  name: string;
  roleLabel: string;
  avatarColor: string;
  status: string;
  summary: [string, string][];
  info: ProfileSection[];
  /** Tab thứ hai: "Học tập" (học sinh) / "Công tác" (giáo viên) */
  second: { label: string; sections: ProfileSection[] };
  /** Các thông tin có thể yêu cầu sửa */
  fields: string[];
}

function Sections({ sections }: { sections: ProfileSection[] }) {
  return (
    <>
      {sections.map((s) => (
        <div key={s.title}>
          <div className="mb-2.5 mt-2 text-[11px] font-semibold tracking-wide text-dim">
            {s.title}
          </div>
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            {s.rows.map(([k, v]) => (
              <div key={k} className="field-label">
                <span>{k}</span>
                <div className="input min-h-[37px] bg-inp2 text-mut" aria-readonly="true">
                  {v || '—'}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}

/** Hộp gửi yêu cầu cập nhật thông tin (quản trị duyệt) */
function UpdateRequestModal({
  open,
  onClose,
  fields,
}: {
  open: boolean;
  onClose: () => void;
  fields: string[];
}) {
  const req = useRequestProfileUpdate();
  const form = useForm<ProfileUpdateRequestInput>({
    resolver: zodResolver(profileUpdateRequestSchema),
    defaultValues: { field: fields[0] ?? 'Khác', value: '' },
  });
  const err = form.formState.errors.value?.message;
  const submit = form.handleSubmit(async (v) => {
    try {
      await req.mutateAsync(v);
      toast('Đã gửi yêu cầu đến phòng giáo vụ');
      form.reset();
      onClose();
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  });
  return (
    <Modal
      open={open}
      title="Yêu cầu cập nhật thông tin"
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Hủy</Button>
          <Button
            variant="primary"
            icon="send"
            loading={req.isPending}
            onClick={() => void submit()}
          >
            Gửi yêu cầu
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-3" onSubmit={(e) => void submit(e)}>
        <Select
          label="Thông tin cần sửa"
          {...form.register('field')}
          options={fields.map((f) => ({ value: f, label: f }))}
        />
        <div className="field-label">
          <label htmlFor="upd-value">Nội dung đúng</label>
          <textarea
            id="upd-value"
            rows={3}
            placeholder="Ghi rõ thông tin đúng"
            className={cn('input min-h-[84px] resize-y', err && 'input-error')}
            {...form.register('value')}
          />
          {err && <span className="text-xs font-normal text-red">{err}</span>}
        </div>
      </form>
      <InfoBox icon="alert">
        Với họ tên, ngày sinh cần nộp bản sao giấy khai sinh tại văn phòng.
      </InfoBox>
    </Modal>
  );
}

/** Trang Hồ sơ cá nhân dùng chung cho học sinh và giáo viên. */
export function ProfileView(p: ProfileViewProps) {
  const [tab, setTab] = useState<'info' | 'second' | 'acc'>('info');
  const [open, setOpen] = useState(false);
  let body: ReactNode;
  if (tab === 'acc')
    body = (
      <div className="max-w-md">
        <div className="mb-2.5 text-[11px] font-semibold tracking-wide text-dim">ĐỔI MẬT KHẨU</div>
        <ChangePasswordForm
          submitLabel="Cập nhật mật khẩu"
          onSuccess={() => toast('Đã đổi mật khẩu')}
        />
      </div>
    );
  else body = <Sections sections={tab === 'info' ? p.info : p.second.sections} />;

  return (
    <>
      <PageHeader
        crumb={p.crumb}
        title="Hồ sơ cá nhân"
        actions={
          <Button icon="edit" onClick={() => setOpen(true)}>
            Yêu cầu cập nhật thông tin
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-5 min-[1100px]:grid-cols-[320px_minmax(0,1fr)]">
        <Card className="flex flex-col items-center gap-3 self-start text-center">
          <Avatar name={p.name} color={p.avatarColor} size={112} />
          <div>
            <div className="text-lg font-semibold">{p.name}</div>
            <div className="text-xs text-mut">{p.roleLabel}</div>
          </div>
          <Badge color="green">{p.status}</Badge>
          <div className="flex w-full flex-col gap-1.5 border-t border-line pt-3 text-left text-xs">
            {p.summary.map(([k, v]) => (
              <KeyValue key={k} label={k} value={v} />
            ))}
          </div>
        </Card>
        <Card title="Thông tin chi tiết">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: 'info', label: 'Thông tin chung' },
              { value: 'second', label: p.second.label },
              { value: 'acc', label: 'Tài khoản' },
            ]}
          />
          <div className="h-3.5" />
          {body}
          {tab !== 'acc' && (
            <InfoBox tone="amber" icon="lock">
              Các trường trên chỉ quản trị viên được sửa. Nếu có sai sót, bấm “Yêu cầu cập nhật
              thông tin” để gửi phòng giáo vụ.
            </InfoBox>
          )}
        </Card>
      </div>
      <UpdateRequestModal open={open} onClose={() => setOpen(false)} fields={p.fields} />
    </>
  );
}

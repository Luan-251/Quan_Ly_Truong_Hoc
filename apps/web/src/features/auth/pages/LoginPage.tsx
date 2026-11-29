import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, ROLE_LOGIN_LABELS, type Role } from '@school/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import type { z } from 'zod';
import { Button, Icon, Input, Modal, Segmented, toast } from '@/components/ui';
import { errorMessage } from '@/lib/api-client';
import { homePathOf, useLogin } from '../hooks';

type FormInput = z.input<typeof loginSchema>;
type FormOutput = z.output<typeof loginSchema>;

const ROLE_OPTIONS: { value: Role; label: string }[] = [
  { value: 'STUDENT', label: 'Học sinh' },
  { value: 'TEACHER', label: 'Giáo viên' },
  { value: 'ADMIN', label: 'Quản trị' },
];

const HINTS: Record<Role, string> = {
  STUDENT:
    'Học sinh đăng nhập bằng mã học sinh in trên thẻ. Mật khẩu mặc định do GVCN cấp, cần đổi ở lần đăng nhập đầu.',
  TEACHER:
    'Giáo viên dùng mã giáo viên. Có thể nhập điểm, điểm danh và gửi nhắc nhở cho lớp mình dạy.',
  ADMIN:
    'Tài khoản quản trị có toàn quyền dữ liệu. Mọi thay đổi đều được ghi vào nhật ký hoạt động.',
};

/** Tài khoản mẫu chỉ hiện khi chạy ở chế độ phát triển (xem README). */
const DEV_ACCOUNTS: Record<Role, string> = {
  STUDENT: 'HS2025113',
  TEACHER: 'GV0412',
  ADMIN: 'admin.phuc',
};

export function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const [forgotOpen, setForgotOpen] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { role: 'STUDENT', username: '', password: '', remember: true },
  });
  const role = watch('role');

  const onSubmit = handleSubmit((values) => {
    login.mutate(values, {
      onSuccess: (data) => {
        if (data.user.mustChangePassword) {
          navigate('/doi-mat-khau', { replace: true });
        } else {
          toast(`Đăng nhập thành công · ${data.user.fullName}`);
          navigate(homePathOf(data.user.role), { replace: true });
        }
      },
    });
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex w-full max-w-[460px] flex-col gap-[18px] rounded-[14px] border border-line bg-card p-6 sm:p-9"
    >
      <div>
        <h1 className="m-0 text-[28px] font-bold">Đăng nhập</h1>
        <div className="mt-1 text-mut">Chọn vai trò và nhập tài khoản do nhà trường cấp.</div>
      </div>

      <Segmented
        label="Vai trò"
        value={role}
        options={ROLE_OPTIONS}
        onChange={(r) => setValue('role', r)}
        fullWidth
      />

      <Input
        label={ROLE_LOGIN_LABELS[role]}
        autoComplete="username"
        autoCapitalize="none"
        error={errors.username?.message}
        {...register('username')}
      />
      <Input
        label="Mật khẩu"
        type="password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register('password')}
      />

      {login.isError && (
        <div role="alert" className="flex items-center gap-2 text-xs text-red">
          <Icon name="alert" size={14} />
          {errorMessage(login.error)}
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-xs">
          <input
            type="checkbox"
            className="h-4 w-4 cursor-pointer accent-[var(--pri)]"
            {...register('remember')}
          />
          Ghi nhớ đăng nhập
        </label>
        <button
          type="button"
          className="text-[13px] font-medium text-pri"
          onClick={() => setForgotOpen(true)}
        >
          Quên mật khẩu?
        </button>
      </div>

      <Button type="submit" variant="primary" size="lg" loading={login.isPending}>
        Đăng nhập
      </Button>

      <div
        className="flex items-start gap-2.5 rounded-lg p-3 text-xs"
        style={{ background: 'color-mix(in srgb, var(--pri) 10%, transparent)' }}
      >
        <span className="mt-px text-pri">
          <Icon name="shield" size={16} />
        </span>
        <div>
          {HINTS[role]}
          {import.meta.env.DEV && (
            <div className="mt-1 text-mut">
              Tài khoản mẫu: <b className="text-txt">{DEV_ACCOUNTS[role]}</b> · mật khẩu trong
              README
            </div>
          )}
        </div>
      </div>

      <Modal
        open={forgotOpen}
        title="Quên mật khẩu"
        onClose={() => setForgotOpen(false)}
        footer={<Button onClick={() => setForgotOpen(false)}>Đã hiểu</Button>}
      >
        <div className="text-[13px] leading-relaxed text-mut">
          Vui lòng liên hệ <b className="text-txt">giáo viên chủ nhiệm</b> (học sinh) hoặc{' '}
          <b className="text-txt">phòng đào tạo</b> (giáo viên) để được cấp lại mật khẩu tạm.
          <br />
          Hỗ trợ: phongdaotao@saomai.edu.vn · 028 3812 4567. Bạn sẽ được yêu cầu đổi mật khẩu ngay
          khi đăng nhập lại.
        </div>
      </Modal>
    </form>
  );
}

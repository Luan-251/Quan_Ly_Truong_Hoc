import { zodResolver } from '@hookform/resolvers/zod';
import {
  changePasswordSchema,
  PASSWORD_MIN_LENGTH,
  type ChangePasswordInput,
} from '@school/shared';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button, Icon, Input } from '@/components/ui';
import { errorMessage, fieldErrors } from '@/lib/api-client';
import { useChangePassword } from '../hooks';

interface Props {
  onSuccess: () => void;
  onCancel?: () => void;
  submitLabel?: string;
}

/** Biểu mẫu đổi mật khẩu (dùng ở trang bắt buộc đổi lần đầu và hộp thoại "Đổi mật khẩu"). */
export function ChangePasswordForm({
  onSuccess,
  onCancel,
  submitLabel = 'Cập nhật mật khẩu',
}: Props) {
  const mutation = useChangePassword();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  // Lỗi từ server theo từng ô (VD: "Mật khẩu hiện tại không đúng") → hiện ngay dưới ô đó
  useEffect(() => {
    const fe = fieldErrors(mutation.error);
    for (const [path, message] of Object.entries(fe)) {
      if (path === 'currentPassword' || path === 'newPassword' || path === 'confirmPassword') {
        setError(path, { message });
      }
    }
  }, [mutation.error, setError]);

  const hasFieldError = Object.keys(fieldErrors(mutation.error)).length > 0;

  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) => mutation.mutate(v, { onSuccess }))}
      className="flex flex-col gap-4"
    >
      <Input
        label="Mật khẩu hiện tại"
        type="password"
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <Input
        label={`Mật khẩu mới (tối thiểu ${PASSWORD_MIN_LENGTH} ký tự, có chữ và số)`}
        type="password"
        autoComplete="new-password"
        error={errors.newPassword?.message}
        {...register('newPassword')}
      />
      <Input
        label="Nhập lại mật khẩu mới"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />
      {mutation.isError && !hasFieldError && (
        <div role="alert" className="flex items-center gap-2 text-xs text-red">
          <Icon name="alert" size={14} />
          {errorMessage(mutation.error)}
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-2.5">
        {onCancel && <Button onClick={onCancel}>Hủy</Button>}
        <Button type="submit" variant="primary" loading={mutation.isPending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

import { useNavigate } from 'react-router-dom';
import { Button, Icon, toast } from '@/components/ui';
import { ChangePasswordForm } from '../components/ChangePasswordForm';
import { homePathOf, useLogout } from '../hooks';
import { useCurrentUser } from '../store';

/** Trang bắt buộc đổi mật khẩu ở lần đăng nhập đầu (hoặc khi được cấp mật khẩu tạm). */
export function ChangePasswordPage() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const logout = useLogout();
  if (!user) return null;
  const forced = user.mustChangePassword;

  return (
    <div className="flex w-full max-w-[460px] flex-col gap-[18px] rounded-[14px] border border-line bg-card p-6 sm:p-9">
      <div>
        <h1 className="m-0 text-[26px] font-bold">
          {forced ? 'Đổi mật khẩu lần đầu' : 'Đổi mật khẩu'}
        </h1>
        <div className="mt-1 text-mut">
          Xin chào <b className="text-txt">{user.fullName}</b> ({user.username}).
        </div>
      </div>
      {forced && (
        <div
          className="flex items-start gap-2.5 rounded-lg p-3 text-xs"
          style={{ background: 'color-mix(in srgb, var(--amber) 12%, transparent)' }}
        >
          <span className="mt-px text-amber">
            <Icon name="key" size={16} />
          </span>
          <div>
            Vì lý do bảo mật, bạn cần đặt mật khẩu mới trước khi sử dụng hệ thống. Không dùng lại
            mật khẩu do nhà trường cấp.
          </div>
        </div>
      )}
      <ChangePasswordForm
        submitLabel="Lưu mật khẩu mới"
        onSuccess={() => {
          toast('Đã đổi mật khẩu thành công');
          navigate(homePathOf(user.role), { replace: true });
        }}
      />
      <Button variant="ghost" icon="logout" onClick={() => void logout()}>
        Đăng xuất
      </Button>
    </div>
  );
}

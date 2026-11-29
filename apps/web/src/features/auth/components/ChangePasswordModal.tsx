import { Modal, toast } from '@/components/ui';
import { ChangePasswordForm } from './ChangePasswordForm';

/** Hộp thoại đổi mật khẩu (mở từ menu tài khoản trên thanh trên cùng). */
export function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} title="Đổi mật khẩu" onClose={onClose}>
      {/* key: mỗi lần mở là một form mới (xóa dữ liệu cũ) */}
      {open && (
        <ChangePasswordForm
          onCancel={onClose}
          onSuccess={() => {
            onClose();
            toast('Đã đổi mật khẩu. Các thiết bị khác đã được đăng xuất.');
          }}
        />
      )}
    </Modal>
  );
}

import type { Role } from '@school/shared';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { homePathOf } from '@/features/auth/hooks';
import { useCurrentUser } from '@/features/auth/store';

/**
 * Bảo vệ route ở frontend (chỉ để điều hướng cho tiện).
 * Quyền thật sự luôn được kiểm tra lại ở backend.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  const location = useLocation();
  if (!user) return <Navigate to="/dang-nhap" replace state={{ from: location.pathname }} />;
  // Lần đầu đăng nhập: bắt buộc đổi mật khẩu trước
  if (user.mustChangePassword && location.pathname !== '/doi-mat-khau') {
    return <Navigate to="/doi-mat-khau" replace />;
  }
  return <>{children}</>;
}

/** Chỉ cho vai trò phù hợp vào khu vực /hs, /gv, /qt; sai vai trò → về trang chủ của mình. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const user = useCurrentUser();
  if (user && user.role !== role) return <Navigate to={homePathOf(user.role)} replace />;
  return <>{children}</>;
}

/** Đã đăng nhập mà vào trang đăng nhập → chuyển về trang chủ. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const user = useCurrentUser();
  if (user)
    return (
      <Navigate to={user.mustChangePassword ? '/doi-mat-khau' : homePathOf(user.role)} replace />
    );
  return <>{children}</>;
}

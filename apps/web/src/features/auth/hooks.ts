import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ROLE_PATH_PREFIX, type Role } from '@school/shared';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from './api';
import { useAuthStore } from './store';
import type { ChangePasswordInput, LoginInput } from './types';

/** Đường dẫn trang chủ theo vai trò: /hs, /gv, /qt */
export const homePathOf = (role: Role) => `/${ROLE_PATH_PREFIX[role]}`;

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: (data, input) => setSession({ ...data, remember: input.remember }),
  });
}

export function useChangePassword() {
  const session = useAuthStore((s) => s.session);
  const setSession = useAuthStore((s) => s.setSession);
  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      authApi.changePassword({ ...input, remember: session?.remember ?? false }),
    onSuccess: (data) => setSession({ ...data, remember: session?.remember ?? false }),
  });
}

export function useLogout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const clear = useAuthStore((s) => s.clear);
  return async () => {
    const token = useAuthStore.getState().session?.refreshToken;
    // Báo server thu hồi refresh token; lỗi mạng cũng vẫn đăng xuất ở máy
    if (token) await authApi.logout(token).catch(() => undefined);
    clear();
    qc.clear();
    navigate('/dang-nhap', { replace: true });
  };
}

/**
 * Đồng bộ thông tin người dùng với server khi mở app
 * (VD: quản trị đổi tên/khóa tài khoản trong lúc người dùng đang đăng nhập).
 */
export function useSyncMe() {
  const hasSession = useAuthStore((s) => !!s.session);
  const updateUser = useAuthStore((s) => s.updateUser);
  const q = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.me,
    enabled: hasSession,
    staleTime: 5 * 60_000,
  });
  useEffect(() => {
    if (q.data) updateUser(q.data);
  }, [q.data, updateUser]);
  return q;
}

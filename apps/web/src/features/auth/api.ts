import { api } from '@/lib/api-client';
import type { AuthUser, ChangePasswordInput, LoginInput, LoginResponse } from './types';

/** Các hàm gọi API xác thực. */
export const authApi = {
  login: (input: LoginInput) => api.post<LoginResponse>('/auth/login', input).then((r) => r.data),
  me: () => api.get<AuthUser>('/auth/me').then((r) => r.data),
  changePassword: (input: ChangePasswordInput) =>
    api.post<LoginResponse>('/auth/change-password', input).then((r) => r.data),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
};

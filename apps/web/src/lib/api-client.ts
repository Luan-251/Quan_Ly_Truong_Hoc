import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { ApiError, LoginResponse } from '@school/shared';
import { useAuthStore } from '@/features/auth/store';

/**
 * Axios dùng chung để gọi API.
 * - Tự gắn access token vào header Authorization.
 * - Khi access token hết hạn (401): tự gọi /auth/refresh lấy token mới rồi gửi lại request.
 *   Nhiều request cùng lỗi 401 chỉ refresh MỘT lần (dùng chung refreshPromise).
 */
export const api = axios.create({
  // Khi phát triển: '/api' (Vite proxy tới backend). App di động: đặt VITE_API_URL đầy đủ.
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20_000,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().session?.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const { session, setSession, clear } = useAuthStore.getState();
  if (!session?.refreshToken) return null;
  try {
    // Dùng axios gốc (không qua interceptor) để tránh vòng lặp vô hạn
    const { data } = await axios.post<LoginResponse>(`${api.defaults.baseURL}/auth/refresh`, {
      refreshToken: session.refreshToken,
    });
    setSession({ ...data, remember: session.remember });
    return data.accessToken;
  } catch {
    clear();
    return null;
  }
}

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;
    const url = config?.url ?? '';
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/refresh');
    if (error.response?.status === 401 && config && !config._retried && !isAuthCall) {
      config._retried = true;
      refreshPromise ??= refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
      const token = await refreshPromise;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        return api(config);
      }
    }
    return Promise.reject(error);
  },
);

/** Lấy thông báo lỗi tiếng Việt dễ hiểu từ lỗi axios. */
export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as Partial<ApiError> | undefined;
    if (data?.message) return data.message;
    if (err.code === 'ECONNABORTED') return 'Máy chủ phản hồi quá lâu, vui lòng thử lại';
    if (!err.response) return 'Không kết nối được máy chủ. Kiểm tra mạng hoặc API đã chạy chưa.';
  }
  return 'Đã có lỗi xảy ra, vui lòng thử lại';
}

/** Lỗi theo từng trường (để hiện dưới ô nhập tương ứng). */
export function fieldErrors(err: unknown): Record<string, string> {
  if (!axios.isAxiosError(err)) return {};
  const data = err.response?.data as Partial<ApiError> | undefined;
  return Object.fromEntries((data?.errors ?? []).map((e) => [e.path, e.message]));
}

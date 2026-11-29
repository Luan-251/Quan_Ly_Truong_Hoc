import type { AuthTokens, AuthUser } from '@school/shared';

/**
 * Lưu phiên đăng nhập.
 * - Chọn "Ghi nhớ đăng nhập" → localStorage (còn sau khi tắt trình duyệt/app)
 * - Không chọn → sessionStorage (mất khi đóng tab)
 * Dùng Web Storage chuẩn nên chạy được cả trong WebView của Capacitor.
 */
const KEY = 'saomai-session';

export interface StoredSession extends AuthTokens {
  user: AuthUser;
  remember: boolean;
}

function safe<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export function loadSession(): StoredSession | null {
  return safe(() => {
    const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  }, null);
}

export function saveSession(s: StoredSession): void {
  safe(() => {
    const target = s.remember ? localStorage : sessionStorage;
    const other = s.remember ? sessionStorage : localStorage;
    other.removeItem(KEY);
    target.setItem(KEY, JSON.stringify(s));
  }, undefined);
}

export function clearSession(): void {
  safe(() => {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  }, undefined);
}

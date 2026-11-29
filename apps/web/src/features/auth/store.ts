import type { AuthUser } from '@school/shared';
import { create } from 'zustand';
import { clearSession, loadSession, saveSession, type StoredSession } from '@/lib/session';

interface AuthState {
  /** Phiên hiện tại; null = chưa đăng nhập */
  session: StoredSession | null;
  setSession: (s: StoredSession) => void;
  updateUser: (u: AuthUser) => void;
  clear: () => void;
}

/** Store đăng nhập (Zustand). Mọi thay đổi đều được lưu xuống storage. */
export const useAuthStore = create<AuthState>((set, get) => ({
  session: loadSession(),
  setSession: (session) => {
    saveSession(session);
    set({ session });
  },
  updateUser: (user) => {
    const s = get().session;
    if (!s) return;
    const next = { ...s, user };
    saveSession(next);
    set({ session: next });
  },
  clear: () => {
    clearSession();
    set({ session: null });
  },
}));

/** Người dùng đang đăng nhập (hoặc null). */
export const useCurrentUser = () => useAuthStore((s) => s.session?.user ?? null);

import { create } from 'zustand';

/** Theme giao diện: chỉ có Tối / Sáng (không có tùy chọn màu chữ, màu nhấn). */
export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'saomai-ui';

/** Đọc theme đã lưu; lỗi hoặc chưa có → 'dark' (mặc định như bản mẫu). */
export function readSavedTheme(): Theme {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as {
      theme?: string;
    } | null;
    return raw?.theme === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  // Màu thanh trạng thái trên điện thoại
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#ffffff' : '#101113');
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme }));
  } catch {
    /* chế độ ẩn danh có thể chặn localStorage — bỏ qua */
  }
}

interface ThemeState {
  theme: Theme;
  setTheme: (t: Theme) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: readSavedTheme(),
  setTheme: (theme) => {
    applyTheme(theme);
    set({ theme });
  },
}));

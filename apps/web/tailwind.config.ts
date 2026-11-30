import type { Config } from 'tailwindcss';

/**
 * Màu sắc lấy từ biến CSS (src/styles/theme.css) để đổi theme Tối/Sáng
 * chỉ bằng thuộc tính data-theme trên thẻ <html>.
 */
const v = (name: string) => `var(--${name})`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        top: v('top'),
        card: v('card'),
        card2: v('card2'),
        line: v('line'),
        line2: v('line2'),
        pri: v('pri'),
        'pri-btn': v('pri-btn'),
        txt: v('txt'),
        mut: v('mut'),
        dim: v('dim'),
        hov: v('hov'),
        inp: v('inp'),
        inp2: v('inp2'),
        track: v('track'),
        green: v('green'),
        amber: v('amber'),
        red: v('red'),
        purple: v('purple'),
        cyan: v('cyan'),
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      screens: {
        // Mốc chuyển sidebar thành menu trượt (giống bản mẫu)
        nav: '1000px',
      },
      maxWidth: {
        page: '1240px',
      },
    },
  },
  plugins: [],
} satisfies Config;

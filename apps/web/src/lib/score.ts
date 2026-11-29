import { roundScore } from '@school/shared';

/** Màu theo mức điểm: ≥ 8 xanh lá, 6.5–7.9 xanh dương, < 6.5 cam */
export const scoreColor = (v: number) =>
  roundScore(v) >= 8 ? 'var(--green)' : roundScore(v) >= 6.5 ? 'var(--pri)' : 'var(--amber)';

/** Hiển thị điểm: 8.375 → "8.4" (1 chữ số); null → "—" */
export const fmtScore = (v: number | null | undefined, digits = 1) =>
  v === null || v === undefined ? '—' : roundScore(v, digits).toFixed(digits);

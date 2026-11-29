import { roundScore, type Rating } from '@school/shared';

/** Màu theo mức điểm: ≥ 8 xanh lá, 6.5–7.9 xanh dương, < 6.5 cam */
export const scoreColor = (v: number) =>
  roundScore(v) >= 8 ? 'var(--green)' : roundScore(v) >= 6.5 ? 'var(--pri)' : 'var(--amber)';

/** Hiển thị điểm: 8.375 → "8.4" (1 chữ số); null → "—" */
export const fmtScore = (v: number | null | undefined, digits = 1) =>
  v === null || v === undefined ? '—' : roundScore(v, digits).toFixed(digits);

/** Màu chip theo xếp loại: Tốt xanh lá, Khá xanh dương, Đạt cam, Chưa đạt đỏ */
export const RATING_COLOR: Record<Rating, 'green' | 'pri' | 'amber' | 'red'> = {
  GOOD: 'green',
  FAIR: 'pri',
  PASS: 'amber',
  FAIL: 'red',
};

/** Lớp màu chữ theo TB môn */
export const scoreTextClass = (v: number | null) =>
  v === null
    ? 'text-mut'
    : roundScore(v) >= 8
      ? 'text-green'
      : roundScore(v) >= 6.5
        ? 'text-pri'
        : 'text-amber';

/** Hiển thị một con điểm như giáo viên nhập: 8.5 → "8.5", 8.25 → "8.25", 8 → "8" */
export const fmtGrade = (v: number | null | undefined) =>
  v === null || v === undefined ? '—' : String(Math.round(v * 100) / 100);

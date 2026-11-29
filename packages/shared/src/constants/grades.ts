/**
 * Quy tắc điểm theo Thông tư 22.
 * - Thang điểm 0–10, tối đa 2 chữ số thập phân, nhận cả dấu phẩy ("8,5").
 * - TB môn = (ΣTX + 2·GK + 3·CK) / (số cột TX + 5)
 * - Chưa có CK: TB tạm tính = (ΣTX + 2·GK) / (số cột TX + 2)
 */
export const SCORE_MIN = 0;
export const SCORE_MAX = 10;

export type ParseScoreResult = { ok: true; value: number | null } | { ok: false; error: string };

/**
 * Đọc một ô điểm do người dùng gõ.
 * - Ô trống → value = null (chưa có điểm)
 * - "8,5" hoặc "8.5" → 8.5
 * - Ngoài 0–10 hoặc quá 2 chữ số thập phân → lỗi
 */
export function parseScore(raw: string | number | null | undefined): ParseScoreResult {
  if (raw === null || raw === undefined) return { ok: true, value: null };
  const text = String(raw).trim().replace(',', '.');
  if (text === '') return { ok: true, value: null };
  // Chỉ chấp nhận số dạng 8, 8.5, 8.25 (tối đa 2 chữ số sau dấu thập phân)
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(text)) {
    return { ok: false, error: `"${raw}" không phải điểm hợp lệ (tối đa 2 chữ số thập phân)` };
  }
  const value = Number(text);
  if (value < SCORE_MIN || value > SCORE_MAX) {
    return { ok: false, error: `${raw} nằm ngoài thang ${SCORE_MIN}–${SCORE_MAX}` };
  }
  return { ok: true, value };
}

export interface SubjectScores {
  /** Điểm đánh giá thường xuyên (TX1, TX2, ...). null = chưa có. */
  regular: (number | null)[];
  /** Điểm giữa kỳ */
  midterm: number | null;
  /** Điểm cuối kỳ */
  final: number | null;
}

export interface SubjectAverage {
  value: number;
  /** true nếu chưa có điểm cuối kỳ (TB tạm tính) */
  provisional: boolean;
}

/** Làm tròn đến 1 chữ số thập phân (cách hiển thị TB môn). */
export function roundScore(value: number, digits = 1): number {
  const f = 10 ** digits;
  return Math.round((value + Number.EPSILON) * f) / f;
}

/**
 * Tính điểm trung bình môn học kỳ.
 * Trả về null khi chưa có điểm giữa kỳ (chưa đủ dữ liệu để tính).
 */
export function calcSubjectAverage(scores: SubjectScores): SubjectAverage | null {
  const tx = scores.regular.filter((x): x is number => x !== null);
  const sumTx = tx.reduce((a, b) => a + b, 0);
  if (scores.midterm === null) return null;
  if (scores.final === null) {
    return { value: (sumTx + 2 * scores.midterm) / (tx.length + 2), provisional: true };
  }
  return {
    value: (sumTx + 2 * scores.midterm + 3 * scores.final) / (tx.length + 5),
    provisional: false,
  };
}

/** Xếp loại theo Thông tư 22. Khớp với enum Rating trong Prisma. */
export const RATINGS = ['GOOD', 'FAIR', 'PASS', 'FAIL'] as const;
export type Rating = (typeof RATINGS)[number];

export const RATING_LABELS: Record<Rating, string> = {
  GOOD: 'Tốt',
  FAIR: 'Khá',
  PASS: 'Đạt',
  FAIL: 'Chưa đạt',
};

/** Kết quả môn đánh giá bằng nhận xét: Đạt / Chưa đạt */
export type RemarkResult = 'PASS' | 'FAIL';

/**
 * Xếp loại kết quả học tập học kỳ / cả năm theo Thông tư 22/2021:
 * - Tốt: các môn nhận xét đều Đạt; mọi môn tính điểm ≥ 6.5, ít nhất 6 môn ≥ 8.0
 * - Khá: các môn nhận xét đều Đạt; mọi môn tính điểm ≥ 5.0, ít nhất 6 môn ≥ 6.5
 * - Đạt: nhiều nhất 1 môn nhận xét Chưa đạt; ít nhất 6 môn ≥ 5.0, không môn nào < 3.5
 * - Chưa đạt: các trường hợp còn lại
 * Điểm TB môn dùng để xét đã làm tròn 1 chữ số thập phân.
 */
export function classifyAcademic(averages: number[], remarks: RemarkResult[] = []): Rating | null {
  if (averages.length === 0) return null;
  const tb = averages.map((x) => roundScore(x));
  const fails = remarks.filter((r) => r === 'FAIL').length;
  const min = Math.min(...tb);
  const atLeast = (v: number) => tb.filter((x) => x >= v).length;
  // Ít hơn 6 môn tính điểm (VD bảng điểm thiếu) thì yêu cầu tất cả các môn
  const need = Math.min(6, tb.length);
  if (fails === 0 && min >= 6.5 && atLeast(8) >= need) return 'GOOD';
  if (fails === 0 && min >= 5 && atLeast(6.5) >= need) return 'FAIR';
  if (fails <= 1 && min >= 3.5 && atLeast(5) >= need) return 'PASS';
  return 'FAIL';
}

/** Điểm TB môn cả năm = (TB HK1 + 2 × TB HK2) / 3 */
export function calcYearAverage(hk1: number | null, hk2: number | null): number | null {
  if (hk1 === null || hk2 === null) return hk2 ?? hk1;
  return (hk1 + 2 * hk2) / 3;
}

/** Mức đánh giá một môn theo TB (dùng để tô màu): ≥ 8 Tốt, ≥ 6.5 Khá, ≥ 5 Đạt, còn lại Chưa đạt */
export function ratingOfAverage(avg: number): Rating {
  const v = roundScore(avg);
  return v >= 8 ? 'GOOD' : v >= 6.5 ? 'FAIR' : v >= 5 ? 'PASS' : 'FAIL';
}

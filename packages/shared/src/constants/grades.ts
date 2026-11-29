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

import { calcSubjectAverage, parseScore, type GradeSheetRow } from '@school/shared';

/** Một dòng đang sửa: lưu CHUỖI người dùng gõ cho từng ô (để giữ nguyên "8,5" khi đang gõ) */
export interface EditRow {
  studentId: string;
  code: string;
  fullName: string;
  avatarColor: string;
  regular: string[];
  midterm: string;
  final: string;
}

export const toText = (v: number | null) => (v === null ? '' : String(v));

export function toEditRows(rows: GradeSheetRow[], regularColumns: number): EditRow[] {
  return rows.map((r) => ({
    studentId: r.studentId,
    code: r.code,
    fullName: r.fullName,
    avatarColor: r.avatarColor,
    regular: Array.from({ length: regularColumns }, (_, i) => toText(r.regular[i] ?? null)),
    midterm: toText(r.midterm),
    final: toText(r.final),
  }));
}

/** Giá trị số của một ô (null nếu trống hoặc không hợp lệ) */
const num = (t: string) => {
  const p = parseScore(t);
  return p.ok ? p.value : null;
};

/** TB môn của một dòng (tính ngay khi gõ) */
export function rowAverage(r: EditRow) {
  return calcSubjectAverage({
    regular: r.regular.map(num),
    midterm: num(r.midterm),
    final: num(r.final),
  });
}

/** Số ô đang sai trong toàn bảng */
export const countInvalid = (rows: EditRow[]) =>
  rows.reduce(
    (n, r) => n + [...r.regular, r.midterm, r.final].filter((t) => !parseScore(t).ok).length,
    0,
  );

export type Field = { kind: 'regular'; index: number } | { kind: 'midterm' } | { kind: 'final' };

/** Đổi một ô trong dòng (trả về dòng mới, không sửa dòng cũ) */
export function setCell(r: EditRow, field: Field, value: string): EditRow {
  if (field.kind === 'regular') {
    const regular = [...r.regular];
    regular[field.index] = value;
    return { ...r, regular };
  }
  return { ...r, [field.kind]: value };
}

/** Chuyển các dòng đang sửa → dữ liệu gửi API (số hoặc null) */
export function toPayloadRows(rows: EditRow[]) {
  return rows.map((r) => ({
    studentId: r.studentId,
    regular: r.regular.map(num),
    midterm: num(r.midterm),
    final: num(r.final),
  }));
}

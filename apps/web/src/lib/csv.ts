/**
 * Tạo nội dung file CSV (UTF-8 có BOM để Excel đọc đúng tiếng Việt).
 * Ô có dấu phẩy, ngoặc kép hoặc xuống dòng được bọc trong ngoặc kép.
 */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const esc = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + rows.map((r) => r.map(esc).join(',')).join('\r\n');
}

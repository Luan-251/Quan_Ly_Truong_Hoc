import ExcelJS from 'exceljs';
import { parseScore, type GradeSheetView } from '@school/shared';

/*
 * Đọc / ghi file Excel bảng điểm (thư viện exceljs).
 * Bố cục file: xem docs/excel-format.md
 *   Dòng 1–3: tiêu đề (không bắt buộc khi nhập)
 *   Dòng tiêu đề cột: bắt buộc có ô "Mã HS" (tự tìm trong 20 dòng đầu)
 *   Các cột điểm: TX1, TX2, ..., Giữa kỳ (GK), Cuối kỳ (CK) — thứ tự tùy ý
 */

/** Bỏ dấu, chữ thường, bỏ khoảng trắng/dấu chấm: "Giữa kỳ" → "giuaky", "Mã HS" → "mahs" */
export function normalizeHeader(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[\s._\-–()]/g, '');
}

export type GradeField =
  { kind: 'regular'; index: number } | { kind: 'midterm' } | { kind: 'final' };

/** Nhận diện cột điểm từ tiêu đề: TX1..TX8, GK / Giữa kỳ, CK / Cuối kỳ */
export function fieldOfHeader(h: string): GradeField | null {
  const n = normalizeHeader(h);
  const tx = /^(tx|ddgtx|thuongxuyen)(\d)$/.exec(n);
  if (tx) return { kind: 'regular', index: Number(tx[2]) - 1 };
  if (['gk', 'giuaky', 'giuaki', 'ddggk', 'diemgiuaky'].includes(n)) return { kind: 'midterm' };
  if (['ck', 'cuoiky', 'cuoiki', 'ddgck', 'diemcuoiky'].includes(n)) return { kind: 'final' };
  return null;
}

export const fieldLabel = (f: GradeField) =>
  f.kind === 'regular' ? `TX${f.index + 1}` : f.kind === 'midterm' ? 'Giữa kỳ' : 'Cuối kỳ';

const isCodeHeader = (h: string) => ['mahs', 'mahocsinh', 'mahsinh'].includes(normalizeHeader(h));

/** Lấy giá trị hiển thị của một ô (số, chuỗi, kết quả công thức) */
function cellText(cell: ExcelJS.Cell): string {
  const v = cell.value;
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v.trim();
  if (typeof v === 'object' && 'result' in v) return v.result === undefined ? '' : String(v.result);
  if (typeof v === 'object' && 'richText' in v)
    return v.richText
      .map((t) => t.text)
      .join('')
      .trim();
  return String(cell.text ?? '').trim();
}

const COLOR_HEADER = 'FF2F6FE0';

/**
 * Tạo file Excel bảng điểm. `template = true` → chỉ có Mã HS + họ tên (để giáo viên điền).
 * - Tiêu đề 3 dòng, dòng tiêu đề cột cố định khi cuộn
 * - Ô điểm chỉ cho nhập số 0–10 (Data Validation)
 * - Cột TB môn là công thức theo Thông tư 22
 */
export async function buildGradeWorkbook(view: GradeSheetView, template: boolean): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'THPT Sao Mai';
  const ws = wb.addWorksheet(`${view.className} ${view.subject.shortName}`.slice(0, 31), {
    views: [{ state: 'frozen', xSplit: 3, ySplit: 4 }],
  });
  const n = view.regularColumns;
  const headers = [
    'STT',
    'Mã HS',
    'Họ và tên',
    ...Array.from({ length: n }, (_, i) => `TX${i + 1}`),
    'Giữa kỳ',
    'Cuối kỳ',
    'TB môn',
  ];
  const lastCol = headers.length;
  ws.mergeCells(1, 1, 1, lastCol);
  ws.mergeCells(2, 1, 2, lastCol);
  ws.mergeCells(3, 1, 3, lastCol);
  ws.getCell(1, 1).value = 'TRƯỜNG THPT SAO MAI';
  ws.getCell(2, 1).value =
    `BẢNG ĐIỂM MÔN ${view.subject.name.toUpperCase()} – LỚP ${view.className}`;
  ws.getCell(3, 1).value =
    `${view.semester.name} · Năm học ${view.semester.schoolYearName} · GV: ${view.teacherName}`;
  ws.getCell(1, 1).font = { bold: true, size: 12 };
  ws.getCell(2, 1).font = { bold: true, size: 14, color: { argb: 'FF1F3A93' } };
  ws.getCell(3, 1).font = { italic: true, color: { argb: 'FF5B6470' } };
  [1, 2, 3].forEach((r) => (ws.getCell(r, 1).alignment = { horizontal: 'center' }));

  const head = ws.getRow(4);
  headers.forEach((h, i) => {
    const c = head.getCell(i + 1);
    c.value = h;
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLOR_HEADER } };
    c.alignment = { horizontal: 'center', vertical: 'middle' };
    c.border = { bottom: { style: 'thin' } };
  });
  head.height = 22;
  ws.getColumn(1).width = 6;
  ws.getColumn(2).width = 13;
  ws.getColumn(3).width = 28;
  for (let i = 4; i <= lastCol; i++) ws.getColumn(i).width = 9;

  const colLetter = (i: number) => ws.getColumn(i).letter;
  const txFrom = colLetter(4);
  const txTo = colLetter(3 + n);
  const gk = colLetter(4 + n);
  const ck = colLetter(5 + n);

  view.rows.forEach((r, i) => {
    const rowNo = 5 + i;
    const row = ws.getRow(rowNo);
    row.getCell(1).value = i + 1;
    row.getCell(2).value = r.code;
    row.getCell(3).value = r.fullName;
    const scores = [
      ...Array.from({ length: n }, (_, k) => r.regular[k] ?? null),
      r.midterm,
      r.final,
    ];
    scores.forEach((v, k) => {
      const c = row.getCell(4 + k);
      c.value = template ? null : v;
      c.numFmt = '0.0#';
      c.alignment = { horizontal: 'center' };
      // Chỉ cho nhập số thập phân 0–10
      c.dataValidation = {
        type: 'decimal',
        operator: 'between',
        allowBlank: true,
        formulae: [0, 10],
        showErrorMessage: true,
        errorTitle: 'Điểm không hợp lệ',
        error: 'Điểm phải là số từ 0 đến 10',
      };
    });
    // TB môn = (ΣTX + 2·GK + 3·CK)/(số cột TX + 5); chưa có CK: (ΣTX + 2·GK)/(số cột TX + 2)
    const tx = `${txFrom}${rowNo}:${txTo}${rowNo}`;
    const tb = row.getCell(lastCol);
    tb.value = {
      formula:
        `IF(${gk}${rowNo}="","",IF(${ck}${rowNo}="",` +
        `ROUND((SUM(${tx})+2*${gk}${rowNo})/(COUNT(${tx})+2),1),` +
        `ROUND((SUM(${tx})+2*${gk}${rowNo}+3*${ck}${rowNo})/(COUNT(${tx})+5),1)))`,
    };
    tb.font = { bold: true };
    tb.alignment = { horizontal: 'center' };
    tb.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3FBF6' } };
  });

  return Buffer.from(await wb.xlsx.writeBuffer());
}

export interface ParsedCellError {
  /** Ô Excel, VD "D5" */
  cell: string;
  column: string;
  message: string;
}

export interface ParsedRow {
  rowNumber: number;
  code: string;
  values: { field: GradeField; value: number | null; blank: boolean }[];
}

export interface ParsedFile {
  headerRow: number;
  fields: GradeField[];
  rows: ParsedRow[];
  errors: ParsedCellError[];
}

/**
 * Đọc file Excel do giáo viên tải lên.
 * Ném lỗi (Error với thông báo tiếng Việt) nếu không đọc được file hoặc không thấy dòng "Mã HS".
 */
export async function parseGradeWorkbook(buf: Buffer, regularColumns: number): Promise<ParsedFile> {
  const wb = new ExcelJS.Workbook();
  try {
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
  } catch {
    throw new Error('Không đọc được file. Hãy chọn file Excel .xlsx');
  }
  const ws = wb.worksheets[0];
  if (!ws) throw new Error('File không có trang tính nào');

  // Tìm dòng tiêu đề có ô "Mã HS" trong 20 dòng đầu
  let headerRow = 0;
  let codeCol = 0;
  for (let r = 1; r <= Math.min(20, ws.rowCount); r++) {
    const row = ws.getRow(r);
    for (let c = 1; c <= row.cellCount; c++) {
      if (isCodeHeader(cellText(row.getCell(c)))) {
        headerRow = r;
        codeCol = c;
        break;
      }
    }
    if (headerRow) break;
  }
  if (!headerRow) throw new Error('Không tìm thấy cột "Mã HS" trong 20 dòng đầu của file');

  const header = ws.getRow(headerRow);
  const columns: { col: number; field: GradeField; title: string }[] = [];
  const errors: ParsedCellError[] = [];
  for (let c = 1; c <= header.cellCount; c++) {
    const title = cellText(header.getCell(c));
    const field = title ? fieldOfHeader(title) : null;
    if (!field) continue;
    if (field.kind === 'regular' && field.index >= regularColumns) {
      errors.push({
        cell: header.getCell(c).address,
        column: title,
        message: `Bảng điểm chỉ có ${regularColumns} cột TX`,
      });
      continue;
    }
    if (columns.some((x) => fieldLabel(x.field) === fieldLabel(field))) {
      errors.push({ cell: header.getCell(c).address, column: title, message: 'Cột điểm bị trùng' });
      continue;
    }
    columns.push({ col: c, field, title });
  }
  if (!columns.length)
    throw new Error('Không tìm thấy cột điểm nào (TX1, TX2, Giữa kỳ, Cuối kỳ...)');

  const rows: ParsedRow[] = [];
  for (let r = headerRow + 1; r <= ws.rowCount; r++) {
    const row = ws.getRow(r);
    const code = cellText(row.getCell(codeCol)).toUpperCase();
    if (!code) continue; // dòng trống
    const values: ParsedRow['values'] = [];
    for (const { col, field } of columns) {
      const cell = row.getCell(col);
      const raw = cellText(cell);
      const p = parseScore(raw);
      if (!p.ok) {
        errors.push({ cell: cell.address, column: fieldLabel(field), message: p.error });
        continue;
      }
      values.push({ field, value: p.value, blank: raw === '' });
    }
    rows.push({ rowNumber: r, code, values });
  }
  return { headerRow, fields: columns.map((c) => c.field), rows, errors };
}

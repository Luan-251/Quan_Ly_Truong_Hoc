import ExcelJS from 'exceljs';
import type { GradeSheetView } from '@school/shared';
import {
  buildGradeWorkbook,
  fieldOfHeader,
  normalizeHeader,
  parseGradeWorkbook,
} from './grade-excel';

const view: GradeSheetView = {
  classId: 'c1',
  className: '11A3',
  subject: { id: 'hoa', code: 'HOA', name: 'Hóa học', shortName: 'Hóa', color: '#0f0' },
  semester: { id: 's1', name: 'Học kỳ I', schoolYearName: '2026–2027' },
  teacherName: 'Cô Trần Thu Hà',
  status: 'DRAFT',
  regularColumns: 3,
  lockedAt: null,
  updatedAt: null,
  rows: [
    {
      studentId: 'a',
      code: 'HS2025113',
      fullName: 'Nguyễn Minh Anh',
      avatarColor: '#000',
      regular: [8, null, 9.25],
      midterm: 8.5,
      final: null,
    },
  ],
};

/** Tạo file Excel tùy ý (mảng các dòng) */
async function sheetOf(rows: (string | number | null)[][]): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('S');
  rows.forEach((r) => ws.addRow(r));
  return Buffer.from(await wb.xlsx.writeBuffer());
}

describe('grade excel', () => {
  it('normalizes Vietnamese headers', () => {
    expect(normalizeHeader('Mã HS')).toBe('mahs');
    expect(fieldOfHeader('Giữa kỳ')).toEqual({ kind: 'midterm' });
    expect(fieldOfHeader('Cuoi ky')).toEqual({ kind: 'final' });
    expect(fieldOfHeader('ck')).toEqual({ kind: 'final' });
    expect(fieldOfHeader('TX 2')).toEqual({ kind: 'regular', index: 1 });
    expect(fieldOfHeader('Ghi chú')).toBeNull();
  });

  it('round-trips an exported workbook', async () => {
    const buf = await buildGradeWorkbook(view, false);
    const p = await parseGradeWorkbook(buf, 3);
    expect(p.headerRow).toBe(4);
    expect(p.errors).toEqual([]);
    expect(p.rows).toHaveLength(1);
    const vals = p.rows[0]!.values.map((v) => v.value);
    expect(vals).toEqual([8, null, 9.25, 8.5, null]);
  });

  it('finds the header anywhere in the first 20 rows, any column order, comma decimals', async () => {
    const buf = await sheetOf([
      ['Bảng điểm lớp 11A3'],
      [],
      ['CK', 'Ho ten', 'GK', 'Ma HS', 'TX1'],
      [null, 'Minh Anh', '8,5', 'HS2025113', 11],
    ]);
    const p = await parseGradeWorkbook(buf, 3);
    expect(p.headerRow).toBe(3);
    expect(p.rows[0]!.code).toBe('HS2025113');
    // TX1 = 11 → lỗi tại ô E4
    expect(p.errors).toEqual([{ cell: 'E4', column: 'TX1', message: '11 nằm ngoài thang 0–10' }]);
    expect(p.rows[0]!.values.find((v) => v.field.kind === 'midterm')?.value).toBe(8.5);
  });

  it('rejects files without a "Mã HS" column', async () => {
    const buf = await sheetOf([['Họ tên', 'TX1']]);
    await expect(parseGradeWorkbook(buf, 3)).rejects.toThrow('Mã HS');
  });
});

import { countInvalid, rowAverage, setCell, toPayloadRows, type EditRow } from './grid-utils';

const row = (over: Partial<EditRow> = {}): EditRow => ({
  studentId: 's1',
  code: 'HS1',
  fullName: 'Nguyễn Minh Anh',
  avatarColor: '#000',
  regular: ['8', '9', ''],
  midterm: '7,5',
  final: '',
  ...over,
});

describe('grade grid utils', () => {
  it('computes provisional average accepting comma decimals', () => {
    // (8 + 9 + 2 × 7.5) / (2 + 2) = 8
    expect(rowAverage(row())).toEqual({ value: 8, provisional: true });
  });

  it('counts invalid cells', () => {
    expect(countInvalid([row({ regular: ['11', 'abc', ''] })])).toBe(2);
    expect(countInvalid([row()])).toBe(0);
  });

  it('updates a cell immutably and builds the API payload', () => {
    const r = row();
    const r2 = setCell(r, { kind: 'regular', index: 2 }, '6,25');
    expect(r.regular[2]).toBe('');
    expect(toPayloadRows([r2])[0]).toEqual({
      studentId: 's1',
      regular: [8, 9, 6.25],
      midterm: 7.5,
      final: null,
    });
  });
});

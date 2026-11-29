import { toCsv } from './csv';

describe('toCsv', () => {
  it('adds BOM and escapes special characters', () => {
    const csv = toCsv([
      ['Mã', 'Tên'],
      ['HS1', 'Nguyễn "Bé", An'],
    ]);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.slice(1)).toBe('Mã,Tên\r\nHS1,"Nguyễn ""Bé"", An"');
  });
});

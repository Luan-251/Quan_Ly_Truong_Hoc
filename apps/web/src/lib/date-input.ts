/**
 * Tự thêm dấu "/" khi gõ ngày: "03122026" → "03/12/2026".
 * Mỗi phần (ngày, tháng, năm) tối đa 2 / 2 / 4 chữ số; gõ thừa thì tự tràn sang phần sau.
 * Người dùng gõ "/" thì chuyển sang phần tiếp theo (cho phép "3/12/2026").
 */
export function maskDmy(raw: string): string {
  const max = [2, 2, 4];
  const f = ['', '', ''];
  let i = 0;
  for (const ch of raw) {
    if (ch === '/') {
      if (f[i] && i < 2) i++;
      continue;
    }
    if (!/\d/.test(ch)) continue;
    if ((f[i] as string).length >= (max[i] as number)) {
      if (i < 2) i++;
      else continue;
    }
    f[i] += ch;
  }
  let out = f[0] as string;
  if (f[1] || i >= 1) out += `/${f[1]}`;
  if (f[2] || i >= 2) out += `/${f[2]}`;
  return out;
}

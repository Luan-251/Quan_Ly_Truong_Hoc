import { TIME_ZONE } from '@school/shared';

/*
 * Định dạng ngày giờ theo kiểu Việt Nam, múi giờ Asia/Ho_Chi_Minh.
 * Ngày luôn hiển thị dd/mm/yyyy.
 */

const dateFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const timeFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Date | chuỗi ISO → "dd/mm/yyyy" */
export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return dateFmt.format(d);
}

/** Date | chuỗi ISO → "dd/mm/yyyy HH:MM" */
export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return `${dateFmt.format(d)} ${timeFmt.format(d)}`;
}

/**
 * Đọc chuỗi người dùng gõ "dd/mm/yyyy" → Date (00:00 UTC), sai định dạng/ngày không tồn tại → null.
 * VD: "31/02/2026" → null
 */
export function parseDate(text: string): Date | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim());
  if (!m) return null;
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(year, month - 1, day));
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) {
    return null;
  }
  return d;
}

/** Định dạng tiền VNĐ: 884520 → "884.520 đ" */
export function formatMoney(n: number): string {
  return `${n.toLocaleString('vi-VN')} đ`;
}

/** Lấy 2 chữ cái viết tắt từ họ tên: "Nguyễn Minh Anh" → "MA" */
export function initials(fullName: string): string {
  const p = fullName.trim().split(/\s+/);
  return ((p.at(-2)?.[0] ?? '') + (p.at(-1)?.[0] ?? '')).toUpperCase();
}

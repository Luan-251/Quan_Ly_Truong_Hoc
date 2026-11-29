import { isDateKey } from '@school/shared';
import { z } from 'zod';

/** Tham số ngày dạng "yyyy-mm-dd" (kiểm tra cả ngày có thật). */
export const dateKeySchema = z
  .string()
  .refine(isDateKey, { message: 'Ngày phải có dạng yyyy-mm-dd và là ngày có thật' });

/** Khoảng ngày from–to, tối đa `maxDays` ngày. */
export function dateRangeSchema(maxDays = 62) {
  return z
    .object({ from: dateKeySchema, to: dateKeySchema })
    .refine((v) => v.from <= v.to, { message: 'Ngày bắt đầu phải trước ngày kết thúc' })
    .refine((v) => (Date.parse(v.to) - Date.parse(v.from)) / 86_400_000 < maxDays, {
      message: `Khoảng ngày tối đa ${maxDays} ngày`,
    });
}

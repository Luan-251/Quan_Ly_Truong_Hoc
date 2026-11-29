/** Ghép tên lớp CSS, bỏ qua giá trị rỗng/false. VD: cn('btn', active && 'on') */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

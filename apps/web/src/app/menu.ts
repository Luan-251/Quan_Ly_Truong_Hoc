import { MENUS, ROLE_LABELS, ROLE_PATH_PREFIX, type MenuItem, type Role } from '@school/shared';

/** Đường dẫn của một mục menu: /hs, /hs/thoi-khoa-bieu, ... */
export function menuPath(role: Role, key: string): string {
  const base = `/${ROLE_PATH_PREFIX[role]}`;
  return key === 'home' ? base : `${base}/${key}`;
}

/** Tìm mục menu theo key; trả về cả tên nhóm để dựng breadcrumb. */
export function findMenuItem(role: Role, key: string): { group: string; item: MenuItem } | null {
  for (const g of MENUS[role]) {
    const item = g.items.find((i) => i.key === key);
    if (item) return { group: g.title, item };
  }
  return null;
}

/** Breadcrumb dạng "Học sinh / Học tập / Thời khóa biểu" */
export function crumbOf(role: Role, key: string): string {
  const found = findMenuItem(role, key);
  if (!found) return ROLE_LABELS[role];
  const group = found.group
    ? ` / ${found.group.charAt(0)}${found.group.slice(1).toLowerCase()}`
    : '';
  return `${ROLE_LABELS[role]}${group} / ${found.item.label}`;
}

/** Tìm chức năng theo từ khóa (ô tìm kiếm trên thanh trên cùng). Không phân biệt dấu. */
export function searchMenu(role: Role, query: string): { group: string; item: MenuItem }[] {
  const q = normalize(query);
  if (!q) return [];
  return MENUS[role].flatMap((g) =>
    g.items
      .filter((i) => normalize(`${i.label} ${g.title}`).includes(q))
      .map((item) => ({ group: g.title, item })),
  );
}

/** Bỏ dấu tiếng Việt + chữ thường: "Thời khóa biểu" → "thoi khoa bieu" */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/** Giai đoạn sẽ làm trang (để hiện trên trang "đang xây dựng"). */
export const PHASE_OF_ROLE: Record<Role, number> = { STUDENT: 2, TEACHER: 3, ADMIN: 4 };

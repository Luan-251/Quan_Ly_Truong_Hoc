import { api } from './api-client';

/**
 * Tải file từ API (có gắn token) rồi lưu về máy.
 * Trình duyệt: tạo link tạm có thuộc tính download.
 * (App điện thoại Capacitor xử lý lưu file riêng — xem GĐ6.)
 */
export async function downloadFile(
  url: string,
  params: Record<string, string>,
  fallbackName: string,
) {
  const res = await api.get<Blob>(url, { params, responseType: 'blob' });
  const cd = String(res.headers['content-disposition'] ?? '');
  const name = /filename="?([^";]+)"?/.exec(cd)?.[1] ?? fallbackName;
  saveBlob(res.data, name);
}

export function saveBlob(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

import { Capacitor } from '@capacitor/core';
import { toast } from '@/components/ui';
import { api } from './api-client';

/**
 * Tải file từ API (có gắn token) rồi lưu về máy.
 * - Trình duyệt: tạo link tạm có thuộc tính download.
 * - App điện thoại (Capacitor): thẻ <a download> không dùng được trong WebView → ghi file vào bộ nhớ tạm
 *   của app rồi mở bảng "Chia sẻ" của hệ điều hành để người dùng lưu / mở bằng ứng dụng khác.
 */
export async function downloadFile(
  url: string,
  params: Record<string, string>,
  fallbackName: string,
) {
  const res = await api.get<Blob>(url, { params, responseType: 'blob' });
  const cd = String(res.headers['content-disposition'] ?? '');
  const name = /filename="?([^";]+)"?/.exec(cd)?.[1] ?? fallbackName;
  await saveBlob(res.data, name);
}

export async function saveBlob(blob: Blob, name: string) {
  if (Capacitor.isNativePlatform()) {
    try {
      await saveNative(blob, name);
    } catch (e) {
      // Người dùng đóng bảng chia sẻ cũng ném lỗi → không báo lỗi trong trường hợp đó
      if (!/cancel/i.test(String((e as Error)?.message ?? e))) {
        toast('Không lưu được file trên thiết bị này', 'error');
      }
    }
    return;
  }
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

/** Chuyển Blob → base64 (không kèm tiền tố data:). */
function toBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(r.error);
    r.onload = () => resolve(String(r.result).split(',')[1] ?? '');
    r.readAsDataURL(blob);
  });
}

async function saveNative(blob: Blob, name: string) {
  // Nạp theo yêu cầu: bản web thuần không phải tải mã plugin
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);
  const safeName = name.replace(/[\\/:*?"<>|]+/g, '_');
  const { uri } = await Filesystem.writeFile({
    path: safeName,
    data: await toBase64(blob),
    directory: Directory.Cache,
  });
  await Share.share({ title: safeName, url: uri, dialogTitle: 'Lưu hoặc mở file' });
}

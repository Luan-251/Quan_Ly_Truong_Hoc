import { beforeEach, describe, expect, it, vi } from 'vitest';

const isNative = vi.fn();
const writeFile = vi.fn();
const share = vi.fn();
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => isNative() } }));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: (a: unknown) => writeFile(a) },
  Directory: { Cache: 'CACHE' },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: (a: unknown) => share(a) } }));
vi.mock('@/components/ui', () => ({ toast: vi.fn() }));

import { saveBlob } from './download';

describe('saveBlob', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('trên app điện thoại: ghi file vào bộ nhớ tạm rồi mở bảng chia sẻ (tên file đã làm sạch)', async () => {
    isNative.mockReturnValue(true);
    writeFile.mockResolvedValue({ uri: 'file:///cache/a_b.csv' });
    await saveBlob(new Blob(['x,y']), 'a/b.csv');
    expect(writeFile).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'a_b.csv', directory: 'CACHE', data: expect.any(String) }),
    );
    expect(share).toHaveBeenCalledWith(expect.objectContaining({ url: 'file:///cache/a_b.csv' }));
  });

  it('trên trình duyệt: dùng thẻ <a download>, không gọi plugin', async () => {
    isNative.mockReturnValue(false);
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await saveBlob(new Blob(['x']), 'f.csv');
    expect(click).toHaveBeenCalled();
    expect(writeFile).not.toHaveBeenCalled();
  });
});

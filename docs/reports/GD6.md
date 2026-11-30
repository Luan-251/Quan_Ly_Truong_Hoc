# Báo cáo Giai đoạn 6 — App di động (Capacitor)

Ngày hoàn thành: 30/11/2026 · Nhánh: `main`

## Đã làm

- `apps/mobile`: Capacitor 8.6.3 (`capacitor.config.ts`, appId `vn.edu.saomai.truonghoc`, `androidScheme: https`),
  script `build-web.mjs` (build web với `VITE_API_URL` tuyệt đối kết thúc `/api` → sao chép vào `www`), các lệnh `sync` / `android` / `ios`.
- Đã thêm nền tảng Android và iOS (`cap add`); mã nền tảng được commit, thư mục build/Pods bị bỏ qua.
- Tải file trong app: `apps/web/src/lib/download.ts` ghi file vào bộ nhớ tạm (Filesystem) rồi mở bảng Chia sẻ (Share);
  trình duyệt vẫn dùng thẻ `<a download>`. Plugin nạp động nên bản web không nặng thêm. Có test cho cả hai nhánh.
- Rà mã web: không dùng `window.print`, `window.open`, clipboard; `window.confirm` được WebView của Capacitor hỗ trợ.
- Tài liệu: [docs/mobile.md](../mobile.md) (yêu cầu, CORS, build, ký bản phát hành, iOS, khác biệt so với web).

## Kết quả kiểm tra

- `pnpm lint` ✔ · `format:check` ✔ · `typecheck` (gồm `apps/mobile`) ✔ · `build` ✔
- `pnpm test`: shared 17 ✔ · web 28 ✔ · api 36 ✔ · `pnpm e2e` 8/8 ✔
- `build:web` với `VITE_API_URL` hợp lệ → `www` chứa địa chỉ API đã nhúng; thiếu / sai URL → script dừng kèm hướng dẫn.
- `cap add android` / `cap add ios` / đồng bộ plugin thành công.

## Không kiểm tra được

- **Chưa build thử APK**: máy này có JDK 21 nhưng chưa cài Android SDK / Android Studio (không tự cài vì là gói tải lớn ngoài dự án).
- **iOS**: chỉ build được trên macOS + Xcode.
- Chưa chạy app thật trên máy ảo / điện thoại, nên luồng tải file bằng bảng Chia sẻ mới được kiểm bằng test đơn vị (mô phỏng plugin).

## Quyết định đã tự chọn

Xem [PROGRESS.md](../PROGRESS.md) mục 6.x.

## Còn tồn

- Build + chạy thử trên Android/iOS thật; biểu tượng và màn hình khởi động riêng (xem mục cuối `docs/mobile.md`).
- Đăng ký token đẩy thông báo (push) chưa làm — nhắc nhở hiện chỉ xem trong app.

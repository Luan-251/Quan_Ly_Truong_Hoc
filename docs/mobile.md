# App điện thoại (Android / iOS) — Capacitor

`apps/mobile` bọc giao diện web (`apps/web`) đã build thành app Android/iOS. App **gọi API qua mạng**, không chứa máy chủ,
nên cần một API NestJS truy cập được từ điện thoại (HTTPS khi dùng thật).

## Yêu cầu

| Nền tảng | Cần cài                                                                                              |
| -------- | ---------------------------------------------------------------------------------------------------- |
| Chung    | Node 26, pnpm (đã `pnpm install` ở thư mục gốc)                                                      |
| Android  | JDK 21, [Android Studio](https://developer.android.com/studio) (kèm Android SDK 36), tùy chọn máy ảo |
| iOS      | **macOS** + Xcode 16+ + CocoaPods (không build được trên Windows/Linux)                              |

## 1. Cho phép app gọi API (CORS)

App chạy ở origin riêng, phải thêm vào `CORS_ORIGINS` trong `.env` của API rồi khởi động lại API:

```
CORS_ORIGINS=http://localhost:5173,https://localhost,capacitor://localhost
```

- `https://localhost` — Android (`androidScheme: 'https'` trong `capacitor.config.ts`)
- `capacitor://localhost` — iOS

## 2. Build web cho app và đồng bộ

Đặt `VITE_API_URL` là địa chỉ API **đầy đủ, kết thúc bằng `/api`** (script từ chối nếu thiếu / sai):

```powershell
$env:VITE_API_URL = "https://api.truong.example/api"
pnpm --filter @school/mobile sync        # build web + sao chép vào apps/mobile/www + cap sync
```

Thử trong mạng nội bộ: dùng IP máy chạy API, ví dụ `http://192.168.1.10:3000/api` (HTTP chỉ nên dùng để thử).
Android chặn HTTP thường theo mặc định từ Android 9; khi thử bằng HTTP hãy thêm vào `capacitor.config.ts`
`server: { androidScheme: 'https', cleartext: true }` (chỉ cho bản thử, **không** dùng cho bản phát hành).

## 3. Android

```powershell
pnpm --filter @school/mobile android     # sync rồi mở Android Studio
```

Trong Android Studio: chờ Gradle đồng bộ → chọn máy ảo / điện thoại (bật USB debugging) → **Run ▶**.
Dòng lệnh (cần `ANDROID_HOME` hoặc `apps/mobile/android/local.properties` có `sdk.dir=...`):

```powershell
cd apps/mobile/android
./gradlew assembleDebug                   # → app/build/outputs/apk/debug/app-debug.apk
```

**Bản phát hành**: Android Studio → _Build ▸ Generate Signed Bundle / APK_ → tạo keystore (giữ kín, **không commit**)
→ `.aab` để đăng Google Play. `appId` = `vn.edu.saomai.truonghoc` (đổi trong `capacitor.config.ts` nếu cần,
rồi chạy lại `cap sync`).

## 4. iOS (trên macOS)

```bash
pnpm --filter @school/mobile ios          # sync rồi mở Xcode
```

Trong Xcode: chọn target **App** → _Signing & Capabilities_ chọn Team (cần tài khoản Apple Developer để chạy trên máy thật
và đăng App Store) → chọn thiết bị / simulator → **Run ▶**.

## Khác biệt so với bản web

- **Tải file** (xuất Excel bảng điểm, file mẫu, CSV danh sách lớp / nhật ký): ghi vào bộ nhớ tạm của app rồi mở bảng
  _Chia sẻ_ của hệ điều hành để lưu / mở bằng ứng dụng khác (`apps/web/src/lib/download.ts`).
- **Nhập Excel**: chọn file bằng bộ chọn file của hệ điều hành (kéo-thả chỉ có trên máy tính).
- Phiên đăng nhập lưu trong bộ nhớ WebView (như `localStorage`); đăng xuất để xóa.

## Cập nhật app sau khi sửa web

Chạy lại bước 2 (`pnpm --filter @school/mobile sync`) rồi build lại trong Android Studio / Xcode.

## Biểu tượng & màn hình khởi động

Mặc định dùng biểu tượng Capacitor. Để đổi: tạo `apps/mobile/assets/icon.png` (1024×1024) và `splash.png` (2732×2732) rồi chạy
`pnpm dlx @capacitor/assets generate` trong `apps/mobile`.

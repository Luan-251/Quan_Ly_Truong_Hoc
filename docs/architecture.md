# Kiến trúc

## Tổng quan

```mermaid
flowchart LR
  subgraph Client
    W[Web React<br/>apps/web]
    M[App di động Capacitor<br/>apps/mobile]
  end
  W -- "HTTPS /api (JWT)" --> A[API NestJS<br/>apps/api]
  M -- "HTTPS /api (JWT)" --> A
  A -- Prisma --> D[(PostgreSQL 16)]
  S[packages/shared<br/>types · Zod · hằng số] -.dùng chung.-> W
  S -.dùng chung.-> A
```

- **Monorepo pnpm**: `apps/api`, `apps/web`, `packages/shared` và `apps/mobile` (Capacitor, bọc bản build của `apps/web`).
- **packages/shared** là nguồn sự thật cho: schema Zod (form ở web và kiểm tra dữ liệu ở API dùng _cùng một schema_), vai trò, menu theo vai trò, loại tiết + màu, giờ tiết mặc định, công thức tính điểm.
  - Web và test đọc thẳng mã nguồn TypeScript (alias trong `vite.config.ts`, `jest.config.js`).
  - API khi chạy thật dùng bản build `packages/shared/dist` (CommonJS) → các lệnh `pnpm dev`, `pnpm build`, `pnpm db:*` đều tự build shared trước.

## Backend (apps/api)

```
src/
  main.ts                 # tiền tố /api, helmet, CORS theo .env, Swagger /api/docs
  app.module.ts           # đăng ký guard/interceptor/filter toàn cục
  config/env.ts           # kiểm tra biến môi trường bằng Zod
  common/
    prisma/               # PrismaService (global)
    decorators/           # @Public, @Roles, @CurrentUser, @AllowPasswordChangePending, @SkipAudit
    guards/               # JwtAuthGuard, RolesGuard
    pipes/                # ZodValidationPipe
    filters/              # AllExceptionsFilter → { statusCode, message, errors? }
    interceptors/         # AuditInterceptor (ghi nhật ký mọi POST/PUT/PATCH/DELETE)
  modules/
    auth/ users/ audit-logs/                          # GĐ1
    students/ teachers/ classes/ subjects/            # hồ sơ, lớp, môn, phân công
    school-years/ timetable/ adjustments/ exams/      # năm học, TKB (resolver theo ngày), điều chỉnh lịch, lịch thi
    grades/ attendance/ homeroom/ fees/               # bảng điểm (+ Excel), chuyên cần, chủ nhiệm, học phí
    reminders/ messages/ surveys/ news/ dashboard/    # liên lạc, trang chủ theo vai trò
    profile-requests/                                 # yêu cầu cập nhật hồ sơ
```

Thứ tự xử lý một request:

1. `ThrottlerGuard` — giới hạn tần suất (chung 120/phút; đăng nhập `LOGIN_RATE_LIMIT`/phút).
2. `JwtAuthGuard` — kiểm tra access token (trừ route `@Public`). Nếu tài khoản **chưa đổi mật khẩu lần đầu** → chỉ cho các route `@AllowPasswordChangePending` (me, change-password, logout).
3. `RolesGuard` — kiểm tra `@Roles(...)`.
4. `ZodValidationPipe` — kiểm tra body/query.
5. Controller → Service → Prisma.
6. `AuditInterceptor` ghi nhật ký khi thành công; `AllExceptionsFilter` chuẩn hóa lỗi.

### Xác thực

- **Access token**: JWT HS256, sống `JWT_ACCESS_TTL` giây (mặc định 15 phút), payload `{ sub, role, username, mcp }`.
- **Refresh token**: chuỗi ngẫu nhiên 48 byte, DB chỉ lưu SHA‑256. Sống 1 ngày, hoặc 30 ngày nếu chọn “Ghi nhớ đăng nhập”.
  Mỗi lần refresh **xoay vòng**: token cũ bị thu hồi ngay, dùng lại sẽ bị từ chối.
- Đổi mật khẩu → thu hồi mọi refresh token (đăng xuất thiết bị khác), cấp cặp token mới.
- Sai mã / sai mật khẩu / sai vai trò đều trả cùng một thông báo, thời gian phản hồi như nhau.

### Phân quyền dữ liệu (áp dụng từ GĐ2)

- Học sinh chỉ đọc dữ liệu của chính mình (lọc theo `studentId` lấy từ token, không nhận từ client).
- Giáo viên chỉ thấy lớp có trong `TeachingAssignment` hoặc lớp chủ nhiệm.
- Chỉ quản trị sửa dữ liệu gốc. Mọi thay đổi đều vào `AuditLog`.

## Frontend (apps/web)

```
src/
  app/          # router, providers, guards, menu helpers, layouts (AuthLayout, AppLayout, Topbar, Sidebar)
  features/     # theo nghiệp vụ: auth, dashboard, ... (mỗi feature: api.ts, hooks.ts, components/, pages/, types.ts)
  components/ui # Button, Card, Modal, Select, Input, Tabs, Segmented, Toast, Badge, States, ThemeSwitch...
  lib/          # api-client (axios + tự refresh), session, theme, format ngày dd/mm/yyyy
  styles/       # theme.css (biến màu Tối/Sáng, họa tiết ca rô, màu loại tiết), index.css (Tailwind)
```

- **Dữ liệu từ server**: TanStack Query. **Trạng thái giao diện**: Zustand (phiên đăng nhập, theme, toast).
- **Form**: React Hook Form + `zodResolver(schema từ packages/shared)`.
- **Đường dẫn**: `/dang-nhap`, `/doi-mat-khau`, `/hs/*`, `/gv/*`, `/qt/*`. Vào khu vực sai vai trò → về trang chủ của mình.
- **Theme**: thuộc tính `data-theme` trên `<html>`, lưu `localStorage['saomai-ui']`, áp dụng trước khi React chạy (không nháy màu).
- **Tách gói**: mọi trang nghiệp vụ nạp bằng `React.lazy` (trong `app/router.tsx`); thư viện tách thành các gói `react`, `data`, `forms`, `vendor` (`vite.config.ts`).
- **Trợ năng**: `Modal` giữ focus + Esc + trả focus; liên kết “Bỏ qua tới nội dung chính”; màu chữ đạt tương phản ≥ 4.5 ở cả hai theme (nền nút chính dùng `--pri-btn`).
- **Responsive**: ≥1000px sidebar cố định; nhỏ hơn → menu trượt có lớp phủ. Chỉ dùng API web chuẩn để Capacitor bọc được.
- **Phiên**: “Ghi nhớ” → `localStorage`, không → `sessionStorage`. 401 → tự gọi `/auth/refresh` một lần rồi gửi lại request.

## Kiểm thử

| Loại                | Công cụ                                     | Chạy                                               |
| ------------------- | ------------------------------------------- | -------------------------------------------------- |
| Đơn vị shared / web | Vitest (+ Testing Library)                  | `pnpm test`                                        |
| Đơn vị API          | Jest                                        | `pnpm test`                                        |
| Đầu-cuối            | Playwright (`e2e/`, `playwright.config.ts`) | `pnpm e2e` — tự nạp lại dữ liệu mẫu, bật API + web |

CI (`.github/workflows/ci.yml`): job _Lint + Test + Build_, job _Migrate + seed_, job _E2E (Playwright)_ trên PostgreSQL 16.

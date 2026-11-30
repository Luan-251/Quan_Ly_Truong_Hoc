# Quản Lý Trường Học — Cổng thông tin THPT Sao Mai

Hệ thống quản lý trường THPT (web, sau này đóng gói thành app Android/iOS bằng Capacitor).
Giao diện chuẩn theo bản mẫu đã duyệt: [`docs/prototype/index.html`](docs/prototype/index.html) (mở bằng trình duyệt).

| Thư mục           | Nội dung                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------- |
| `apps/api`        | Backend NestJS + Prisma + PostgreSQL 16                                                      |
| `apps/web`        | Frontend React 18 + Vite + Tailwind                                                          |
| `packages/shared` | Kiểu dữ liệu, schema Zod, hằng số dùng chung                                                 |
| `docs/`           | [Kiến trúc](docs/architecture.md) · [API](docs/api.md) · [CSDL + sơ đồ ER](docs/database.md) |

## Trạng thái

- [x] **GĐ1** — Khung monorepo, công cụ chất lượng, CI, Docker, schema + seed, đăng nhập + phân quyền, layout + sidebar theo vai trò, theme Tối/Sáng
- [x] **GĐ2** — Trang Học sinh ([báo cáo](docs/reports/GD2.md))
- [x] **GĐ3** — Trang Giáo viên, nhập điểm + Excel ([báo cáo](docs/reports/GD3.md))
- [x] **GĐ4** — Trang Quản trị, điều chỉnh lịch ([báo cáo](docs/reports/GD4.md))
- [x] **GĐ5** — Hoàn thiện, e2e Playwright, tài liệu ([báo cáo](docs/reports/GD5.md))
- [x] **GĐ6** — App Android/iOS (Capacitor) — xem [docs/mobile.md](docs/mobile.md) ([báo cáo](docs/reports/GD6.md))

## Cần cài trước

- **Node.js 26** (`node -v`)
- **pnpm 12** (`pnpm -v`)
- **Git**
- **Docker Desktop** (phải đang chạy — biểu tượng cá voi ở khay hệ thống)

## Chạy lần đầu (PowerShell hoặc CMD)

```powershell
# 1. Lấy mã nguồn
git clone https://github.com/Luan-251/Quan_Ly_Truong_Hoc.git
cd Quan_Ly_Truong_Hoc

# 2. Cài thư viện
pnpm install

# 3. Tạo file cấu hình (sau đó mở .env, đổi JWT_ACCESS_SECRET thành chuỗi ngẫu nhiên)
copy .env.example .env
#    Tạo chuỗi ngẫu nhiên:
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"

# 4. Bật PostgreSQL (Docker), tạo bảng và nạp dữ liệu mẫu
pnpm db:up
pnpm db:reset

# 5. Chạy API + Web cùng lúc
pnpm dev
```

Mở:

- Web: <http://localhost:5173>
- API: <http://localhost:3000/api> — Swagger: <http://localhost:3000/api/docs>

Dừng: bấm `Ctrl + C` trong cửa sổ đang chạy `pnpm dev`; tắt CSDL: `pnpm db:down` (dữ liệu vẫn được giữ).

## Tài khoản mẫu

Mật khẩu của **mọi** tài khoản mẫu: **`saomai2026`** (chỉ dùng thử, không phải mật khẩu thật).

| Vai trò   | Mã đăng nhập | Người dùng                       |
| --------- | ------------ | -------------------------------- |
| Học sinh  | `HS2025113`  | Nguyễn Minh Anh — lớp 11A3       |
| Giáo viên | `GV0412`     | Trần Thu Hà — GVCN 11A3, dạy Hóa |
| Quản trị  | `admin.phuc` | Lê Hoàng Phúc                    |

Lần đầu đăng nhập hệ thống **bắt buộc đổi mật khẩu** (tối thiểu 8 ký tự, có chữ và số).
Muốn đưa mọi tài khoản về mật khẩu mẫu: chạy lại `pnpm db:seed`.

Ngoài ra seed còn tạo: năm học 2026–2027 (2 học kỳ, 9 tiết/ngày), 15 môn, 68 giáo viên, 36 lớp (10A1 → 12A12) kèm GVCN và
thời khóa biểu, ~1.400 học sinh. Lớp **11A3** có đủ: điểm HK1, nhắc nhở, sổ liên lạc, lịch thi, đổi tiết/dạy bù,
học phí, khảo sát. Mọi học sinh khác có mã dạng `HS2026xxx` (khối 10), `HS2025xxx` (khối 11), `HS2024xxx` (khối 12).

## Thử nhanh Giai đoạn 1

1. Đăng nhập `HS2025113` / `saomai2026` (vai trò Học sinh) → bị chuyển sang trang **Đổi mật khẩu lần đầu**.
2. Đổi mật khẩu → vào **Trang chủ** học sinh, sidebar đúng menu học sinh.
3. Bấm nút **Tối | Sáng** trên thanh trên cùng → đổi theme, tải lại trang vẫn giữ.
4. Thử gõ `/qt` trên thanh địa chỉ → bị đưa về `/hs` (sai vai trò).
5. Đăng xuất (menu tài khoản góc phải) → đăng nhập `admin.phuc` vai trò Quản trị → sidebar quản trị.
6. Thu nhỏ cửa sổ (hoặc F12 → chế độ điện thoại): sidebar thành menu trượt (nút ☷ góc trái).
7. Mở Swagger <http://localhost:3000/api/docs> → `POST /auth/login` → _Authorize_ → thử `GET /audit-logs` (chỉ quản trị gọi được).

## Thử nhanh Giai đoạn 2 (Học sinh)

Đăng nhập `HS2025113` rồi thử:

1. **Trang chủ**: số nhắc nhở chưa xem, số tiết / buổi thi trong tuần, biểu đồ kết quả (chọn HK1 2026–2027, HK2/HK1 2025–2026).
2. **Thời khóa biểu**: bấm ‹ › đến tuần 30/11 – 06/12/2026 → thấy Đổi tiết (Tin, T2 tiết 6), Đã dời (T4 tiết 6), Dạy bù (T6 tiết 7), KT 15 phút. Chuyển **Tháng** → bấm một ngày.
3. **Kết quả học tập**: chọn "Cả năm (2025 – 2026)".
4. **Chuyên cần** → _Gửi đơn xin nghỉ_ (gõ ngày dd/mm/yyyy hoặc chọn từ lịch).
5. **Sổ liên lạc**, **Nhắc nhở** (số đỏ trên menu giảm khi xem), **Khảo sát**, **Tin tức**, **Học phí** (_Thanh toán_ → _Tôi đã chuyển khoản_ → "Chờ đối soát").

## Thử nhanh Giai đoạn 3 (Giáo viên)

Đăng nhập `GV0412` (cô Trần Thu Hà) rồi thử:

1. **Nhập điểm** → chọn "Lớp 11A3 · Hóa học": gõ `11` vào một ô (viền đỏ), gõ `8,5` (hợp lệ, TB tự tính) → _Lưu nháp_.
2. **Nhập từ Excel** → _Tải file mẫu_ → mở file, điền điểm (thử một ô `11`) → kéo thả file vào hộp → xem màn
   **Kiểm tra trước khi nhập** → _Nhập N điểm_. Định dạng file: [docs/excel-format.md](docs/excel-format.md).
3. **Xuất Excel**: file có dòng tiêu đề cố định, ô điểm chỉ nhận 0–10, cột TB môn là công thức.
4. _Nộp & khóa điểm_ → bảng điểm chỉ xem, không sửa / không nhập Excel được nữa.
5. **Điểm danh** (chọn ngày, tiết), **Lớp chủ nhiệm** (duyệt đơn xin nghỉ, rèn luyện), **Gửi nhắc nhở** cho lớp 11A3 →
   đăng nhập `HS2025113` thấy nhắc nhở mới.

## Thử nhanh Giai đoạn 4 (Quản trị)

Đăng nhập `admin.phuc` rồi thử:

1. **Bảng điều khiển**: số liệu, điều chỉnh trong tuần, yêu cầu cập nhật hồ sơ chờ duyệt, hoạt động gần đây.
2. **Năm học & khóa học → Điều chỉnh lịch theo ngày**: chọn ngày (thử Chủ nhật → báo lỗi) → phạm vi → buổi →
   loại (VD _Rút ngắn còn 35 phút_) → lý do, người phụ trách → xem bảng giờ trước → sau → _Áp dụng_.
   Mở **Thời khóa biểu & buổi học** để thấy tiết đã đổi; _Xóa_ điều chỉnh → TKB trở lại như cũ.
3. **Thời khóa biểu & buổi học**: bấm một tiết → đổi trạng thái _Hủy_ / _Dạy bù_ / dời sang ô khác → _Lưu_; _Khôi phục gốc_.
4. **Hồ sơ học sinh** (thêm HS → nhận mật khẩu tạm), **Giáo viên** (phân công lớp), **Lớp & môn**, **Lịch thi**,
   **Thông báo & nhắc nhở**, **Tài khoản** (khóa / đặt lại mật khẩu), **Nhật ký hoạt động**, **Cấu hình** (mở khóa bảng điểm).

## Kiểm thử đầu-cuối (e2e)

Cần PostgreSQL đang chạy (`pnpm db:up`) và đã có `.env`. Lệnh sau tự nạp lại dữ liệu mẫu, bật API + web rồi chạy Playwright:

```powershell
pnpm exec playwright install chromium   # lần đầu
pnpm e2e                                # đặt E2E_SKIP_SEED=1 để không nạp lại dữ liệu
```

Bộ test gồm: đăng nhập / đổi mật khẩu lần đầu, học sinh xem TKB + điểm, giáo viên nhập điểm (lưu nháp, nộp & khóa), quản trị điều chỉnh lịch theo ngày.

## App điện thoại

`apps/mobile` (Capacitor) bọc giao diện web thành app Android/iOS. Hướng dẫn build: [docs/mobile.md](docs/mobile.md).

```powershell
$env:VITE_API_URL = "https://api.truong.example/api"
pnpm --filter @school/mobile sync
```

## Lệnh thường dùng

| Lệnh                            | Việc làm                                          |
| ------------------------------- | ------------------------------------------------- |
| `pnpm dev`                      | Chạy API + Web (tự tải lại khi sửa code)          |
| `pnpm dev:api` / `pnpm dev:web` | Chỉ chạy API / chỉ chạy Web                       |
| `pnpm lint` / `pnpm lint:fix`   | Kiểm tra / tự sửa lỗi ESLint                      |
| `pnpm format`                   | Định dạng code bằng Prettier                      |
| `pnpm typecheck`                | Kiểm tra kiểu TypeScript                          |
| `pnpm test`                     | Chạy test (Vitest cho web + shared, Jest cho api) |
| `pnpm build`                    | Build tất cả                                      |
| `pnpm db:up` / `pnpm db:down`   | Bật / tắt PostgreSQL                              |
| `pnpm db:migrate`               | Tạo migration sau khi sửa `schema.prisma`         |
| `pnpm db:seed`                  | Nạp lại dữ liệu mẫu                               |
| `pnpm db:reset`                 | Xóa sạch CSDL, migrate + seed lại                 |

## Chạy toàn bộ bằng Docker

```powershell
docker compose up -d --build
```

- Web: <http://localhost:8080> (nginx phục vụ web, chuyển `/api` sang container API)
- API tự chạy migration khi khởi động. Nạp dữ liệu mẫu lần đầu:

```powershell
pnpm db:seed
```

(Lệnh trên chạy từ máy Windows, kết nối CSDL qua cổng `5433` như trong `.env`.)

## Quy trình làm việc

- Commit theo **Conventional Commits**: `feat: ...`, `fix: ...`, `docs: ...`, `chore: ...` — Husky + commitlint kiểm tra tự động.
- Trước mỗi commit, Husky chạy **lint-staged** (ESLint + Prettier cho file đã sửa).
- GitHub Actions (`.github/workflows/ci.yml`) chạy lint + format + typecheck + test + build, và thử migrate + seed trên PostgreSQL 16 mỗi lần push.
- Code, tên biến, commit: tiếng Anh. Giao diện, dữ liệu mẫu, chú thích chỗ khó: tiếng Việt.

## Gặp lỗi thường gặp

| Lỗi                                             | Cách xử lý                                                                             |
| ----------------------------------------------- | -------------------------------------------------------------------------------------- |
| `failed to connect to the docker API`           | Mở Docker Desktop, đợi đến khi báo _Engine running_                                    |
| `Can't reach database server at localhost:5433` | Chạy `pnpm db:up`, kiểm tra `docker ps`                                                |
| `Biến môi trường không hợp lệ` khi chạy API     | Chưa tạo `.env` hoặc `JWT_ACCESS_SECRET` ngắn hơn 32 ký tự                             |
| Đăng nhập báo _gửi quá nhiều yêu cầu_ (429)     | Đợi 1 phút (giới hạn 5 lần/phút)                                                       |
| Cổng 5433/3000/5173 đã bị dùng                  | Đổi `POSTGRES_PORT` / `API_PORT` trong `.env`, hoặc tắt chương trình đang dùng cổng đó |

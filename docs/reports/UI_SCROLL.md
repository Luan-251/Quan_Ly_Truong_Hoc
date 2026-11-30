# Khung trang cố định — danh sách tự cuộn

## Nguyên tắc

- **≥ 768px (máy tính, tablet)**: `AppLayout` cao đúng bằng màn hình (`md:h-dvh`, `overflow-hidden`). Thanh trên và sidebar đứng yên
  (sidebar dài thì tự cuộn). Vùng nội dung (`main`) cao phần còn lại; **tài liệu (document) không bao giờ cuộn**.
- Trang danh sách: tiêu đề, thẻ số liệu, thanh lọc/tìm kiếm, phân trang đứng yên; **bảng / danh sách chiếm phần còn lại và tự cuộn bên trong**.
- **< 768px (điện thoại)**: cuộn cả trang như cũ; bảng rộng cuộn ngang trong khung, tối đa 70% chiều cao màn hình để tiêu đề bảng vẫn dính.

## Thành phần dùng chung (`apps/web/src/components/ui`)

| Thành phần            | Việc                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Card fill`           | Thẻ chiếm hết chiều cao còn lại (≥ 768px); tiêu đề đứng yên, phần thân co lại                                                                    |
| `Table`               | Là vùng cuộn: `thead` dính trên (sticky), **cột đầu dính bên trái** (`stickyFirst`, mặc định bật), `maxHeight` cho bảng nằm trong thẻ không fill |
| `ScrollArea` (`fill`) | Vùng cuộn cho danh sách tuỳ ý (hội thoại, thẻ tin tức, lịch…)                                                                                    |
| `FILL_GRID`           | Lưới 2 cột (danh sách + chi tiết) cao bằng phần còn lại                                                                                          |
| `Modal`               | Thân hộp thoại tự cuộn; tiêu đề và nút chân đứng yên (`max-h-[88dvh]`)                                                                           |
| CSS toàn cục          | Thanh cuộn mảnh (8px), màu `--line2` theo theme Tối / Sáng                                                                                       |

Bảng tự dựng (nhập điểm, điểm danh, lớp chủ nhiệm) dùng cùng quy tắc: `thead` dính, hai cột STT + Học sinh dính trái.
Lỗi đã sửa kèm theo: `<caption class="sr-only">` (position: absolute) làm tài liệu cuộn vì khung bảng thiếu `relative`.

## Trang đã chuyển sang "danh sách tự cuộn"

- **Quản trị**: Hồ sơ học sinh, Giáo viên, Lớp & môn (lưới lớp + bảng môn), Thời khóa biểu & buổi học (lưới + cột phải), Lịch thi,
  Thông báo & nhắc nhở (tab Tin tức), Tài khoản & phân quyền (tách 2 tab: Tài khoản / Phân quyền), Nhật ký hoạt động.
- **Giáo viên**: Nhập điểm, Điểm danh, Lớp chủ nhiệm (danh sách + đơn xin nghỉ), Lịch coi thi, Lịch dạy (tuần / tháng), Sổ liên lạc, Tin tức, Khảo sát.
- **Học sinh**: Thời khóa biểu (tuần / tháng), Kết quả học tập, Lịch thi, Học phí, Sổ liên lạc, Nhắc nhở (danh sách + chi tiết), Khảo sát, Tin tức.
- Trang chủ 3 vai trò: các bảng / danh sách dài trong thẻ có chiều cao tối đa và tự cuộn (`maxHeight`, `ScrollArea`).

## Còn cuộn trong vùng nội dung (không phải cuộn cả trang)

Trang gồm nhiều khối khác nhau, không có "một danh sách chính", nên không thể vừa 1366×768 mà không nén mất nội dung:
Trang chủ (3 vai trò, ~+260…+380px), Kết quả học tập (+135px), Hồ sơ giáo viên (+75px); Chuyên cần và Hồ sơ học sinh chỉ lệch +4px.
Ở các trang này vùng nội dung (`main`) cuộn, thanh trên và sidebar vẫn đứng yên, **tài liệu không cuộn**. Cần ép vừa khung thì phải
đổi bố cục (VD tách tab) — chưa làm vì đổi giao diện bản mẫu.

## Kiểm tra

- `e2e/zz-layout.spec.ts` (chạy trong `pnpm e2e`, 3 test): quét 11 trang × 3 vai trò ở **1920×1080, 1366×768, 768×1024, 390×844**:
  `document.scrollingElement.scrollHeight ≤ chiều cao cửa sổ` (3 khổ đầu) và không tràn ngang (cả 4 khổ), không có trang "đang xây dựng".
- `pnpm lint` ✔ · `format:check` ✔ · `typecheck` ✔ · `test` (web 28, api 36, shared 17) ✔ · `build` ✔ · `pnpm e2e` 11/11 ✔.
- Chụp màn hình tự soát (1366×768, theme Tối và Sáng): Hồ sơ học sinh, Nhập điểm, Điểm danh, Nhật ký hoạt động, Tài khoản —
  tiêu đề / bộ lọc đứng yên, bảng cuộn trong thẻ, thanh cuộn mảnh hợp theme.
- Chưa kiểm tra bằng mắt từng trang ở 1920×1080 và trên thiết bị thật (chỉ đo bằng số).

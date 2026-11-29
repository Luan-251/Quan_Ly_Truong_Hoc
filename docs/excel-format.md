# Định dạng file Excel bảng điểm

Dùng ở trang **Giáo viên → Nhập điểm** (nút _Nhập từ Excel_ / _Xuất Excel_ / _Tải file mẫu_).
Mã nguồn: `apps/api/src/modules/grades/grade-excel.ts` (thư viện `exceljs`).

## Bố cục

| Dòng      | Nội dung                                                          | Bắt buộc |
| --------- | ----------------------------------------------------------------- | -------- |
| 1–3       | Tiêu đề: tên trường, "BẢNG ĐIỂM MÔN … – LỚP …", học kỳ, giáo viên | Không    |
| tiêu đề   | Dòng tiêu đề cột, **phải có ô "Mã HS"**                           | **Có**   |
| tiếp theo | Mỗi học sinh một dòng                                             | —        |

- Ứng dụng đọc **trang tính (sheet) đầu tiên**.
- Dòng tiêu đề cột được **tự tìm trong 20 dòng đầu** (không cần đúng dòng 4). Mọi dòng phía trên bị bỏ qua.
- **Thứ tự cột tùy ý.** Các cột không nhận ra (STT, Họ và tên, TB môn, Ghi chú…) bị bỏ qua.

### Tên cột được nhận

So sánh không phân biệt hoa/thường, có dấu hay không dấu, bỏ qua khoảng trắng.

| Ý nghĩa            | Tên cột chấp nhận                                                 |
| ------------------ | ----------------------------------------------------------------- |
| Mã học sinh (khóa) | `Mã HS`, `Ma HS`, `Mã học sinh`                                   |
| Thường xuyên       | `TX1`, `TX2`, … (tối đa bằng số cột TX của bảng điểm, thường 3–4) |
| Giữa kỳ            | `Giữa kỳ`, `Giua ky`, `GK`                                        |
| Cuối kỳ            | `Cuối kỳ`, `Cuoi ky`, `CK`                                        |

Thiếu cột nào thì điểm của cột đó **giữ nguyên**.

## Quy tắc ô điểm

- Thang **0 – 10**, tối đa **2 chữ số thập phân**. Nhận cả dấu phẩy và dấu chấm (`8,5` = `8.5`).
- Ô **trống**: tùy lựa chọn khi nhập — _Giữ nguyên điểm đang có_ (mặc định) hoặc _Xóa điểm đang có_.
- Ghép học sinh theo **Mã HS** (không theo họ tên).

## Kiểm tra trước khi nhập

Sau khi chọn file, ứng dụng hiện màn hình _Kiểm tra trước khi nhập_ (chưa ghi gì vào CSDL):

- Số học sinh khớp mã, số điểm sẽ thay đổi.
- **Lỗi theo từng ô**, VD `D6 – TX1: 11 nằm ngoài thang 0–10` → ô lỗi bị bỏ qua.
- **Mã không thuộc lớp** → dòng bị bỏ qua. **Mã trùng** → chỉ lấy dòng xuất hiện đầu tiên.
- Học sinh của lớp không có trong file → giữ nguyên điểm.
- Bảng thay đổi **cũ → mới** từng học sinh.

Chỉ khi bấm **Nhập N điểm** điểm mới được ghi (máy chủ đọc lại file và kiểm tra lại toàn bộ).
Bảng điểm **đã nộp & khóa** thì không nhập được (máy chủ trả lỗi 409).

Giới hạn: chỉ file `.xlsx` (Excel 2007 trở lên; Google Sheets tải về dạng .xlsx), tối đa 2 MB.
File `.xls` cũ cần mở bằng Excel và _Lưu thành_ `.xlsx`.

## File xuất ra (Xuất Excel / Tải file mẫu)

- Dòng 1–3 tiêu đề, dòng 4 là tiêu đề cột: `STT | Mã HS | Họ và tên | TX1… | Giữa kỳ | Cuối kỳ | TB môn`.
- **Cố định** dòng tiêu đề cột và 3 cột đầu khi cuộn.
- Ô điểm có **Data Validation**: chỉ cho nhập số thập phân 0–10.
- Cột **TB môn** là công thức Excel theo Thông tư 22:
  `(ΣTX + 2·GK + 3·CK) / (số cột TX có điểm + 5)`; chưa có CK: `(ΣTX + 2·GK) / (số cột TX có điểm + 2)`.
- _File mẫu_ giống file xuất nhưng để trống các ô điểm (đã điền sẵn mã và tên học sinh của lớp).

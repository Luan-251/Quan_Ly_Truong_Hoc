# QUY TẮC SỐ 1

- Mỗi lần được gọi, làm liên tục hết việc này đến việc khác trong PROGRESS.md cho đến khi xong GĐ6.
- KHÔNG kết thúc lượt trả lời sau một việc nhỏ hay sau một giai đoạn. KHÔNG hỏi "có muốn tiếp tục không".
- Sau mỗi việc nhỏ: tick PROGRESS.md, ghi "Bước tiếp theo", commit + push, rồi làm việc kế tiếp ngay.
- Chỉ dừng khi: xong GĐ6 (viết TONG_KET.md), hoặc gặp việc cần tôi (đăng nhập, trả phí, xóa dữ liệu không khôi phục được).
- Không cần báo cáo chi tiết ra màn hình sau mỗi việc; báo cáo ghi trong docs/reports/.

# Chỉ dẫn chạy tự động GĐ2 → GĐ6 (nguyên văn)

Chế độ chạy tự động GĐ2 → GĐ6. Làm theo đúng quy trình sau, KHÔNG dừng lại chờ duyệt giữa các giai đoạn.

0. CHUẨN BỊ (chỉ làm 1 lần)

- Lưu nguyên văn toàn bộ chỉ dẫn này vào docs/AUTORUN.md.
- Tạo docs/PROGRESS.md gồm: giai đoạn hiện tại; checklist việc nhỏ của từng GĐ2–GĐ6 (tách từ mục 10 PROMPT.md, mỗi việc nhỏ làm xong trong khoảng 30–60 phút); mục "Quyết định đã tự chọn"; mục "Lỗi/việc còn tồn"; mục "Bước tiếp theo".
- Thêm vào GĐ2: dữ liệu điểm các học kỳ trước cho biểu đồ trang chủ học sinh.
- Commit + push.

1. VÒNG LẶP cho từng việc nhỏ

- Đọc docs/PROGRESS.md để biết việc tiếp theo.
- Làm việc đó, bám sát PROMPT.md và giao diện docs/prototype/index.html.
- Chạy lint + typecheck + test liên quan. Lỗi thì sửa đến khi đạt.
- Tick việc đó trong PROGRESS.md, ghi "Bước tiếp theo" thật cụ thể (file nào, làm gì).
- Commit (Conventional Commits) + push NGAY. Không để code chưa commit tồn lâu.

2. HẾT MỖI GIAI ĐOẠN

- Chạy đủ lint/format/typecheck/test/build, sửa đến khi đạt.
- Kiểm tra bằng trình duyệt thật các trang mới (3 vai trò, cả khổ điện thoại).
- Viết báo cáo giai đoạn vào docs/reports/GD<n>.md (đã làm, kết quả kiểm tra, quyết định, còn tồn).
- Commit + push, tắt các dev server đã mở, rồi chuyển NGAY sang giai đoạn kế tiếp.

3. QUY TẮC KHI CHẠY TỰ ĐỘNG

- Gặp lựa chọn: tự chọn phương án an toàn, phổ biến nhất, ghi lý do vào "Quyết định đã tự chọn". Không hỏi tôi.
- Chỉ dừng hẳn khi gặp việc KHÔNG thể tự làm: cần tôi đăng nhập, cần trả phí, hoặc thao tác xóa dữ liệu không khôi phục được. Khi đó ghi rõ vào PROGRESS.md rồi dừng.
- Một lỗi thử sửa 3 cách không được: ghi vào "Lỗi/việc còn tồn", bỏ qua, làm việc tiếp theo.
- Không commit .env hay bí mật. Giữ mọi quy tắc bảo mật trong PROMPT.md mục 9.
- Không nâng các thư viện lên bản major mới.

4. KẾT THÚC
   Xong GĐ6: viết docs/reports/TONG_KET.md (tổng kết, cách chạy, cách build app điện thoại, việc còn tồn), commit + push, rồi báo cho tôi.

Bắt đầu từ bước 0.

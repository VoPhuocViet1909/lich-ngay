# Lịch ngày bán hàng

App xếp lịch trong ngày cho một người vừa bán hàng vừa có việc riêng. Người dùng nhập việc và số phút, app tự xếp giờ, dời lịch khi có khách, đếm chuỗi thói quen, thống kê giờ đông khách.

## Đọc trước khi làm
- Tiến độ và việc tiếp theo: @TIEN-DO.md
- Yêu cầu và luật xếp lịch: `docs/yeu-cau.md` (đọc khi sửa cách xếp lịch hoặc thêm tính năng)

## Cấu trúc
- `engine.js`: xếp lịch và thống kê. Hàm thuần, không đụng tới giao diện. Hàm chính là `plan()`.
- `index.html`: giao diện, lưu trữ, đồng bộ.
- `tests/`: kiểm thử cho `engine.js`.

## Lệnh
- Chạy thử: `npm run dev`, mở http://localhost:5500
- Kiểm thử: `npm test`

## Công nghệ
- HTML, CSS, JavaScript thuần, không có bước build. Không tự ý thêm framework hay thư viện, hỏi trước.
- Dữ liệu hiện ở localStorage, khóa `lich-ngay-v1`. Kế hoạch: đồng bộ bằng Supabase, đưa web lên Cloudflare Pages.
- Hàm `connect()` và `flush()` trong `index.html` đang dùng `window.claude`, chỉ có tác dụng khi chạy trên claude.ai. Đây là chỗ sẽ thay bằng Supabase.

## Quy tắc
- Trả lời và viết chữ trên giao diện bằng tiếng Việt, câu ngắn, dễ hiểu.
- Ưu tiên điện thoại: chạy tốt ở màn hình rộng 360px, nút cao ít nhất 44px.
- Giờ lưu bằng số phút tính từ 0:00 (9:00 là 540). Ngày lưu dạng `YYYY-MM-DD` theo giờ máy, không dùng `toISOString()`.
- Không đổi khóa hoặc cấu trúc dữ liệu cũ nếu chưa có bước chuyển đổi, vì người dùng đang có dữ liệu thật.
- Chữ người dùng nhập phải qua `esc()` trước khi đưa vào HTML.
- Không đưa khóa bí mật (`service_role`, mật khẩu) vào code. Không commit file `.env` hay file sao lưu dữ liệu.

## Khi làm việc
1. Trước tính năng lớn: nêu kế hoạch ngắn, chờ đồng ý.
2. Sửa `engine.js` thì thêm kiểm thử và chạy `npm test`.
3. Xong mỗi việc: cập nhật `TIEN-DO.md`, rồi đề xuất nội dung commit.
4. Chỉ commit hoặc push khi được yêu cầu.

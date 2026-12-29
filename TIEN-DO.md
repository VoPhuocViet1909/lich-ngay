# Tiến độ

Cập nhật lần cuối: 29/12/2026

## Đang ở đâu
Bản một file đã chạy được, dữ liệu lưu trong trình duyệt. Chưa đưa lên mạng, chưa có đăng nhập.

## Việc tiếp theo
- [ ] Tạo repo GitHub, đẩy code lên
- [ ] Đưa lên Cloudflare Pages, mở thử trên điện thoại
- [ ] Tạo dự án Supabase, tạo bảng `docs` có bật RLS
- [ ] Đăng nhập
- [ ] Đồng bộ dữ liệu: thay `connect()` và `flush()`
- [ ] Chuyển dữ liệu từ app cũ sang (Xuất dữ liệu, rồi Nhập dữ liệu)

## Để sau
- [ ] Kéo thả để đổi giờ
- [ ] Thông báo nhắc giờ
- [ ] Cài lên màn hình chính, mở được khi mất mạng

## Đã xong
- [x] Tự xếp lịch theo việc, giờ bán hàng, giờ ăn, giờ ngủ, giờ bận
- [x] Có khách, việc đột xuất, dời phần còn lại của ngày
- [x] Lịch hẹn có thời gian đi lại
- [x] Sửa, xóa, ghi bù lượt khách
- [x] Chuỗi ngày, thống kê giờ đông khách, lời khuyên theo luật
- [x] Xuất và nhập dữ liệu
- [x] Tách phần xếp lịch ra `engine.js`, có kiểm thử

## Quyết định đã chốt
| Ngày | Quyết định | Lý do |
|---|---|---|
| 28/12/2026 | Xếp lịch bằng luật viết sẵn, không gọi AI | Miễn phí, chạy ngay trên máy |

## Đang tính, chưa chốt
- Giữ HTML thuần hay chuyển sang React + Vite
- Supabase cho dữ liệu, Cloudflare Pages cho web

## Lỗi đã biết
Chưa có.

## Nhật ký
### 29/12/2026
- Tạo dự án từ bản đang dùng.
- Sửa lỗi: dời hoặc bỏ phần thiếu của một việc rồi xếp lại thì mất luôn phần còn lại của việc đó. Thêm 2 bài kiểm thử.

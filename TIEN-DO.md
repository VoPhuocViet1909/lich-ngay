# Tiến độ

Cập nhật lần cuối: 29/12/2026

## Đang ở đâu
Bản React trong `frontend/` có đủ tính năng của bản một file, thêm đăng nhập và đồng bộ qua backend trong `backend/`. Chưa đưa lên mạng.

## Việc tiếp theo
- [x] Tạo repo GitHub, đẩy code lên
- [x] Bước 1: giao diện React
- [x] Bước 2: backend Spring Boot và database PostgreSQL, có đăng nhập
- [x] Bước 3: đồng bộ dữ liệu, báo khi hai máy cùng sửa một mục
- [ ] Bước 4: chuyển dữ liệu từ app cũ sang (Xuất dữ liệu, rồi Nhập dữ liệu)
- [ ] Bước 5: đưa lên Cloudflare Pages, Render, Neon, mở thử trên điện thoại

## Để sau
- [ ] Quên mật khẩu, đổi mật khẩu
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
| 29/12/2026 | React + Vite, một backend Spring Boot, PostgreSQL ở Neon | Frontend, backend và database đặt ở ba nơi khác nhau |
| 29/12/2026 | Xếp lịch vẫn chạy trong trình duyệt | Backend miễn phí có lúc ngủ, bấm “Có khách” phải có kết quả ngay |

## Lỗi đã biết
Chưa có.

## Nhật ký
### 29/12/2026
- Tạo dự án từ bản đang dùng.
- Dựng bản React trong `frontend/`, so với bản cũ bằng cùng dữ liệu giả thì cho kết quả giống nhau.
- Làm backend: đăng ký bằng mã mời, đăng nhập, lưu từng mục có số phiên bản. Kiểm thử với PostgreSQL 16.
- Nối giao diện với backend: đăng nhập, đồng bộ, hỏi khi hai máy cùng sửa một mục. Chạy thử với ba trình duyệt, tắt backend rồi bật lại.
- Chuẩn bị đưa lên mạng: thêm `render.yaml`, backend nhận nguyên chuỗi kết nối của Neon qua `DATABASE_URL`.
- Sửa lỗi: dời hoặc bỏ phần thiếu của một việc rồi xếp lại thì mất luôn phần còn lại của việc đó. Thêm 2 bài kiểm thử.

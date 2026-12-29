# Lịch ngày bán hàng

App xếp lịch trong ngày cho một người vừa bán hàng vừa có việc riêng. Người dùng nhập việc và số phút, app tự xếp giờ, dời lịch khi có khách, đếm chuỗi thói quen, thống kê giờ đông khách.

## Đọc trước khi làm
- Tiến độ và việc tiếp theo: @TIEN-DO.md
- Yêu cầu và luật xếp lịch: `docs/yeu-cau.md` (đọc khi sửa cách xếp lịch hoặc thêm tính năng)

## Cấu trúc
Đang chuyển sang React + backend. Bản mới nằm trong `frontend/`, bản cũ ở thư mục gốc vẫn dùng được cho đến khi thay xong.

Bản mới, `frontend/src/`:
- `engine.js`: luật xếp lịch, giống bản cũ, chỉ khác phần `export`. Sửa luật thì sửa cả hai file.
- `store.js`: dữ liệu, lưu trữ, hoàn tác. `actions.js`: việc xảy ra khi bấm nút.
- `syncCore.js`: luật đồng bộ và khi nào phải hỏi người dùng. `sync.js`: khi nào gửi, nhận, đăng nhập, đăng xuất. `api.js`: gọi backend. `Account.jsx`: giao diện tài khoản.
- `screens/`: 4 màn hình. `forms.jsx`: các biểu mẫu. `advice.js`: lời khuyên. `backup.js`: đọc và ghi file sao lưu.

Backend, `backend/`: xem `backend/README.md` (cách chạy, API, kiểm thử). Đổi bảng thì thêm file `V2__….sql` trong `db/migration`, không sửa file đã chạy.

Bản cũ:
- `engine.js`: xếp lịch và thống kê. Hàm thuần, không đụng tới giao diện. Hàm chính là `plan()`.
- `index.html`: giao diện, lưu trữ, đồng bộ.
- `tests/`: kiểm thử cho `engine.js`.

## Lệnh
- Bản mới: vào `frontend`, chạy `npm install` một lần, rồi `npm run dev`, mở http://localhost:5173
- Backend: vào `backend`, chạy `.\mvnw.cmd spring-boot:run`, địa chỉ http://localhost:8080
- Bản cũ: `npm run dev` ở thư mục gốc, mở http://localhost:5500
- Kiểm thử: `npm test` (ở thư mục gốc chạy cả hai bản)

## Công nghệ
- Frontend: React + Vite, JavaScript. Backend: một ứng dụng Spring Boot, Java 21, Maven. Database: PostgreSQL.
- Không tự ý thêm framework hay thư viện, hỏi trước.
- Dữ liệu hiện ở localStorage, khóa `lich-ngay-v1`. Chưa đăng nhập thì dữ liệu chỉ ở máy này. Đăng nhập rồi thì đồng bộ qua backend. Kế hoạch đưa lên mạng: frontend đặt ở Cloudflare Pages, backend ở Render, database ở Neon.
- Xếp lịch chạy trong trình duyệt, không chuyển sang backend. Mục chưa gửi lên máy chủ được ghi trong `dirty`, chỉ sửa dữ liệu qua `put()` và `del()` ở `store.js`.
- `render.yaml`: cấu hình để Render tạo backend. Mỗi lần `main` đổi, Render và Cloudflare tự đưa bản mới lên.
- Địa chỉ backend: `VITE_API_URL`. Chạy trên máy thì mặc định là http://localhost:8080. Bản dựng không có địa chỉ này thì ẩn phần tài khoản.

## Quy tắc
- Trả lời và viết chữ trên giao diện bằng tiếng Việt, câu ngắn, dễ hiểu.
- Ưu tiên điện thoại: chạy tốt ở màn hình rộng 360px, nút cao ít nhất 44px.
- Giờ lưu bằng số phút tính từ 0:00 (9:00 là 540). Ngày lưu dạng `YYYY-MM-DD` theo giờ máy, không dùng `toISOString()`.
- Không đổi khóa hoặc cấu trúc dữ liệu cũ nếu chưa có bước chuyển đổi, vì người dùng đang có dữ liệu thật.
- Bản React: không dùng `dangerouslySetInnerHTML`. Bản cũ: chữ người dùng nhập phải qua `esc()` trước khi đưa vào HTML.
- Không đưa khóa bí mật (`service_role`, mật khẩu) vào code. Không commit file `.env` hay file sao lưu dữ liệu.

## Khi làm việc
1. Trước tính năng lớn: nêu kế hoạch ngắn, chờ đồng ý.
2. Sửa `engine.js` thì thêm kiểm thử và chạy `npm test`.
3. Xong mỗi việc: cập nhật `TIEN-DO.md`, rồi đề xuất nội dung commit.
4. Chỉ commit hoặc push khi được yêu cầu.

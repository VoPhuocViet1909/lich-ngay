# Backend Lịch ngày

Một ứng dụng Spring Boot: tài khoản (`auth`) và lưu dữ liệu (`docs`). Luật xếp lịch nằm ở frontend.

## Chạy trên máy (Windows, PowerShell)

Cần JDK 21 trở lên. Không cần cài Maven.

1. Có một database PostgreSQL trống, ở Neon hoặc trên máy.
2. Chép file mẫu rồi điền giá trị thật: `Copy-Item .env.example .env`
   - Với Neon, `DB_URL` có dạng `jdbc:postgresql://TÊN-MÁY-CHỦ/TÊN-DATABASE?sslmode=require`. Tên và mật khẩu để ở `DB_USER`, `DB_PASSWORD`. Dùng địa chỉ kết nối trực tiếp (không có chữ `-pooler`).
   - Tạo `JWT_SECRET`: `$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)`
3. Chạy: `.\mvnw.cmd spring-boot:run`. Bảng được tạo tự động ở lần chạy đầu.
4. Mở http://localhost:8080/api/health, thấy `{"status":"ok"}` là được.

## Kiểm thử

`.\mvnw.cmd test`. Các bài gọi API cần thêm một database riêng để thử, vì chúng **xóa hết dữ liệu**. Đặt `TEST_DB_URL`, `TEST_DB_USER`, `TEST_DB_PASSWORD` trỏ tới database đó. Không đặt thì các bài này được bỏ qua.

## API

Trừ `health`, `register` và `login`, mọi lời gọi cần header `Authorization: Bearer <token>`. Token dùng được 30 ngày.

| Lời gọi | Gửi | Nhận |
|---|---|---|
| `GET /api/health` | | `{status}` |
| `POST /api/auth/register` | `{email, password, inviteCode}` | `{token, email, expiresAt}` |
| `POST /api/auth/login` | `{email, password}` | `{token, email, expiresAt}` |
| `GET /api/docs?since=N` | | `{rev, docs: [{key, data, version}]}`, chỉ các mục đổi sau `N`. `data` là `null` nếu mục đã xóa |
| `PUT /api/docs/{key}` | `{data, baseVersion}` | `{version}` |
| `DELETE /api/docs/{key}?baseVersion=N` | | `{version}` |

`baseVersion` là phiên bản máy gửi đã thấy, `0` nếu là mục mới. Nếu máy khác đã sửa thì trả về mã 409 kèm `current` là bản đang có trên máy chủ. Lỗi có dạng `{error, message}`.

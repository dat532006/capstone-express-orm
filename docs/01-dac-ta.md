# 01. Đặc tả yêu cầu: Capstone Express ORM (Pinterest)

> Trạng thái: **BẢN 3, ĐÃ DUYỆT** · 2026-12-26
> Nguồn: file Figma "Capstone express ORM (pinterest)", đọc đủ 8 trang.
> Tài liệu liên quan: [02-api-contract](02-api-contract.md) · [03-database](03-database.md) · [04-plan-task](04-plan-task.md)

## 1. Đề yêu cầu gì

Xây **API Back End** cho ứng dụng chia sẻ ảnh kiểu Pinterest bằng Express và một ORM. Front End không bắt buộc. Có thể dùng ERD của đề hoặc tự phân tích. Khuyến khích mở rộng tính năng.

### 1.1. API bắt buộc (14)

| Mã | Trang | Yêu cầu trong đề | Endpoint |
|---|---|---|---|
| R01 | Đăng ký | POST đăng ký | `POST /api/auth/register` |
| R02 | Đăng nhập | POST đăng nhập | `POST /api/auth/login` |
| R03 | Trang chủ | GET danh sách ảnh | `GET /api/images` |
| R04 | Trang chủ | GET tìm kiếm ảnh theo tên | `GET /api/images/search?ten_hinh=` |
| R05 | Chi tiết | GET thông tin ảnh và người tạo theo id ảnh | `GET /api/images/:hinh_id` |
| R06 | Chi tiết | GET bình luận theo id ảnh | `GET /api/images/:hinh_id/comments` |
| R07 | Chi tiết | GET đã lưu ảnh này chưa (nút Lưu) | `GET /api/images/:hinh_id/saved` |
| R08 | Chi tiết | POST bình luận của người dùng | `POST /api/images/:hinh_id/comments` |
| R09 | Quản lý ảnh | GET thông tin user | `GET /api/users/me` |
| R10 | Quản lý ảnh | GET ảnh đã lưu theo user id | `GET /api/users/me/saved-images` |
| R11 | Quản lý ảnh | GET ảnh đã tạo theo user id | `GET /api/users/me/created-images` |
| R12 | Quản lý ảnh | DELETE ảnh đã tạo theo id ảnh | `DELETE /api/images/:hinh_id` |
| R13 | Thêm ảnh | POST thêm một ảnh của user | `POST /api/images` |
| R14 | Sửa cá nhân | PUT thông tin cá nhân | `PUT /api/users/me` |

### 1.2. Yêu cầu chung

| Mã | Yêu cầu trong đề |
|---|---|
| N01 | Các API phải gắn token JWT |
| N02 | API lấy thông tin cá nhân của user nên lấy từ token |
| N03 | Export file JSON từ Postman, nộp chung với source |
| N04 | Đưa bài lên Git, nộp link **public** |

### 1.3. Đề xuất bổ sung (2)

| Mã | Endpoint | Lý do |
|---|---|---|
| E01 | `POST /api/images/:hinh_id/saved` | Đề có nút Lưu, có API kiểm tra đã lưu và danh sách đã lưu, nhưng **không có API nào ghi vào bảng `luu_anh`**. Thiếu nó thì R07 luôn là `false` và R10 luôn rỗng. |
| E02 | `DELETE /api/images/:hinh_id/saved` | Bỏ lưu, cặp với E01. |

## 2. Điểm đề chưa rõ và đề xuất

Mỗi dòng đều đã có phương án mặc định. **Bạn chỉ cần báo dòng nào muốn đổi.** Bốn dòng in đậm ảnh hưởng nhiều nhất.

| # | Vấn đề | Đề xuất | Phương án khác |
|---|---|---|---|
| **D1** | Đề ghi "theo user id", nhưng cũng ghi "nên lấy từ token" | Lấy user id từ token, đường dẫn `/users/me/...` | `/users/:id/...`, xem được trang của người khác |
| **D2** | Layout sửa hồ sơ có Giới thiệu, Trang web, Tên người dùng; layout thêm ảnh có Liên kết, Văn bản thay thế. ERD không có các cột này | **Đã chốt: giữ đúng ERD**, không thêm cột. Tên + Họ gộp vào `ho_ten` | Thêm cột theo layout |
| **D3** | ORM và database | **Đã chốt:** Prisma 7 + PostgreSQL 17 | MySQL (phương án ban đầu) |
| **D4** | "Các API phải gắn token": API xem ảnh có cần không? | Tất cả cần token, **trừ** đăng ký và đăng nhập | Mở công khai R03 đến R06 |
| D5 | ERD để `ngay_binh_luan`, `ngay_luu` kiểu `date` | Dùng `TIMESTAMP` để sắp xếp đúng khi nhiều bản ghi trong cùng ngày | Giữ `DATE` |
| D6 | Nơi lưu file ảnh | Ổ đĩa của server, thư mục `public/images` | Cloudinary (cần tài khoản) |
| D7 | Đề ghi file .jpg dưới 20MB | Nhận JPG, PNG, WEBP, tối đa 20MB, kiểm tra theo nội dung file (BR15) | Chỉ JPG |
| D8 | Xóa ảnh đang có bình luận hoặc lượt lưu | Xóa luôn các dữ liệu đó, rồi xóa file | Chặn xóa |
| D9 | Ngôn ngữ | JavaScript (ES Modules) | TypeScript |
| D10 | Tên trường JSON | Trùng tên cột ERD (`hinh_id`, `ten_hinh`) để không phải ánh xạ. Trường kỹ thuật dùng camelCase (`accessToken`, `pageSize`). URL dùng tiếng Anh | camelCase tiếng Anh |

## 3. Quy tắc nghiệp vụ

**Tài khoản**
- BR01. Email là duy nhất, được bỏ khoảng trắng đầu cuối và đổi về chữ thường ở **cả đăng ký và đăng nhập**, trước khi kiểm tra định dạng. PostgreSQL coi `A@x.vn` và `a@x.vn` là khác nhau, nên code (kể cả seed) phải tự làm bước này.
- BR02. Mật khẩu băm bằng bcrypt. Không API nào trả về `mat_khau`.
- BR03. Đăng nhập sai email hay sai mật khẩu đều trả cùng một thông báo, để không lộ email nào đã đăng ký.
- BR04. R14 không cho đổi email và mật khẩu, vì layout không có hai trường này.

**Ảnh**
- BR05. Chủ ảnh luôn là user trong token. Client có gửi `nguoi_dung_id` thì cũng bỏ qua.
- BR06. Chỉ chủ ảnh được xóa. Người khác nhận 403.
- BR07. Tên file do server sinh, không dùng tên gốc.
- BR08. Nếu tạo ảnh hoặc sửa hồ sơ thất bại sau khi đã upload, file vừa upload phải được xóa.
- BR15. Loại file xác định bằng các byte đầu của file, không tin `mimetype` hay đuôi file do client gửi. Đuôi file lưu trên server lấy theo loại đã xác định.
- BR09. Danh sách ảnh xếp mới nhất trước. ERD không có ngày tạo nên xếp theo `hinh_id` giảm dần.

**Tìm kiếm**
- BR10. Không phân biệt hoa thường và dấu: "meo" tìm ra "Mèo con", "dong ho" tìm ra "Đồng hồ". Dùng extension `unaccent`, đã thử đủ 134 chữ cái tiếng Việt có dấu.
- BR11. `%`, `_` và `\` được tìm như ký tự thường. So chuỗi bằng `strpos`, không dùng `LIKE`/`ILIKE`, nên không cần escape.
- BR12. Từ khóa luôn được truyền bằng tham số của `$queryRaw`, không nối chuỗi vào câu SQL.

**Bình luận và lưu ảnh**
- BR13. Bình luận không được rỗng sau khi bỏ khoảng trắng, tối đa 1000 ký tự.
- BR14. Lưu một ảnh đã lưu, hoặc bỏ lưu một ảnh chưa lưu, đều thành công và không tạo trùng, kể cả khi hai request đến cùng lúc.

**Giới hạn đã biết**
- BR16. Hai request đổi ảnh đại diện của cùng một user chạy đồng thời có thể để lại một file thừa, nhưng ảnh đang dùng không được mất (xem T13). Chấp nhận, vì hiếm và không ảnh hưởng dữ liệu.

## 4. Ngoài phạm vi

Front End, theo dõi người dùng, thông báo, tin nhắn, chia sẻ, nút "Hữu ích", bộ sưu tập, đổi hoặc quên mật khẩu, refresh token, phân quyền admin. Các mục này có trên layout hoặc hay gặp nhưng đề không yêu cầu API.

## 5. Công nghệ

| Phần | Chọn | Ghi chú |
|---|---|---|
| Runtime | Node.js 24 | Máy đang có 24.21.0 |
| Framework | Express 5 | Tự bắt lỗi từ hàm async |
| ORM | **Prisma 7.10.1, ghim đúng version** | `npm i prisma` hiện cài bản 8. Bản 8 hỗ trợ PostgreSQL chính thức nhưng mới ra và cách dùng khác; thiết kế này chỉ mới thử với bản 7 |
| Database | PostgreSQL 17 qua Docker Compose | Máy đã có Docker và image `postgres:17-alpine` |
| Xác thực | jsonwebtoken, bcryptjs | |
| Upload | multer | Kiểm tra thêm nội dung file (BR15) |
| Biến môi trường | Server: `node --env-file-if-exists=.env`. Prisma CLI: `process.loadEnvFile()` trong `prisma7.config.ts` | Không nạp trong thân `server.js`, vì các `import` chạy trước nên Prisma sẽ không thấy `DATABASE_URL` |
| Kiểm tra dữ liệu | zod | |
| Bảo mật HTTP | helmet, cors | |
| Test | `node:test`, bộ Postman | |

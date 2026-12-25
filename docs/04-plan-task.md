# 04. Plan task

> Trạng thái: **BẢN 3, ĐÃ DUYỆT**
> Mã R/E/N/BR/D tham chiếu [01-dac-ta](01-dac-ta.md).

## Tổng quan

| Giai đoạn | Task | Kết quả |
|---|---|---|
| 0. Thống nhất | T00 | Tài liệu được duyệt |
| 1. Nền tảng | T01 đến T05 | Server chạy, có database và dữ liệu mẫu |
| 2. Xác thực | T06, T07 | Đăng ký, đăng nhập, chặn request thiếu token |
| 3. Nghiệp vụ | T08 đến T14 | Đủ 14 API bắt buộc và 2 API bổ sung |
| 4. Kiểm thử và nộp | T15 đến T18 | Test, Postman JSON, README, link Git public |

Thứ tự phụ thuộc: T01 → T02 → T03 → T04 → T05 → T06 → T07 → T08, rồi T09 đến T14, cuối cùng T15 → T18.

## Cấu trúc thư mục

```
ORM/
├─ docs/                    tài liệu
├─ postman/                 file JSON export để nộp, ảnh mẫu cho request upload
├─ prisma/                  schema.prisma, migrations/, seed.js, seed-images/
├─ public/images/           ảnh upload (không commit)
├─ src/
│  ├─ common/               helper response, lỗi, phân trang, prisma client
│  ├─ middlewares/          auth, validate, upload, xử lý lỗi
│  ├─ modules/
│  │  ├─ auth/              mỗi module gồm router, controller, service, schema
│  │  ├─ images/
│  │  ├─ comments/
│  │  ├─ saved/
│  │  └─ users/
│  ├─ app.js                tạo app Express, không listen (để test import được)
│  └─ server.js             listen
├─ tests/
├─ docker-compose.yml
├─ prisma7.config.ts
├─ .env.example
└─ .env.test.example
```

Router khai báo đường dẫn, controller đọc request và trả response, service chứa nghiệp vụ và gọi Prisma.

## Giai đoạn 0. Thống nhất

**T00. Duyệt tài liệu**
- [x] Chốt D2 (giữ đúng ERD) và D3 (PostgreSQL)
- [x] Duyệt bản 3

## Giai đoạn 1. Nền tảng

**T01. Khởi tạo dự án**
- [x] `git init`, `.gitignore` (`node_modules`, `.env`, `.env.test`, `public/images/*`), `package.json` dạng ES Modules
- [x] Cài thư viện, ghim đúng version cho Prisma
- [x] `.env.example`: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `UPLOAD_DIR`. Chú thích `JWT_EXPIRES_IN` phải có đơn vị, vì `86400` bị hiểu là mili giây
- [x] `.env.test.example`: `DATABASE_URL` và `UPLOAD_DIR` riêng cho test
- Xong khi: `git status` không thấy `.env` và `node_modules`

**T02. PostgreSQL bằng Docker Compose**
- [x] `docker-compose.yml` với `postgres:17-alpine`, volume giữ dữ liệu, healthcheck, chỉ mở cổng cho máy local
- Xong khi: container báo healthy, khởi động lại không mất dữ liệu

**T03. Khung Express**
- [x] `app.js`, `server.js`, helmet, cors, phục vụ file tĩnh `/images`
- [x] Helper response, lớp lỗi, middleware 404 và xử lý lỗi đúng khuôn contract
- [x] Nạp `.env` bằng `--env-file-if-exists` trong script npm. `src/common/env.js` kiểm tra biến, thiếu hoặc sai thì dừng
- [x] Tạo thư mục upload khi khởi động nếu chưa có
- [x] helmet cho phép Front End ở origin khác tải ảnh (`Cross-Origin-Resource-Policy`)
- Xong khi: route lạ trả 404, JSON hỏng trả 400, JSON quá 100KB trả 413, đều đúng khuôn

**T04. Prisma schema và migration**
- [x] Chép schema và `prisma7.config.ts` từ [03-database](03-database.md), tạo migration đầu tiên có `unaccent`
- [x] Prisma client dùng chung một instance
- Xong khi: đủ 4 bảng, `migrate deploy` chạy được trên database trống, chạy lại `migrate dev` không báo lệch

**T05. Seed dữ liệu mẫu**
- [x] 3 user, 12 ảnh, bình luận, lượt lưu
- [x] Ảnh gốc tự tạo hoặc có giấy phép tự do, để ở `prisma/seed-images/`. Seed chép mỗi bản ghi một file riêng
- Xong khi: chạy được khi chưa có thư mục upload; chạy hai lần không lỗi, không nhân đôi dữ liệu; xóa bớt file rồi chạy lại thì file được bù; mở được mọi `duong_dan` của ảnh mẫu

## Giai đoạn 2. Xác thực

**T06. Đăng ký, đăng nhập** (R01, R02)
- [x] Middleware validate bằng zod, dùng cho mọi API sau. Dữ liệu đã kiểm tra để ở `res.locals`, vì Express 5 không cho gán lại `req.query`
- [x] Kiểu zod dùng chung: chuỗi (bỏ khoảng trắng, chặn NUL), id, `page`, `pageSize`. Số trong URL phải khớp `^\d+$` trước khi đổi sang số
- [x] Băm mật khẩu, ký JWT
- Xong khi: email trùng (kể cả khác hoa thường) trả 409; đăng nhập được với email viết hoa hoặc thừa dấu cách; họ tên toàn khoảng trắng, chuỗi có NUL, thiếu body đều trả 400; sai email và sai mật khẩu trả cùng thông báo; response không có `mat_khau`

**T07. Middleware xác thực và thông tin user** (N01, N02, R09)
- [x] Đọc `Authorization: Bearer`, chỉ chấp nhận HS256, gắn user vào request
- [x] `GET /users/me`, API đầu tiên cần token
- Xong khi: thiếu token, token sai, token hết hạn, user đã bị xóa đều trả 401

## Giai đoạn 3. Nghiệp vụ

**T08. Upload và thêm ảnh** (R13)
- [ ] Middleware multer đặt **sau** xác thực: 1 file, tối đa 20MB, tên file sinh ngẫu nhiên
- [ ] Kiểm tra các byte đầu của file (BR15)
- [ ] Đổi lỗi multer sang mã HTTP: `LIMIT_FILE_SIZE` thành 413, lỗi multer và multipart khác thành 400
- [ ] Xóa file khi dữ liệu sai hoặc ghi database lỗi (BR08)
- Xong khi: ảnh tạo xong mở được bằng `duong_dan`; file văn bản đổi đuôi `.jpg`, sai tên trường, gửi 2 file đều trả 400; gửi file không kèm token trả 401; mọi trường hợp lỗi không để lại file thừa

**T09. Danh sách và tìm kiếm ảnh** (R03, R04)
- [ ] Helper phân trang dùng chung
- [ ] Tìm bằng `$queryRaw`, `unaccent` và `strpos`
- Xong khi: "meo" ra "Mèo con", "dong ho" ra "Đồng hồ"; `page=0`, `pageSize=100` trả 400; tìm `%` hoặc `％` chỉ ra ảnh có ký tự `%` trong tên

**T10. Chi tiết ảnh** (R05)
- Xong khi: trả kèm người tạo, không lộ email; id `abc` và `99999999999` trả 400, id không tồn tại trả 404

**T11. Bình luận** (R06, R08)
- Xong khi: bình luận mới hiện đầu danh sách; lật hết các trang không lặp, không thiếu dòng dù trùng thời gian; nội dung toàn khoảng trắng trả 400

**T12. Lưu ảnh** (R07, E01, E02)
- [ ] E01 dùng `create` rồi bắt `P2002`, không dùng `upsert`
- Xong khi: 5 request lưu đồng thời đều trả 200 và chỉ có một bản ghi; bỏ lưu xong `da_luu` là `false`

**T13. Trang cá nhân** (R10, R11, R14)
- [ ] Chỉ xóa file mới khi lỗi xảy ra trước hoặc trong lúc ghi database
- [ ] Ghi database xong mới xóa file cũ. Xóa lỗi thì ghi log và vẫn trả 200
- Xong khi: file cũ đã mất thì PUT vẫn trả 200 và ảnh mới mở được; lật hết các trang ảnh đã lưu không lặp, không thiếu; hai user khác nhau thấy dữ liệu khác nhau; PUT gửi kèm `email` hoặc `mat_khau` không làm đổi hai trường này

**T14. Xóa ảnh** (R12)
- [ ] Xóa bản ghi trước, xóa file sau. Xóa file lỗi thì ghi log, không trả lỗi cho client
- Xong khi: người khác xóa nhận 403 và ảnh còn nguyên; chủ ảnh xóa thì hết bình luận, lượt lưu và file

## Giai đoạn 4. Kiểm thử và nộp

**T15. Test tự động**
- [ ] Script `test:migrate` tạo bảng cho database test, script `test` chạy các file lần lượt (`--test-concurrency=1`)
- [ ] Test tích hợp bằng `node:test`, dùng `.env.test` với database và thư mục upload riêng, phủ cả 16 API: một trường hợp đúng và các mã lỗi trong contract
- [ ] Test riêng: truy cập khi thiếu token, xóa ảnh người khác, dọn file thừa
- Xong khi: toàn bộ test qua, chạy lại nhiều lần vẫn qua

**T16. Postman** (N03)
- [ ] Collection chia thư mục theo trang trong đề, đặt tên kèm mã R/E
- [ ] Biến `baseUrl`, `accessToken`, `hinhId`; đăng nhập xong tự lưu token; có test cho từng request
- [ ] Email đăng ký sinh ngẫu nhiên để chạy lại được nhiều lần
- [ ] Thư mục "Thêm ảnh" đứng trước; R13 lưu `hinhId`, R12 chỉ xóa đúng ảnh đó và chạy cuối
- [ ] Ảnh mẫu để trong `postman/`, README hướng dẫn đặt working directory của Postman vào đây
- [ ] Export vào `postman/`, bỏ token thật trước khi lưu
- Xong khi: import vào Postman trống, đặt working directory, chạy cả collection hai lần liên tiếp đều qua

**T17. README và rà soát**
- [ ] README ghi đủ thứ tự: Docker → `npm install` → `.env` → `prisma generate` → `prisma migrate deploy` → `prisma db seed` → chạy server; kèm danh sách API
- [ ] Đối chiếu từng dòng R01 đến R14, N01 đến N04
- Xong khi: clone sang thư mục mới, chỉ làm theo README là chạy được và mở được ảnh mẫu

**T18. Đưa lên Git** (N04)
- [ ] Kiểm tra lịch sử commit không có `.env` hay bí mật
- [ ] Tạo repo public và push. **Bước này cần bạn xác nhận tên repo và tài khoản trước khi làm**
- Xong khi: mở link bằng trình duyệt chưa đăng nhập vẫn thấy source và file Postman

## Rủi ro

| Rủi ro | Cách xử lý |
|---|---|
| Lỡ nâng Prisma lên bản 8, cách dùng khác nên code lỗi | Ghim version, ghi chú trong README |
| Người chấm không có Docker | README hướng dẫn thêm cách dùng PostgreSQL cài sẵn hoặc dịch vụ miễn phí trên mạng, chỉ cần đổi `DATABASE_URL` |
| Người chấm tìm đúng chữ "theo user id" | README giải thích D1, dẫn lại yêu cầu "nên lấy từ token" của đề |
| Lộ bí mật vì repo public | `.env` trong `.gitignore`, rà lại ở T18 |

## Mở rộng sau khi xong (không nằm trong plan này)

Swagger, Cloudinary, refresh token, theo dõi người dùng, Front End React theo layout.

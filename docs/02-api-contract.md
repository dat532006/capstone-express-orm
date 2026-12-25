# 02. API Contract

> Trạng thái: **BẢN 3, ĐÃ DUYỆT**
> Sau khi duyệt, đổi contract thì phải sửa file này trước rồi mới sửa code.
> Mã R/E/N/BR/D tham chiếu [01-dac-ta](01-dac-ta.md).

## 1. Quy ước chung

- Base URL: `http://localhost:3000/api`
- Body là `application/json`, trừ hai API có upload (R13, R14) dùng `multipart/form-data`.
- Mọi API trừ R01, R02 cần header `Authorization: Bearer <accessToken>`.
- Tên trường: dữ liệu nghiệp vụ trùng tên cột ERD, trường kỹ thuật dùng camelCase.
- Mọi trường chữ, trừ `mat_khau`, được bỏ khoảng trắng đầu cuối trước khi kiểm tra. Chuỗi toàn khoảng trắng coi như rỗng. Chuỗi chứa ký tự NUL (`\u0000`) trả 400, vì PostgreSQL không lưu được.
- `:hinh_id` hợp lệ từ 1 đến 2147483647, ngoài khoảng này trả 400.
- Thời gian theo ISO 8601, múi giờ UTC.
- File ảnh xem tại `http://localhost:3000` + `duong_dan`. Đường dẫn file không cần token, vì thẻ `<img>` không gửi được header.

### Khuôn response

Thành công:

```json
{ "statusCode": 200, "message": "Lấy danh sách ảnh thành công", "data": {} }
```

Lỗi (`errors` chỉ có khi lỗi kiểm tra dữ liệu):

```json
{
  "statusCode": 400,
  "message": "Dữ liệu không hợp lệ",
  "errors": [{ "field": "email", "message": "Email không đúng định dạng" }]
}
```

### Phân trang

Query `page` (mặc định 1) và `pageSize` (mặc định 20, tối đa 50). `data` có dạng:

```json
{ "items": [], "pagination": { "page": 1, "pageSize": 20, "totalItems": 0, "totalPages": 0 } }
```

Trang vượt quá tổng số trả `items` rỗng, không báo lỗi. `page` hoặc `pageSize` không phải số nguyên, nhỏ hơn 1, hoặc `pageSize` lớn hơn 50 thì trả 400.

### Thứ tự kiểm tra

1. Token (401). Bước này phải chạy **trước** khi nhận file, để người không có token không ghi được gì vào server.
2. Dữ liệu và file (400, 413)
3. Ảnh có tồn tại không (404)
4. Quyền sở hữu (403)

Ngoại lệ: body JSON hỏng (400) hoặc quá lớn (413) bị từ chối ngay khi đọc, trước cả bước kiểm tra token.

### Mã lỗi

| Mã | Khi nào |
|---|---|
| 400 | Dữ liệu sai, id ngoài khoảng hợp lệ, JSON hỏng, thiếu body, thiếu file, sai loại file, sai tên trường file, gửi nhiều file, form multipart hỏng |
| 401 | Thiếu token, token sai hoặc hết hạn, user trong token không còn, sai email/mật khẩu |
| 403 | Xóa ảnh của người khác |
| 404 | Không có ảnh, không có route |
| 409 | Email đã tồn tại. Chỉ R01 trả mã này |
| 413 | File quá 20MB, hoặc body JSON quá 100KB |
| 500 | Lỗi server. Không trả chi tiết lỗi nội bộ |

401 áp dụng cho mọi API cần token nên không nhắc lại ở từng API bên dưới.

### Kiểu dữ liệu dùng chung

**NguoiDung** (hồ sơ của chính mình)

```json
{ "nguoi_dung_id": 1, "email": "an@example.com", "ho_ten": "Nguyễn An", "tuoi": 22, "anh_dai_dien": null }
```

**NguoiDungTomTat** (hiển thị cho người khác, không có email và tuổi)

```json
{ "nguoi_dung_id": 1, "ho_ten": "Nguyễn An", "anh_dai_dien": "/images/3f1c.jpg" }
```

**HinhAnh**

```json
{
  "hinh_id": 10,
  "ten_hinh": "Mèo con",
  "duong_dan": "/images/9a7e.jpg",
  "mo_ta": "Mèo nhà mình",
  "nguoi_dung": { "nguoi_dung_id": 1, "ho_ten": "Nguyễn An", "anh_dai_dien": null }
}
```

`mo_ta` có thể là `null`.

**BinhLuan**

```json
{
  "binh_luan_id": 5,
  "hinh_id": 10,
  "noi_dung": "Đẹp quá",
  "ngay_binh_luan": "2026-12-26T03:00:00.000Z",
  "nguoi_dung": { "nguoi_dung_id": 2, "ho_ten": "Trần Bình", "anh_dai_dien": null }
}
```

## 2. Xác thực

### R01. `POST /auth/register` (không cần token)

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `email` | string | bắt buộc, đúng định dạng, tối đa 255 |
| `mat_khau` | string | bắt buộc, ít nhất 6 ký tự, tối đa 72 byte (giới hạn của bcrypt) |
| `ho_ten` | string | bắt buộc, 1 đến 255 |
| `tuoi` | number | bắt buộc, số nguyên 1 đến 120 |

- **201**: `data` là NguoiDung. Không trả token, người dùng đăng nhập ở bước sau.
- **400** dữ liệu sai · **409** email đã tồn tại

### R02. `POST /auth/login` (không cần token)

Body: `email`, `mat_khau`, đều bắt buộc.

- **200**: `data` = `{ "accessToken": "<jwt>", "nguoi_dung": NguoiDung }`
- **400** thiếu trường · **401** "Email hoặc mật khẩu không đúng" cho cả hai trường hợp

JWT ký HS256, payload chỉ có `nguoi_dung_id`, hạn mặc định 1 ngày (`JWT_EXPIRES_IN`).

## 3. Ảnh

### R03. `GET /images`

Query phân trang. **200**: danh sách HinhAnh, mới nhất trước.

### R04. `GET /images/search?ten_hinh=meo`

`ten_hinh` bắt buộc, 1 đến 255 ký tự sau khi bỏ khoảng trắng. Có phân trang.

- **200**: danh sách HinhAnh có tên chứa từ khóa, không phân biệt hoa thường và dấu, mới nhất trước. Không có kết quả thì `items` rỗng.
- **400** thiếu từ khóa

Route này phải khai báo trước `/images/:hinh_id`.

### R05. `GET /images/:hinh_id`

**200**: HinhAnh kèm người tạo · **400** id sai · **404** không có ảnh

### R13. `POST /images` (`multipart/form-data`)

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `hinh_anh` | file | bắt buộc, đúng 1 file, JPG/PNG/WEBP theo nội dung thật của file, tối đa 20MB |
| `ten_hinh` | text | bắt buộc, 1 đến 255 |
| `mo_ta` | text | không bắt buộc, tối đa 1000. Không gửi hoặc gửi rỗng đều lưu thành `null` |

**201**: HinhAnh vừa tạo · **400** thiếu file, sai loại, sai dữ liệu · **413** quá 20MB

### R12. `DELETE /images/:hinh_id`

**200**: `data` = `{ "hinh_id": 10 }`. Xóa cả bình luận, lượt lưu và file.
**400** id sai · **403** không phải chủ ảnh · **404** không có ảnh

## 4. Bình luận

### R06. `GET /images/:hinh_id/comments`

Có phân trang. **200**: danh sách BinhLuan, xếp theo `ngay_binh_luan` rồi `binh_luan_id`, đều giảm dần. `totalItems` dùng cho dòng "3 nhận xét" trên layout.
**400** id sai · **404** không có ảnh

### R08. `POST /images/:hinh_id/comments`

Body: `noi_dung`, bắt buộc, 1 đến 1000 ký tự sau khi bỏ khoảng trắng.

**201**: BinhLuan vừa tạo · **400** nội dung sai · **404** không có ảnh

## 5. Lưu ảnh

### R07. `GET /images/:hinh_id/saved`

**200**: `data` = `{ "hinh_id": 10, "da_luu": true }`. Layout hiện "Đã lưu" nếu `true`, ngược lại hiện "Lưu".
**400** id sai · **404** không có ảnh

### E01. `POST /images/:hinh_id/saved`

Không có body. **200**: `{ "hinh_id": 10, "da_luu": true }`, kể cả khi đã lưu từ trước hoặc hai request đến cùng lúc.
**400** id sai · **404** không có ảnh

### E02. `DELETE /images/:hinh_id/saved`

**200**: `{ "hinh_id": 10, "da_luu": false }`, kể cả khi chưa lưu.
**400** id sai · **404** không có ảnh

## 6. Người dùng

User luôn lấy từ token.

### R09. `GET /users/me`

**200**: NguoiDung

### R10. `GET /users/me/saved-images`

Có phân trang. **200**: danh sách HinhAnh, mỗi phần tử thêm `ngay_luu`. Xếp theo `ngay_luu` rồi `hinh_id`, đều giảm dần.

### R11. `GET /users/me/created-images`

Có phân trang. **200**: danh sách HinhAnh, mới nhất trước.

### R14. `PUT /users/me` (`multipart/form-data`)

| Trường | Kiểu | Quy tắc |
|---|---|---|
| `ho_ten` | text | bắt buộc, 1 đến 255 |
| `tuoi` | text số | bắt buộc, số nguyên 1 đến 120 |
| `anh_dai_dien` | file | không bắt buộc, cùng quy tắc với R13. Không gửi thì giữ ảnh cũ |

**200**: NguoiDung sau khi sửa. Có ảnh mới thì xóa file ảnh đại diện cũ.
**400** dữ liệu sai · **413** quá 20MB

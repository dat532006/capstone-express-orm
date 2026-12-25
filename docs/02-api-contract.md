# 02. API Contract

Any change to the API must be made in this file first, then in the code. Codes such as R01, BR05 or D10 are defined in [01-requirements](01-requirements.md).

## 1. Conventions

- Base URL: `http://localhost:3000/api`
- Request bodies are `application/json`, except the two upload APIs (R13, R14), which use `multipart/form-data`.
- Every API except R01 and R02 needs the header `Authorization: Bearer <accessToken>`.
- Field names: business data uses the ERD column names, technical fields use camelCase.
- Every text field except `mat_khau` is trimmed before validation. A string with only spaces counts as empty. A string with a NUL character (`\u0000`) returns 400, because PostgreSQL cannot store it.
- `:hinh_id` must be between 1 and 2147483647. Anything else returns 400.
- Dates use ISO 8601 in UTC.
- Image files are served at `http://localhost:3000` + `duong_dan`. They need no token, because an `<img>` tag cannot send headers.
- The `message` texts returned by the API are in Vietnamese.

### Response format

Success:

```json
{ "statusCode": 200, "message": "Lấy danh sách ảnh thành công", "data": {} }
```

Error (`errors` is only present for validation errors):

```json
{
  "statusCode": 400,
  "message": "Dữ liệu không hợp lệ",
  "errors": [{ "field": "email", "message": "Email không đúng định dạng" }]
}
```

### Pagination

Query parameters: `page` (default 1) and `pageSize` (default 20, maximum 50). `data` looks like this:

```json
{ "items": [], "pagination": { "page": 1, "pageSize": 20, "totalItems": 0, "totalPages": 0 } }
```

A page past the end returns an empty `items`, not an error. A `page` or `pageSize` that is not an integer or is below 1, or a `pageSize` above 50, returns 400.

### Order of checks

1. Token (401). This must run **before** the file is received, so a client without a token cannot write anything to the server.
2. Data and file (400, 413)
3. Whether the image exists (404)
4. Ownership (403)

Exception: a malformed (400) or oversized (413) JSON body is rejected while it is being read, before the token check.

### Error codes

| Code | When |
|---|---|
| 400 | Invalid data, id out of range, malformed JSON, missing body, missing file, wrong file type, wrong file field name, more than one file, malformed multipart form |
| 401 | Missing, invalid or expired token, the user in the token no longer exists, wrong email or password |
| 403 | Deleting another user's image |
| 404 | Image or route not found |
| 409 | Email already exists. Only R01 returns this code |
| 413 | File over 20MB, or JSON body over 100KB |
| 500 | Server error. Internal details are not returned |

401 applies to every API that needs a token, so it is not repeated below.

### Shared data types

**NguoiDung** (the user's own profile)

```json
{ "nguoi_dung_id": 1, "email": "an@example.com", "ho_ten": "Nguyễn An", "tuoi": 22, "anh_dai_dien": null }
```

**NguoiDungTomTat** (shown to other users, without email and age)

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

`mo_ta` can be `null`.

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

## 2. Authentication

### R01. `POST /auth/register` (no token)

| Field | Type | Rules |
|---|---|---|
| `email` | string | required, valid format, at most 255 characters |
| `mat_khau` | string | required, at least 6 characters, at most 72 bytes (bcrypt limit) |
| `ho_ten` | string | required, 1 to 255 characters |
| `tuoi` | number | required, integer from 1 to 120 |

- **201**: `data` is a NguoiDung. No token is returned; the user logs in next.
- **400** invalid data · **409** email already exists

### R02. `POST /auth/login` (no token)

Body: `email` and `mat_khau`, both required.

- **200**: `data` = `{ "accessToken": "<jwt>", "nguoi_dung": NguoiDung }`
- **400** invalid data · **401** "Email hoặc mật khẩu không đúng" (wrong email or password) in both cases

The JWT is signed with HS256. Its payload only holds `nguoi_dung_id`, and it expires after 1 day by default (`JWT_EXPIRES_IN`).

## 3. Images

### R03. `GET /images`

Paginated. **200**: list of HinhAnh, newest first.

### R04. `GET /images/search?ten_hinh=meo`

`ten_hinh` is required, 1 to 255 characters after trimming. Paginated.

- **200**: list of HinhAnh whose name contains the keyword, ignoring case and accents, newest first. `items` is empty when nothing matches.
- **400** missing keyword

This route must be declared before `/images/:hinh_id`.

### R05. `GET /images/:hinh_id`

**200**: HinhAnh with its creator · **400** invalid id · **404** image not found

### R13. `POST /images` (`multipart/form-data`)

| Field | Type | Rules |
|---|---|---|
| `hinh_anh` | file | required, exactly 1 file, JPG/PNG/WEBP by actual content, at most 20MB |
| `ten_hinh` | text | required, 1 to 255 characters |
| `mo_ta` | text | optional, at most 1000 characters. Missing or empty is stored as `null` |

**201**: the new HinhAnh · **400** missing file, wrong type or invalid data · **413** over 20MB

### R12. `DELETE /images/:hinh_id`

**200**: `data` = `{ "hinh_id": 10 }`. Comments, saves and the file are deleted too.
**400** invalid id · **403** not the owner · **404** image not found

## 4. Comments

### R06. `GET /images/:hinh_id/comments`

Paginated. **200**: list of BinhLuan, sorted by `ngay_binh_luan` then `binh_luan_id`, both descending. `totalItems` is the comment count shown in the layout.
**400** invalid id · **404** image not found

### R08. `POST /images/:hinh_id/comments`

Body: `noi_dung`, required, 1 to 1000 characters after trimming.

**201**: the new BinhLuan · **400** invalid content · **404** image not found

## 5. Saved images

### R07. `GET /images/:hinh_id/saved`

**200**: `data` = `{ "hinh_id": 10, "da_luu": true }`. The layout shows "Đã lưu" (Saved) when `true`, otherwise "Lưu" (Save).
**400** invalid id · **404** image not found

### E01. `POST /images/:hinh_id/saved`

No body. **200**: `{ "hinh_id": 10, "da_luu": true }`, even if the image was already saved or two requests arrive at the same time.
**400** invalid id · **404** image not found

### E02. `DELETE /images/:hinh_id/saved`

**200**: `{ "hinh_id": 10, "da_luu": false }`, even if the image was not saved.
**400** invalid id · **404** image not found

## 6. Users

The user is always taken from the token.

### R09. `GET /users/me`

**200**: NguoiDung

### R10. `GET /users/me/saved-images`

Paginated. **200**: list of HinhAnh, each with an extra `ngay_luu`. Sorted by `ngay_luu` then `hinh_id`, both descending.

### R11. `GET /users/me/created-images`

Paginated. **200**: list of HinhAnh, newest first.

### R14. `PUT /users/me` (`multipart/form-data`)

| Field | Type | Rules |
|---|---|---|
| `ho_ten` | text | required, 1 to 255 characters |
| `tuoi` | numeric text | required, integer from 1 to 120 |
| `anh_dai_dien` | file | optional, same rules as R13. The current avatar is kept when no file is sent |

**200**: the updated NguoiDung. The old avatar file is deleted when a new one is uploaded.
**400** invalid data · **413** over 20MB

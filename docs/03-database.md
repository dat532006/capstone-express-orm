# 03. Thiết kế database

> Trạng thái: **BẢN 3, ĐÃ DUYỆT**
> Schema bên dưới đã qua `prisma validate` (7.10.1) và chạy thử trên PostgreSQL 17: tạo bảng, xóa cascade, tìm tiếng Việt, phân trang, lưu ảnh đồng thời, migrate và seed.

## 1. Quan hệ

```mermaid
erDiagram
    nguoi_dung ||--o{ hinh_anh : "tạo"
    nguoi_dung ||--o{ binh_luan : "viết"
    hinh_anh ||--o{ binh_luan : "có"
    nguoi_dung ||--o{ luu_anh : "lưu"
    hinh_anh ||--o{ luu_anh : "được lưu"
```

`binh_luan` và `luu_anh` là hai bảng trung gian của quan hệ N-N giữa `nguoi_dung` và `hinh_anh`. Một người bình luận được nhiều lần trên một ảnh (khóa riêng `binh_luan_id`), nhưng chỉ lưu một ảnh một lần (khóa chính ghép).

## 2. Khác gì so với ERD của đề

Đủ 4 bảng, tên bảng và tên cột giữ nguyên. Chỉ thêm ràng buộc và đổi kiểu ngày:

| Thay đổi | Lý do |
|---|---|
| `email` là UNIQUE | Đăng nhập bằng email. PostgreSQL phân biệt hoa thường nên code phải đổi về chữ thường trước (BR01) |
| `ngay_binh_luan`, `ngay_luu`: `date` thành `TIMESTAMP(3)`, mặc định là giờ hiện tại | Xếp đúng thứ tự trong cùng ngày (D5) |
| `mo_ta`, `noi_dung` là `VARCHAR(1000)` | Giới hạn độ dài ngay ở database, khớp contract |
| `anh_dai_dien`, `mo_ta` được NULL | Đăng ký chưa có ảnh đại diện, mô tả không bắt buộc |
| `ON DELETE CASCADE` ở các khóa ngoại | Xóa ảnh thì xóa bình luận và lượt lưu (D8) |
| Index trên các khóa ngoại | Truy vấn theo ảnh và theo user |

## 3. Prisma schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
}

model nguoi_dung {
  nguoi_dung_id Int         @id @default(autoincrement())
  email         String      @unique @db.VarChar(255)
  mat_khau      String      @db.VarChar(255)
  ho_ten        String      @db.VarChar(255)
  tuoi          Int
  anh_dai_dien  String?     @db.VarChar(255)
  hinh_anh      hinh_anh[]
  binh_luan     binh_luan[]
  luu_anh       luu_anh[]
}

model hinh_anh {
  hinh_id       Int         @id @default(autoincrement())
  ten_hinh      String      @db.VarChar(255)
  duong_dan     String      @db.VarChar(255)
  mo_ta         String?     @db.VarChar(1000)
  nguoi_dung_id Int
  nguoi_dung    nguoi_dung  @relation(fields: [nguoi_dung_id], references: [nguoi_dung_id], onDelete: Cascade)
  binh_luan     binh_luan[]
  luu_anh       luu_anh[]

  @@index([nguoi_dung_id])
}

model binh_luan {
  binh_luan_id   Int        @id @default(autoincrement())
  nguoi_dung_id  Int
  hinh_id        Int
  ngay_binh_luan DateTime   @default(now())
  noi_dung       String     @db.VarChar(1000)
  nguoi_dung     nguoi_dung @relation(fields: [nguoi_dung_id], references: [nguoi_dung_id], onDelete: Cascade)
  hinh_anh       hinh_anh   @relation(fields: [hinh_id], references: [hinh_id], onDelete: Cascade)

  @@index([hinh_id, ngay_binh_luan])
  @@index([nguoi_dung_id])
}

model luu_anh {
  nguoi_dung_id Int
  hinh_id       Int
  ngay_luu      DateTime   @default(now())
  nguoi_dung    nguoi_dung @relation(fields: [nguoi_dung_id], references: [nguoi_dung_id], onDelete: Cascade)
  hinh_anh      hinh_anh   @relation(fields: [hinh_id], references: [hinh_id], onDelete: Cascade)

  @@id([nguoi_dung_id, hinh_id])
  @@index([hinh_id])
}
```

## 4. Lưu ý khi làm

- Ghim đúng version, không dùng `latest`:

```powershell
npm install prisma@7.10.1 @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 --save-exact
```

- Prisma 7 bắt buộc có driver adapter. PostgreSQL dùng `@prisma/adapter-pg`.
- URL kết nối nằm trong `prisma7.config.ts`, không nằm trong `schema.prisma`. Prisma 7 không tự nạp `.env` nên file này phải tự nạp. Nội dung đã chạy thử:

```ts
import { existsSync } from "node:fs";
import { defineConfig, env } from "prisma/config";

if (existsSync(".env")) process.loadEnvFile();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node prisma/seed.js" },
  datasource: { url: env("DATABASE_URL") },
});
```

- Prisma không tự sinh client khi `npm install`. Thứ tự cài đặt cho máy mới: `npm install` → tạo `.env` từ `.env.example` → `npx prisma generate` → `npx prisma migrate deploy` → `npx prisma db seed`.
- Migration đầu tiên tạo bằng `npx prisma migrate dev --name init --create-only`, thêm dòng dưới vào đầu file SQL, rồi chạy `npx prisma migrate dev`:

```sql
CREATE EXTENSION IF NOT EXISTS unaccent;
```
- Dùng generator `prisma-client-js` để chạy với JavaScript thuần. Generator mới `prisma-client` sinh code TypeScript.
- User do Docker Compose tạo có đủ quyền chạy `migrate dev`, không cần cấp thêm.
- Mã lỗi Prisma xử lý **theo từng API**, không gộp chung ở middleware:

| Mã | Ở đâu | Kết quả |
|---|---|---|
| `P2002` | R01 | 409, email đã tồn tại |
| `P2002` | E01 | 200, ảnh đã được lưu từ trước |
| `P2003` | R08, E01 | 404, không có ảnh |
| `P2025` | R12 | 404, ảnh vừa bị request khác xóa |

- E01 dùng `create` rồi bắt `P2002`. **Không dùng `upsert`**: thử 5 request đồng thời thì khoảng 3/4 bị lỗi, còn cách này thành công 100/100.

### Tìm kiếm (R04)

Prisma không hỗ trợ sẵn `unaccent`, nên dùng `$queryRaw` để lấy id của một trang và tổng số, sau đó dùng `findMany` lấy đủ dữ liệu theo các id đó:

```js
const ids = await prisma.$queryRaw`
  SELECT hinh_id FROM hinh_anh
  WHERE strpos(lower(unaccent(ten_hinh)), lower(unaccent(${tuKhoa}))) > 0
  ORDER BY hinh_id DESC LIMIT ${take} OFFSET ${skip}`;

const [{ total }] = await prisma.$queryRaw`
  SELECT COUNT(*)::int AS total FROM hinh_anh
  WHERE strpos(lower(unaccent(ten_hinh)), lower(unaccent(${tuKhoa}))) > 0`;
```

`findMany` phải có `orderBy: { hinh_id: "desc" }` để giữ đúng thứ tự.

Không dùng `ILIKE`: `unaccent` đổi `％` (kiểu full-width) thành `%` sau khi đã escape, nên tìm `％` sẽ ra mọi ảnh.

## 5. Dữ liệu mẫu

3 người dùng, 12 ảnh, vài bình luận và lượt lưu, đủ để thử phân trang và tìm kiếm. Ảnh gốc nằm ở `prisma/seed-images/` và được commit. Seed chép ra `public/images`, **mỗi bản ghi một file riêng**, để xóa ảnh này không làm hỏng ảnh khác. Seed tự tạo thư mục theo `UPLOAD_DIR`. Phần ghi database nằm trong một transaction và bỏ qua nếu đã có user mẫu; phần chép file luôn chạy để bù file còn thiếu. Mật khẩu mẫu ghi trong file seed, chỉ dùng ở máy local.

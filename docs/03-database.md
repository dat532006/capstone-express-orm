# 03. Database Design

## 1. Relationships

```mermaid
erDiagram
    nguoi_dung ||--o{ hinh_anh : "creates"
    nguoi_dung ||--o{ binh_luan : "writes"
    hinh_anh ||--o{ binh_luan : "has"
    nguoi_dung ||--o{ luu_anh : "saves"
    hinh_anh ||--o{ luu_anh : "is saved in"
```

| Table | Meaning |
|---|---|
| `nguoi_dung` | Users |
| `hinh_anh` | Images |
| `binh_luan` | Comments |
| `luu_anh` | Saved images |

`binh_luan` and `luu_anh` are the join tables of the many-to-many relationships between `nguoi_dung` and `hinh_anh`. A user can comment on an image many times (separate key `binh_luan_id`) but can save it only once (composite primary key).

## 2. Differences from the ERD in the assignment

All 4 tables keep their table and column names. Only constraints were added and the date types changed:

| Change | Reason |
|---|---|
| `email` is UNIQUE | Users log in by email. PostgreSQL is case-sensitive, so the code lowercases emails first (BR01) |
| `ngay_binh_luan`, `ngay_luu`: `date` became `TIMESTAMP(3)`, defaulting to the current time | Rows from the same day sort correctly (D5) |
| `mo_ta`, `noi_dung` are `VARCHAR(1000)` | The length limit is enforced in the database and matches the contract |
| `anh_dai_dien`, `mo_ta` are nullable | New users have no avatar, and the description is optional |
| `ON DELETE CASCADE` on foreign keys | Deleting an image deletes its comments and saves (D8) |
| Indexes on foreign keys | Queries filter by image and by user |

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

## 4. Implementation notes

- Pin the exact versions, do not use `latest`:

```powershell
npm install prisma@7.10.1 @prisma/client@7.10.1 @prisma/adapter-pg@7.10.1 --save-exact
```

- Prisma 7 requires a driver adapter. PostgreSQL uses `@prisma/adapter-pg`.
- The connection URL lives in `prisma7.config.ts`, not in `schema.prisma`. Prisma 7 does not load `.env` by itself, so this file loads it:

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

- Prisma does not generate the client during `npm install`. Setup order on a new machine: `npm install` → create `.env` from `.env.example` → `npx prisma generate` → `npx prisma migrate deploy` → `npx prisma db seed`.
- The first migration was created with `npx prisma migrate dev --name init --create-only`, with this line added at the top of the SQL file before running `npx prisma migrate dev`:

```sql
CREATE EXTENSION IF NOT EXISTS unaccent;
```

- The `prisma-client-js` generator works with plain JavaScript. The newer `prisma-client` generator outputs TypeScript.
- The user created by Docker Compose has enough privileges for `migrate dev`.
- Prisma error codes are handled **per API**, not in a shared middleware:

| Code | Where | Result |
|---|---|---|
| `P2002` | R01 | 409, email already exists |
| `P2002` | E01 | 200, image was already saved |
| `P2003` | R08, E01 | 404, image not found |
| `P2025` | R12 | 404, image was just deleted by another request |

- E01 uses `create` and catches `P2002`. **Do not use `upsert`**: with 5 simultaneous requests about 3 in 4 failed, while this approach succeeded 100 out of 100 times.

### Search (R04)

Prisma has no built-in support for `unaccent`, so `$queryRaw` fetches the ids of one page and the total count, then `findMany` loads the full rows for those ids:

```js
const ids = await prisma.$queryRaw`
  SELECT hinh_id FROM hinh_anh
  WHERE strpos(lower(unaccent(ten_hinh)), lower(unaccent(${keyword}))) > 0
  ORDER BY hinh_id DESC LIMIT ${take} OFFSET ${skip}`;

const [{ total }] = await prisma.$queryRaw`
  SELECT COUNT(*)::int AS total FROM hinh_anh
  WHERE strpos(lower(unaccent(ten_hinh)), lower(unaccent(${keyword}))) > 0`;
```

`findMany` must use `orderBy: { hinh_id: "desc" }` to keep the order.

Do not use `ILIKE`: `unaccent` turns the full-width `％` into `%` after escaping, so searching for `％` would match every image.

## 5. Sample data

3 users, 12 images, and a few comments and saves, enough to try pagination and search. The original images are committed in `prisma/seed-images/`. The seed copies them to the upload folder, **one file per row**, so deleting one image does not break another.

The seed creates the `UPLOAD_DIR` folder itself. Database writes run in one transaction and are skipped when the sample users already exist. The copy step always runs, to restore missing files. The sample password is in the seed file and is for local use only.

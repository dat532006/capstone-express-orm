# 04. Task Plan

Codes such as R01, BR05 or D10 are defined in [01-requirements](01-requirements.md).

## Overview

| Phase | Tasks | Result |
|---|---|---|
| 0. Design | T00 | Requirements, contract and schema agreed |
| 1. Foundation | T01 to T05 | Server runs with a database and sample data |
| 2. Authentication | T06, T07 | Register, login, requests without a token are rejected |
| 3. Features | T08 to T14 | All 14 required APIs and 2 additional APIs |
| 4. Testing and submission | T15 to T18 | Tests, Postman JSON, README, public Git link |

Dependencies: T01 → T02 → T03 → T04 → T05 → T06 → T07 → T08, then T09 to T14, and finally T15 → T18.

## Folder structure

```
ORM/
├─ docs/                    documentation
├─ postman/                 exported JSON file, sample image for upload requests
├─ prisma/                  schema.prisma, migrations/, seed.js, seed-images/
├─ public/images/           uploaded images (not committed)
├─ src/
│  ├─ common/               response, error, pagination helpers, prisma client
│  ├─ middlewares/          auth, validation, upload, error handling
│  ├─ modules/
│  │  ├─ auth/              each module has a router, controller, service, schema
│  │  ├─ images/
│  │  ├─ comments/
│  │  ├─ saved/
│  │  └─ users/
│  ├─ app.js                creates the Express app without listening (so tests can import it)
│  └─ server.js             starts listening
├─ tests/
├─ docker-compose.yml
├─ prisma7.config.ts
├─ .env.example
└─ .env.test.example
```

Routers declare paths, controllers read requests and send responses, and services hold the business logic and call Prisma.

## Phase 0. Design

**T00. Agree on the design**
- [x] Choose D2 (follow the ERD) and D3 (PostgreSQL)
- [x] Agree on the requirements, contract and schema

## Phase 1. Foundation

**T01. Project setup**
- [x] `git init`, `.gitignore` (`node_modules`, `.env`, `.env.test`, `public/images/*`), `package.json` with ES Modules
- [x] Install packages, pin the Prisma version
- [x] `.env.example`: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN=1d`, `UPLOAD_DIR`. Note that `JWT_EXPIRES_IN` needs a unit, because `86400` is read as milliseconds
- [x] `.env.test.example`: separate `DATABASE_URL` and `UPLOAD_DIR` for tests
- Done when: `git status` does not show `.env` or `node_modules`

**T02. PostgreSQL with Docker Compose**
- [x] `docker-compose.yml` with `postgres:17-alpine`, a data volume, a health check, and a port open to the local machine only
- Done when: the container is healthy and keeps its data after a restart

**T03. Express skeleton**
- [x] `app.js`, `server.js`, helmet, cors, static files at `/images`
- [x] Response helpers, error class, 404 and error middlewares that follow the contract
- [x] Load `.env` with `--env-file-if-exists` in the npm scripts. `src/common/env.js` validates the variables and stops the server if any is missing or invalid
- [x] Create the upload folder on startup if it does not exist
- [x] Let a Front End on another origin load images (`Cross-Origin-Resource-Policy`)
- Done when: an unknown route returns 404, malformed JSON returns 400 and JSON over 100KB returns 413, all in the contract format

**T04. Prisma schema and migration**
- [x] Copy the schema and `prisma7.config.ts` from [03-database](03-database.md), create the first migration with `unaccent`
- [x] Share a single Prisma client instance
- Done when: all 4 tables exist, `migrate deploy` works on an empty database, and running `migrate dev` again reports no drift

**T05. Sample data**
- [x] 3 users, 12 images, comments and saves
- [x] Original or freely licensed images in `prisma/seed-images/`. The seed copies one file per row
- Done when: it works without an existing upload folder; running it twice causes no errors or duplicates; running it again restores deleted files; every sample `duong_dan` opens

## Phase 2. Authentication

**T06. Register and login** (R01, R02)
- [x] Validation middleware with zod, reused by all later APIs. Validated data goes to `res.locals`, because Express 5 does not allow reassigning `req.query`
- [x] Shared zod types: text (trimmed, NUL rejected), id, `page`, `pageSize`. Numbers in URLs must match `^\d+$` before conversion
- [x] Hash passwords, sign JWTs
- Done when: a duplicate email (even with different case) returns 409; login works with uppercase letters or extra spaces in the email; a blank name, a string with NUL and a missing body return 400; a wrong email and a wrong password return the same message; no response contains `mat_khau`

**T07. Authentication middleware and user profile** (N01, N02, R09)
- [x] Read `Authorization: Bearer`, accept HS256 only, attach the user to the request
- [x] `GET /users/me`, the first API that needs a token
- Done when: a missing, invalid or expired token, or a token of a deleted user, returns 401

## Phase 3. Features

**T08. Upload and create image** (R13)
- [x] Multer middleware placed **after** authentication: 1 file, at most 20MB, random file name
- [x] Check the first bytes of the file (BR15)
- [x] Map multer errors to HTTP codes: `LIMIT_FILE_SIZE` to 413, other multer and multipart errors to 400
- [x] Remove the file when the data is invalid or the database write fails (BR08)
- Done when: a new image opens at its `duong_dan`; a text file renamed to `.jpg`, a wrong field name and 2 files all return 400; a file without a token returns 401; no failed request leaves a file behind

**T09. List and search images** (R03, R04)
- [x] Shared pagination helper
- [x] Search with `$queryRaw`, `unaccent` and `strpos`
- Done when: "meo" finds "Mèo con" and "dong ho" finds "Đồng hồ"; `page=0` and `pageSize=100` return 400; searching `%` or `％` only finds images with `%` in the name

**T10. Image detail** (R05)
- Done when: the creator is included without the email; ids `abc` and `99999999999` return 400, and an unknown id returns 404

**T11. Comments** (R06, R08)
- Done when: a new comment appears first; going through all pages shows every row exactly once, even with equal timestamps; content with only spaces returns 400

**T12. Saved images** (R07, E01, E02)
- [x] E01 uses `create` and catches `P2002` instead of `upsert`
- Done when: 5 simultaneous save requests all return 200 and leave a single row; `da_luu` is `false` after unsaving

**T13. Profile page** (R10, R11, R14)
- [x] Remove the new file only when the error happens before or during the database write
- [x] Delete the old file only after the database write. If that fails, log it and still return 200
- Done when: PUT returns 200 and the new avatar opens even if the old file is already gone; going through all pages of saved images shows each one exactly once; two users see different data; sending `email` or `mat_khau` in PUT does not change them

**T14. Delete image** (R12)
- [x] Delete the row first, then the file. If deleting the file fails, log it and do not return an error
- Done when: another user gets 403 and the image is untouched; after the owner deletes it, its comments, saves and file are gone

## Phase 4. Testing and submission

**T15. Automated tests**
- [x] The `test:migrate` script creates the tables in the test database, and the `test` script runs files one at a time (`--test-concurrency=1`)
- [x] Integration tests with `node:test`, using `.env.test` with a separate database and upload folder, covering all 16 APIs: one success case and the error codes in the contract
- [x] Dedicated tests for missing tokens, deleting another user's image and leftover files
- Done when: all tests pass, and keep passing when run repeatedly

**T16. Postman** (N03)
- [x] Collection grouped by the pages in the assignment, with R/E codes in the request names
- [x] Variables `baseUrl`, `accessToken`, `hinhId`; login saves the token automatically; every request has tests
- [x] Random email for registration, so the collection can be run many times
- [x] The "Add image" folder comes first; R13 saves `hinhId`, and R12 deletes only that image and runs last
- [x] Keep the sample image in `postman/`, and explain in the README how to set it as Postman's working directory
- [x] Export to `postman/` after removing real tokens
- Done when: after importing into an empty Postman and setting the working directory, the whole collection passes twice in a row

**T17. README and final check**
- [x] The README lists the full setup order: Docker → `npm install` → `.env` → `prisma generate` → `prisma migrate deploy` → `prisma db seed` → start the server; plus the list of APIs
- [x] Check every line from R01 to R14 and N01 to N04
- Done when: a fresh clone works by following only the README, and the sample images open

**T18. Publish to Git** (N04)
- [x] Create the public repository and push the code
- [x] Check that no commit contains `.env` or secrets
- Done when: the source code and the Postman file are visible in a browser that is not logged in

## Phase 5. Front End (optional)

**T19. React app in `frontend/`**
- [x] Log in, register, log out, and return to the requested page after logging in
- [x] Home, search, image detail, add image, image management and edit profile, using all 16 APIs
- [x] Show field errors from the API, an expired session, and an unreachable server
- [x] Usable on phone and desktop screens
- Done when: every page works in a browser against the real API

## Risks

| Risk | Mitigation |
|---|---|
| Upgrading Prisma to version 8 by accident breaks the code | Pin the version and note it in the README |
| The grader does not have Docker | The README explains how to use an installed PostgreSQL or a free hosted service by changing `DATABASE_URL` |
| The grader looks for the literal "by user id" | The README explains D1 and quotes the assignment's "should take it from the token" |
| Secrets leak through the public repository | `.env` is in `.gitignore`, checked again in T18 |

## Possible extensions (not part of this plan)

Swagger, Cloudinary, refresh tokens, following users.

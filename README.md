# Capstone Express ORM - Pinterest API

Back End API for a Pinterest-style image sharing app: register, log in, upload and search images, comment, and save images. A React Front End that uses the API is in [`frontend/`](#front-end).

**Built with:** Node.js, Express 5, Prisma 7, PostgreSQL 17, JWT, Multer, Zod. Front End: React 19, React Router, Vite.

## Live demo

- Website: <https://capstone-express-orm-alpha.vercel.app>
- Video (90 seconds, Vietnamese captions): <https://youtu.be/aFA5gXbV8WA>
- API: `https://capstone-express-orm-zwmx.onrender.com/api`

Log in with a [sample account](#sample-accounts). The API runs on a free server that sleeps when nobody uses it, so the first request can take about one minute. Uploaded images are lost when that server restarts.

## Requirements

- Node.js 24 (recommended) or 22.12+. Node.js 23 is not supported by Prisma 7
- Docker Desktop, or your own PostgreSQL 13+ (see [Without Docker](#without-docker))

## Getting started

Run these commands in the project folder. They work in PowerShell, macOS and Linux terminals.

```sh
# 1. Create the environment file
cp .env.example .env

# 2. Start PostgreSQL
docker compose up -d --wait

# 3. Install packages and generate the Prisma client
npm install
npm run db:generate

# 4. Create the tables and add sample data
npm run db:deploy
npm run db:seed

# 5. Start the server
npm start
```

The API runs at `http://localhost:3000/api`. To check that everything works, open <http://localhost:3000/images/seed-01.png>. You should see a drawing of a cat.

Use `npm run dev` to restart the server on every code change.

### Sample accounts

| Email | Password |
|---|---|
| `an@example.com` | `MatKhauMau123` |
| `binh@example.com` | `MatKhauMau123` |
| `chi@example.com` | `MatKhauMau123` |

These accounts are created by the seed. Their password is public, so use them only for local work and the demo.

## Front End

The Front End is optional: the API works without it. Keep the server running, then open a second terminal in the project folder:

```sh
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173> and log in with a [sample account](#sample-accounts).

| Path | Page |
|---|---|
| `/login`, `/register` | Log in and register |
| `/`, `/search?q=` | Image list and search |
| `/images/:hinhId` | Image detail, comments, save and unsave |
| `/create` | Upload an image |
| `/profile` | Created and saved images, delete an image |
| `/profile/edit` | Edit name, age and avatar |

If the API does not run on port 3000, copy `frontend/.env.example` to `frontend/.env.local`, set `VITE_API_ORIGIN`, then restart `npm run dev`.

## API

Every API needs the header `Authorization: Bearer <accessToken>`, except register and login. Request and response details are in the [API contract](docs/02-api-contract.md).

| Page | Method and path | Description |
|---|---|---|
| Register | `POST /api/auth/register` | Create an account |
| Login | `POST /api/auth/login` | Log in and get an `accessToken` |
| Home | `GET /api/images` | List images |
| Home | `GET /api/images/search?ten_hinh=` | Search images by name, ignoring case and accents |
| Image detail | `GET /api/images/:hinh_id` | Get an image and its creator |
| Image detail | `GET /api/images/:hinh_id/comments` | List comments |
| Image detail | `POST /api/images/:hinh_id/comments` | Add a comment |
| Image detail | `GET /api/images/:hinh_id/saved` | Check whether the image is saved |
| Image detail | `POST /api/images/:hinh_id/saved` | Save the image (added) |
| Image detail | `DELETE /api/images/:hinh_id/saved` | Unsave the image (added) |
| Image management | `GET /api/users/me` | Get user information |
| Image management | `GET /api/users/me/saved-images` | List saved images |
| Image management | `GET /api/users/me/created-images` | List created images |
| Image management | `DELETE /api/images/:hinh_id` | Delete a created image |
| Add image | `POST /api/images` | Upload an image |
| Edit profile | `PUT /api/users/me` | Update name, age and avatar |

The assignment asks for 14 APIs. The two marked "added" are needed because nothing else writes to the saved images table.

### Why `/users/me` instead of a user id in the path

The assignment asks for saved and created images "by user id", and also says that APIs reading personal information should take the user from the token. The user id is therefore read from the token, so one user cannot read another user's data by changing the id.

## Postman

The collection is in [`postman/`](postman/). It covers all 16 APIs and includes tests.

1. In Postman, choose **Import** and select `postman/capstone-express-orm.postman_collection.json`.
2. Open **Settings > General > Working directory** and set the location to the `postman` folder of this project. Two requests upload `sample-image.png` from there. You can also select the file by hand in those requests.
3. Start the server, then run the whole collection from top to bottom.

Login saves the token automatically. Each run registers a new user, so the collection can be run many times.

To run it from the command line instead:

```sh
npx newman run postman/capstone-express-orm.postman_collection.json --working-dir postman
```

## Tests

Tests use a separate database (`pinterest_test`) and upload folder, so they do not touch the sample data.

```sh
cp .env.test.example .env.test
npm run test:migrate
npm test
```

## Without Docker

Create a user and a database in your own PostgreSQL:

```sql
CREATE USER pinterest WITH PASSWORD 'pinterest' CREATEDB;
CREATE DATABASE pinterest OWNER pinterest;
```

Then skip step 2 of [Getting started](#getting-started). If your PostgreSQL uses another host, port or account, change `DATABASE_URL` in `.env`.

## Troubleshooting

| Problem | Solution |
|---|---|
| Port 5432 is already in use | Change both `DB_PORT` and the port in `DATABASE_URL` in `.env`, for example to 5433 |
| Port 3000 is already in use | Change `PORT` in `.env`, `baseUrl` in the Postman collection variables, and `VITE_API_ORIGIN` for the [Front End](#front-end) |
| Sample images return 404 | Run `npm run db:seed` again. It restores missing files |
| `npm audit` reports vulnerabilities in `prisma` | They are in the Prisma command line tool, which the server does not load. Do not run `npm audit fix --force`: it installs Prisma 8, which this project has not been tested with |

## Project structure

```
docs/          requirements, API contract, database design, task plan, deployment
frontend/      React app that uses the API
postman/       Postman collection and its sample image
prisma/        schema, migrations, seed
public/images/ uploaded images (created automatically, not committed)
src/
  common/      environment, Prisma client, token, validators, helpers
  middlewares/ authentication, validation, upload, error handling
  modules/     auth, users, images, comments, saved
tests/         integration tests
render.yaml    Back End deployment on Render
```

## Documentation

- [Requirements and design decisions](docs/01-requirements.md)
- [API contract](docs/02-api-contract.md)
- [Database design](docs/03-database.md)
- [Task plan](docs/04-task-plan.md)
- [Deployment](docs/05-deployment.md)

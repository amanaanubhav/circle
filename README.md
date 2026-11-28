# Circle

A marketplace for pre-owned items in Bengaluru where admins define each category's listing form and sellers fill it in.

## Requirements

- Node.js 22.13 or later
- pnpm 12
- Docker

## Running locally

```sh
cp .env.example .env
pnpm install
pnpm db:up
pnpm db:role
pnpm db:migrate
pnpm db:seed
pnpm dev
```

The app runs at http://127.0.0.1:3000. `db:role` creates the `app_runtime` database role that the migrations grant
to, so it runs before `db:migrate`.

## Running everything in Docker

```sh
cp .env.example .env
docker compose up --build
```

This starts Postgres, creates the `app_runtime` role, migrates and seeds it as the owner, and serves the production
build at http://127.0.0.1:3000, connected as `app_runtime`.

## Environment variables

| Name | Used for |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `RUNTIME_DB_PASSWORD` | Password of the `app_runtime` role, set by `db:role` or on a fresh compose volume |
| `ADMIN_EMAIL` | Email of the admin account the seed creates |
| `ADMIN_PASSWORD` | Password of that admin account, at least 10 characters |
| `SEED_SELLER_PASSWORD` | Password of every demo seller account, at least 10 characters |
| `CRON_SECRET` | Bearer token for `GET /api/cron/reset`, which puts back the seed every night |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional. Show "Continue with Google"; register `https://<host>/auth/google/callback` as the redirect URI |
| `FACEBOOK_CLIENT_ID`, `FACEBOOK_CLIENT_SECRET` | Optional. Show "Continue with Facebook"; register `https://<host>/auth/facebook/callback` as the redirect URI |

## Tests

```sh
pnpm test              # unit tests
pnpm test:integration  # needs the database from db:up and the role from db:role
pnpm test:e2e          # needs Google Chrome; builds the app and serves it on port 3100
```

Integration tests use a `circle_test` database and end-to-end tests a `circle_e2e` database, both created on the
server in `DATABASE_URL`.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `ADMIN_EMAIL` | `ADMIN_PASSWORD` |
| Seller | karthik.gowda@example.org | `SEED_SELLER_PASSWORD` |
| Seller | deepa.nair@example.org | `SEED_SELLER_PASSWORD` |
| Seller | arjun.shetty@example.org | `SEED_SELLER_PASSWORD` |
| Seller | fathima.khan@example.org | `SEED_SELLER_PASSWORD` |

The admin area is not linked from any public page. Sign in as the admin at `/sign-in`, then open `/admin`; the
header shows an Admin link from then on. Anyone else gets a 404 there, and the area is kept out of search engines
by `robots.txt`, a `noindex` header and the sitemap.

## Folder layout

- `src/engine`: pure logic shared by server and browser for compiling, validating and diffing category schemas
- `src/server`: database, auth, catalog, listings and admin services
- `src/app`: pages and route handlers
- `src/features`: the screens
- `src/ui`: the controls and design tokens
- `src/lib`: small helpers shared by server and browser, such as the checks on a listing's common answers
- `seed`: demo data and the seed runner; `drizzle`: migrations
- `tests`: integration and end-to-end suites; unit tests sit next to the code they test

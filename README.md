# WalletPay

WalletPay is a TypeScript/Express backend for a digital wallet and marketplace platform. Users sign up, fund their wallet through Paystack, transfer money to other users, and buy products from a simple order/checkout flow — all backed by PostgreSQL (via TypeORM), Redis-backed background jobs (BullMQ), and real-time updates over WebSockets (Socket.IO).

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Database & migrations](#database--migrations)
- [Running the app](#running-the-app)
- [API overview](#api-overview)
- [Background jobs](#background-jobs)
- [Real-time events](#real-time-events)
- [Scalability](#scalability)
- [Design principles](#design-principles)
- [Edge cases handled](#edge-cases-handled)
- [Testing](#testing)
- [Known limitations / next steps](#known-limitations--next-steps)
- [Changelog: fixes applied](#changelog-fixes-applied)

## Features

- **Auth** — signup/login with hashed passwords (bcrypt), JWT access tokens, and rotating refresh tokens persisted in the database.
- **Wallets** — every user gets a wallet on signup. Wallets can be funded via Paystack and can send peer-to-peer transfers, all under row-level locking to stay correct under concurrency, and idempotent against retries.
- **Orders / marketplace** — create an order for one or more products; stock is decremented and the buyer's wallet is debited atomically in a single database transaction, keyed by an idempotency key so retries can't double-charge or oversell.
- **Payments** — Paystack integration to initialize and verify card transactions, with ownership verification so one user cannot claim another user's payment.
- **Notifications & real-time updates** — wallet balance changes are pushed to connected, authenticated clients over Socket.IO; emails and receipts are queued for asynchronous delivery.
- **Background jobs** — BullMQ queues/workers for email notifications, payment receipts, transaction retries, and low-balance alerts, with configurable concurrency.
- **RBAC** — simple role-based authorization middleware for admin-only routes.
- **Rate limiting** — Redis-backed, so limits hold even when the app runs as multiple instances; auth endpoints get a tighter budget than general traffic.
- **API docs** — interactive Swagger UI generated from JSDoc annotations on the routes and DTOs.

## Tech stack

| Concern            | Library                              |
|---------------------|---------------------------------------|
| HTTP framework      | Express 5                             |
| ORM / database      | TypeORM + PostgreSQL (`pg`)           |
| Validation          | Joi                                    |
| Auth                | jsonwebtoken, bcryptjs                 |
| Background jobs     | BullMQ + Redis (`ioredis`)             |
| Real-time           | Socket.IO + `@socket.io/redis-adapter` |
| Rate limiting       | express-rate-limit + `rate-limit-redis`|
| Payments            | Paystack REST API (via axios)          |
| Logging             | Winston                                |
| API docs            | swagger-jsdoc + swagger-ui-express     |
| Testing             | Jest + ts-jest                         |
| Language            | TypeScript 5                           |

## Architecture

Requests flow through a conventional layered structure:

```
Route (src/api/v1/routes)
  -> Middleware (auth, role, validation, rate limit)
  -> Controller (src/api/v1/controllers) — thin: call a service, hand the result to ApiResponse
  -> Service (src/services) — business logic, DB transactions
  -> TypeORM models (src/database/models)
```

A few structural decisions worth knowing about:

- **Controllers don't handle their own errors.** Every controller method is wrapped in `asyncHandler` (`src/shared/utils/async-handler.ts`), which forwards a thrown/rejected error to Express's `next()` instead of each method needing its own try/catch. All of them land in the single `globalErrorHandler` (`src/api/v1/middlewares/error.middleware.ts`), so a status code for an unexpected failure is decided in exactly one place, consistently — not guessed differently by each controller.
- **Controllers don't branch on success/failure by hand either.** Services return a uniform `IServiceResponse` (`{ success, message, data?, statusCode? }`); `ApiResponse.fromResult(res, result, successCode?)` turns that into the HTTP response. A controller method is typically just: validate → call service → `ApiResponse.fromResult`.
- **Wallet mutation logic lives in one place.** `WalletService` exposes `fundWallet`, `debitWallet`, and `transfer` as its public API, but all three are built on shared private primitives (`lockWallet`, `applyCredit`, `applyDebit`, `findSuccessfulTransaction`) — the locking, idempotency, and balance-math rules are defined once and apply everywhere money moves. `OrderService` doesn't reimplement any of this: it calls `WalletService.debitWallet(...)` to pay for an order.
- **Money-moving operations are transactional and lock the rows they touch.** `WalletService.fundWallet`, `WalletService.transfer`, and `OrderService.createOrder` all run inside a single database transaction with `pessimistic_write` row locks on the wallets (and, for orders, the products) involved, so concurrent requests against the same wallet/product serialize correctly instead of racing.
- **`WalletService`'s methods accept an optional TypeORM `EntityManager`.** A caller like `OrderService` passes its own transaction's manager through, so the wallet debit becomes part of the *same* database transaction as the order/stock changes rather than committing separately — see [Changelog](#changelog-fixes-applied) for why that distinction mattered here.
- **Config is namespaced by concern**, not one flat object (`config.db.*`, `config.jwt.*`, `config.redis.*`, `config.cors.*`, `config.workers.*`, `config.rateLimit.*`). This is also why the TypeORM `DataSource` in `database/connections/typeorm.ts` can just pass `config.db` straight through instead of spreading the whole config object and destructuring out every unrelated key by name (the old shape required updating an exclusion list there every time an unrelated field was added anywhere in `env.ts` — a real footgun, and exactly the kind of thing that silently breaks).
- **Decimal money columns carry a `ValueTransformer`** (`src/database/models/transformers.ts`) so `balance`, `ledger_balance`, `amount`, `price`, `total_amount`, and `unit_price` are always plain JS numbers in application code. Postgres `numeric`/`decimal` columns otherwise come back from the driver as strings, which is an easy source of bugs (see [Changelog](#changelog-fixes-applied)) if `Number(...)` isn't applied at every single read.

## Project structure

```
src/
├── api/v1/
│   ├── controllers/     # Auth, User, Wallet, Order controllers — thin, asyncHandler-wrapped
│   ├── dto/              # Request/response shapes + Swagger schema annotations
│   ├── middlewares/      # authMiddleware, authorize (RBAC), validation, rate limiting, error handler
│   └── routes/           # Route wiring + Swagger path annotations
├── config/                # Namespaced env config, DB bootstrap, schema/env scaffolding, Swagger spec
├── database/
│   ├── connections/       # TypeORM DataSource definition
│   ├── migrations/        # SQL migrations
│   ├── models/             # TypeORM entities (User, Wallet, Order, Transaction, ...) + decimal transformer
│   ├── factories/          # (empty — for typeorm-extension factories)
│   └── seeders/             # (empty — for typeorm-extension seeders)
├── interfaces/             # Shared TS interfaces (IRequest, IServiceResponse, ...)
├── jobs/
│   ├── queues/              # BullMQ queue definitions
│   └── workers/              # BullMQ worker processors (concurrency configurable)
├── services/
│   ├── auth/                  # Signup, login, refresh token rotation
│   ├── wallet/                  # Shared credit/debit primitives; fund, transfer, debit
│   ├── order/                    # Checkout / order creation (pays via WalletService)
│   ├── payment/                    # Paystack client
│   ├── user/                        # Profile, KYC, role assignment
│   ├── websocket/                    # Authenticated Socket.IO wrapper (Redis adapter)
│   └── logger/                        # Winston logger
├── shared/
│   ├── utils/                          # Password hashing, JWT signing, money rounding, response/async helpers
│   └── validators/                      # Joi schemas
├── app.ts                               # Express app wiring
└── server.ts                             # HTTP server bootstrap, workers, WebSocket init
```

## Getting started

### Prerequisites

- Node.js 18+
- PostgreSQL (local or remote)
- Redis (used for BullMQ, rate limiting, and Socket.IO's cross-instance adapter)
- A [Paystack](https://paystack.com/) test secret key (for wallet funding)

### Install

```bash
npm install
```

### Configure environment

Generate a starter `.env` file (skips creation if one already exists):

```bash
npm run create-env
```

Then fill in your real database credentials, JWT secrets, and Paystack key. See [Environment variables](#environment-variables) below for the full list.

### Set up the database

```bash
npm run create-db-schema   # creates the Postgres schema named by DATABASE_SCHEMA, if needed
npm run migrate-up          # runs all pending migrations
```

> In `NODE_ENV=development`, the app also calls `typeorm.synchronize()` on startup to auto-align tables with the entity definitions, in addition to running migrations. This is convenient for local iteration but means dev schema drift isn't strictly migration-driven — don't rely on it in staging/production (`NODE_ENV` there should be anything other than `development`, which skips `synchronize()`).

### Run

```bash
npm run dev     # ts-node + nodemon, restarts on file changes
```

The API is served at `http://localhost:3000/api/v1` by default, with interactive docs at `http://localhost:3000/api-docs` and a health check at `http://localhost:3000/health`.

## Environment variables

| Variable                  | Default              | Description                                                            |
|-----------------------------|-----------------------|--------------------------------------------------------------------------|
| `PORT`                        | `3000`                  | HTTP port the server listens on                                             |
| `NODE_ENV`                      | `development`             | `development` enables verbose logging + `synchronize()`; anything else skips both |
| `STARTED`                        | `false`                     | Set to `true` when running compiled output from `dist/` (switches entity/migration/Swagger-source glob to `.js`) |
| `DB_TYPE`                          | `postgres`                    | TypeORM database driver                                                       |
| `DB_HOST`                            | `localhost`                     | Postgres host                                                                    |
| `DB_PORT`                              | `5432`                             | Postgres port                                                                      |
| `DB_USERNAME`                            | `postgres`                           | Postgres user                                                                        |
| `DB_PASSWORD`                              | `password`                             | Postgres password                                                                      |
| `DB_DATABASE`                                | `walletpay`                              | Postgres database name                                                                   |
| `DATABASE_SCHEMA`                              | `public`                                   | Postgres schema (auto-created on boot if missing)                                          |
| `DB_POOL_MAX`                                    | `10`                                          | Max Postgres connections in this instance's pool. Size as `(Postgres max_connections) / (number of app instances)`, with headroom for migrations/scripts |
| `JWT_SECRET`                                     | `supersecret`                                | Signing secret for access tokens — **change this in any real deployment**              |
| `JWT_REFRESH_SECRET`                               | `refreshsupersecret`                           | Signing secret for refresh tokens                                                        |
| `JWT_EXPIRATION`                                     | `1h`                                              | Access token lifetime                                                                  |
| `JWT_REFRESH_EXPIRATION`                               | `7d`                                                 | Refresh token lifetime                                                               |
| `PAYSTACK_SECRET_KEY`                                    | —                                                       | Secret key used to call the Paystack API                                          |
| `REDIS_HOST`                                               | `localhost`                                                | Redis host — used by BullMQ, rate limiting, and the Socket.IO adapter          |
| `REDIS_PORT`                                                 | `6379`                                                       | Redis port                                                                    |
| `CORS_ORIGIN`                                                  | `*`                                                             | Comma-separated list of allowed origins, or `*` to allow any. Set this to your real frontend origin(s) in production |
| `WORKER_CONCURRENCY`                                             | `5`                                                                | Jobs each BullMQ worker processes concurrently. Raise this, or run `startWorkers()` in more processes, to scale job throughput |
| `RATE_LIMIT_WINDOW_MS`                                             | `900000` (15 min)                                                    | Rate-limit window for general API traffic                                       |
| `RATE_LIMIT_MAX`                                                     | `100`                                                                   | Max requests per window per IP for general API traffic                            |
| `AUTH_RATE_LIMIT_MAX`                                                  | `10`                                                                      | Max requests per window per IP for `/auth/*` routes (tighter — these are brute-force targets) |

## Database & migrations

Migrations live in `src/database/migrations` and run through TypeORM's CLI:

```bash
npm run migrate-up               # apply pending migrations (dev, via ts-node)
npm run migrate-up-prod          # apply pending migrations against compiled dist/ output
npm run migrate-revert           # roll back the last migration
npm run migrate-create --name=AddSomething      # scaffold an empty migration
npm run migrate-generate --name=SyncEntities    # generate a migration from entity diffs
```

Seeders (`typeorm-extension`) are wired up via `db-seed-*` scripts, but `src/database/seeders/` and `src/database/factories/` are currently empty — there's no seed data (e.g. demo products, roles) out of the box. See [Known limitations](#known-limitations--next-steps).

## Running the app

| Script              | Purpose                                                         |
|----------------------|-------------------------------------------------------------------|
| `npm run dev`          | Start with hot reload (ts-node + nodemon)                            |
| `npm start`              | Start once with ts-node, no reload                                     |
| `npm run build`            | Compile TypeScript to `dist/`                                            |
| `npm test`                   | Run the Jest test suite                                                    |
| `npm run create-env`           | Scaffold a `.env` file from a template if one doesn't exist                  |
| `npm run create-db-schema`       | Create the Postgres schema named by `DATABASE_SCHEMA`                          |

## API overview

All routes are namespaced under `/api/v1`. Protected routes require `Authorization: Bearer <accessToken>`. Full request/response schemas are available at `GET /api-docs` once the server is running.

### Auth

| Method | Path                     | Auth | Rate limit | Description                                  |
|--------|---------------------------|------|-------------|-----------------------------------------------|
| POST   | `/auth/signup`               | —    | tight (`AUTH_RATE_LIMIT_MAX`) | Create a user + wallet                          |
| POST   | `/auth/login`                   | —    | tight | Authenticate, receive access + refresh tokens      |
| POST   | `/auth/refresh-token`              | —    | tight | Exchange a valid refresh token for a new token pair  |

### User

| Method | Path              | Auth | Description                  |
|--------|--------------------|------|--------------------------------|
| GET    | `/user/profile`       | ✅   | Fetch the current user's profile |
| PUT    | `/user/kyc`              | ✅   | Update KYC details                 |

### Wallet

| Method | Path                        | Auth | Description                                                             |
|--------|-------------------------------|------|----------------------------------------------------------------------------|
| POST   | `/wallet/fund/initialize`        | ✅   | Start a Paystack transaction for the given amount                             |
| GET    | `/wallet/fund/verify?reference=`    | ✅   | Verify a Paystack transaction and credit the caller's wallet on success. Rejects (403) if the reference's paying customer email doesn't match the caller |
| POST   | `/wallet/transfer`                    | ✅   | Transfer funds from the caller's wallet to another user's wallet. Idempotent on `reference` |

### Orders

| Method | Path        | Auth | Headers                       | Description                                          |
|--------|--------------|------|---------------------------------|---------------------------------------------------------|
| POST   | `/orders`       | ✅   | `Idempotency-Key: <unique-string>` | Create an order for one or more products and pay for it from the wallet |

### Admin

| Method | Path              | Auth               | Description        |
|--------|--------------------|----------------------|-----------------------|
| GET    | `/admin/stats`        | ✅ + `admin` role       | Example admin-gated route |

## Background jobs

BullMQ queues (`src/jobs/queues`) and their workers (`src/jobs/workers`), backed by Redis:

- `email-queue` — generic transactional email delivery (used after a successful wallet funding)
- `payment-receipt-queue` — payment receipt processing
- `transaction-retry-queue` — retry hook for failed transactions (queue exists; no worker processes it yet — see [Known limitations](#known-limitations--next-steps))
- `low-balance-queue` — low-balance alerting

Jobs retry up to 3 times with exponential backoff. Each worker's concurrency is set by `WORKER_CONCURRENCY`. Workers currently log the job and are meant as extension points — see [Known limitations](#known-limitations--next-steps).

## Real-time events

`WebSocketService` wraps Socket.IO. Sockets must authenticate on connect with the same JWT access token used for the REST API, passed as `auth.token` in the Socket.IO handshake:

```js
io('http://localhost:3000', { auth: { token: accessToken } });
```

The server verifies the token and auto-joins the socket to a room named after the token's own user id — there's no client-supplied `join-room` event, so a socket can only ever be in its own room (see [Edge cases handled](#edge-cases-handled) for why that matters).

- `wallet-updated` — emitted after a successful wallet funding or transfer, with the new balance

## Scalability

The app is designed to run as multiple stateless instances behind a load balancer, with Redis as the shared coordination point:

- **Rate limiting is Redis-backed** (`rate-limit-redis`), not in-memory. An in-memory store counts hits per process, so behind N instances the *effective* limit for a client becomes `configured max × N` — scaling out would silently weaken the exact protection rate limiting exists for. With a shared Redis store, the limit means the same thing at 1 instance or 50.
- **Socket.IO uses the Redis adapter** (`@socket.io/redis-adapter`). A bare Socket.IO server only broadcasts to sockets connected to *its own* process; `WebSocketService.emitToUser(...)` would silently miss any user whose socket landed on a different instance. The adapter fans events out across instances via Redis pub/sub.
- **Background job throughput scales independently of the API.** BullMQ workers pull from Redis-backed queues, so you can run `startWorkers()` in its own process (or several), separate from the HTTP-serving instances, and tune `WORKER_CONCURRENCY` per deployment.
- **The DB connection pool is sized per instance** via `DB_POOL_MAX` — plan this against Postgres's own `max_connections` and the number of app instances you intend to run.
- **All app state lives in Postgres/Redis, not in process memory** — the process holding a given HTTP request or socket connection is never assumed to be the only one, or the same one across requests. That's what makes horizontal scaling safe here rather than just "possible until it silently isn't."

What horizontal scaling does *not* solve here, and would need further work: the single Postgres instance is still the ultimate bottleneck/single point of failure for all wallet/order writes (read replicas, sharding, or a queue-based write path would be the next steps if that becomes the constraint), and money arithmetic still runs in JS `number` rather than an arbitrary-precision decimal type (see [Known limitations](#known-limitations--next-steps)).

## Design principles

A few concrete SOLID/DRY decisions, beyond what's already called out in [Architecture](#architecture):

- **Single Responsibility** — `ApiResponse` only knows how to shape an HTTP response; `asyncHandler` only knows how to forward errors; `WalletService` only knows how to mutate wallets; `config/env.ts` is namespaced per concern rather than being one flat object every consumer has to pick fields out of.
- **Open/Closed** — new wallet-touching operations (like `OrderService.createOrder`) extend `WalletService` by calling its public primitives (`debitWallet`) rather than modifying `WalletService` or duplicating its locking/idempotency logic.
- **DRY** — the try/catch-then-branch-on-`result.success` pattern that used to be repeated in every controller method now lives once, in `ApiResponse.fromResult`; the lock-then-check-idempotency-then-mutate pattern that used to be repeated in every wallet operation now lives once, in `WalletService`'s private primitives.
- **Explicit over implicit** — decimal columns declare a `transformer` rather than relying on every call site to remember `Number(...)`; the TypeORM `DataSource` is built from an explicit `{ type, host, port, ... }` object rather than spreading an entire config blob and hoping nothing unrelated leaks in.

## Edge cases handled

Concurrency, money, and auth edge cases that are specifically guarded against (each corresponds to a test or a locking/validation decision in the code):

- **Overselling under concurrent orders.** Two simultaneous orders for the last unit of a product's stock can't both read the same `stock_quantity`, both pass the availability check, and both succeed — `OrderService` takes a `pessimistic_write` lock on each `Product` row for the duration of the order transaction.
- **Wallet transfer deadlocks.** Two concurrent transfers in opposite directions (A→B and B→A) lock the same two wallets — if each acquired them in "sender-then-receiver" order, they could each hold one lock and wait on the other forever. `WalletService.transfer` always locks the two wallets in a fixed order (sorted by user id) regardless of transfer direction.
- **Duplicate/retried requests.** `fundWallet`, `debitWallet`, and `transfer` all check for an existing successful transaction with the same reference before mutating anything, so a client retry (e.g. after a timeout) returns the original result instead of moving money twice. `OrderService.createOrder` has the same property via `idempotency_key`.
- **Self-transfer.** `WalletService.transfer` explicitly rejects `fromUserId === toUserId` rather than silently no-op'ing (or worse, deadlocking on trying to lock the same row twice).
- **Floating-point money drift.** Raw `amount * 100` JS float math (e.g. `19.99 * 100 === 1998.9999999999998`) can produce a non-integer Paystack would reject, or accumulate drift across order line items. `Helper.roundMoney` is applied after every monetary calculation.
- **Payment reference hijacking.** `/wallet/fund/verify` confirms the verified Paystack transaction's customer email matches the caller before crediting anything — otherwise any authenticated user who obtained someone else's payment reference could credit their own wallet with that payment.
- **Unauthenticated WebSocket eavesdropping.** Sockets authenticate with a JWT on connect and are auto-joined to their own room from the verified token; there is no client-supplied `join-room` event a stranger could use to join another user's room and observe their balance updates.
- **Insufficient balance vs. wrong-typed comparison.** Balance/amount comparisons operate on real JS numbers via the decimal `ValueTransformer`, not on raw driver strings — a `"120.00" < 50` style bug can't reoccur simply because someone forgot a `Number(...)` call at a new call site.
- **Auth brute-forcing.** `/auth/*` routes sit behind a materially tighter rate limit (`AUTH_RATE_LIMIT_MAX`) than general API traffic.
- **Inconsistent error status codes.** A downstream failure (e.g. Paystack being unreachable) now reliably surfaces as a 5xx via the shared error handler, instead of some controllers hardcoding a 400/401 for literally any thrown error regardless of cause.

## Testing

```bash
npm test
```

Runs Jest (via `ts-jest`) against `*.spec.ts` files under `src/`. The current suite covers pure logic that doesn't require a live database — password hashing, JWT payload shape, the decimal transformer, and Joi validation schemas. Service-layer logic that talks to Postgres (wallet locking/idempotency, order creation, auth) is not yet covered by automated tests; see below.

## Known limitations / next steps

This is an actively evolving project. A few things worth knowing if you're picking up where this left off:

- **No seed data.** `src/database/seeders` and `src/database/factories` are empty, so there are no demo products/roles to test the order flow against out of the box — you'll need to insert at least one `products` row and an `admin` role manually (or write a seeder) before `/orders` or `/admin/*` are useful.
- **No integration/E2E tests against a real database.** The Jest suite covers pure functions only; the transactional wallet/order logic (locking, rollback behavior, idempotency, the overselling/deadlock guards) would benefit substantially from tests against a real (or dockerized) Postgres + Redis instance. This pass could not run against live infrastructure in the environment it was made in, so those guarantees are verified by code reading and unit-level tests only, not by exercising real concurrent transactions.
- **Background workers are mostly stubs.** `email-queue`, `payment-receipt-queue`, and `low-balance-queue` workers currently just log — they don't actually send email, generate receipts, or notify on low balance yet. `transaction-retry-queue` has no worker at all.
- **`synchronize()` runs alongside migrations in development.** This is convenient early on but means the dev schema can drift from what your migrations actually describe; be sure to also update/generate a migration for any entity change before it reaches other environments.
- **Money is JS `number`, not an arbitrary-precision decimal type.** The decimal `ValueTransformer` makes columns consistently numbers (fixing a real bug class — see [Changelog](#changelog-fixes-applied)), but `number` still can't exactly represent every value a `decimal(20,2)` column can hold, and `Helper.roundMoney` addresses the common floating-point drift cases rather than eliminating the class of problem entirely. A ledger handling very large sums or requiring bit-for-bit precision guarantees should consider integer minor-units (cents) or a decimal library end-to-end instead.
- **Single Postgres instance is the ultimate write bottleneck.** Horizontal scaling here (see [Scalability](#scalability)) covers the API/WebSocket/worker/rate-limit layers; the database itself is not sharded or replicated.
- **The Redis-backed rate limiter, the Socket.IO Redis adapter, and the wider concurrency/locking guarantees have not been exercised against live Postgres/Redis in this pass** — they're implemented per each library's documented integration pattern and are covered by type-checking + the unit suite, but deserve a real smoke test (see [Testing](#testing)) before being trusted in production.

## Changelog: fixes applied

For context, here's what was found and fixed across the two passes that produced this codebase's current state.

### Pass 1 — correctness & security bugs

- **Checkout was completely broken.** `OrderService.createOrder` paid for every order by transferring funds to a wallet owned by a hardcoded `'SYSTEM_MARKETPLACE'` user ID that never existed, so every order failed at the payment step. It also ran that transfer in its own separate database transaction, so a failure after payment could have left a customer charged with no order to show for it.
- **Wallet funding could be hijacked.** `GET /wallet/fund/verify` credited the caller's wallet based only on a Paystack `reference` query parameter, without checking that the reference belonged to them.
- **Wallet transfers could deadlock**, locking sender-then-receiver with no consistent ordering across concurrent opposite-direction transfers.
- **CORS was wide open** (`origin: '*'`) on both the Express app and the Socket.IO server, unconditionally.
- **Swagger/OpenAPI docs were dead code** — packages installed, JSDoc written, `swagger.ts` empty and never mounted.
- **`npm test` didn't run at all** — `jest` was referenced in `package.json` but never installed.

### Pass 2 — SOLID/DRY, scalability, and further edge cases

- **Decimal columns now carry a `ValueTransformer`**, replacing scattered manual `Number(...)` coercions with a single source of truth (`src/database/models/transformers.ts`).
- **`WalletService` was refactored** to share locking/idempotency/balance-math primitives across `fundWallet`, `debitWallet`, and `transfer`, instead of each reimplementing them; `transfer` gained idempotency protection it previously lacked, plus an explicit self-transfer guard.
- **`OrderService` now pays via `WalletService.debitWallet`** inside its own transaction (via the shared `EntityManager` parameter) instead of duplicating wallet-mutation logic.
- **Product rows are now locked during order creation**, closing an overselling race condition where two concurrent orders for the last unit of stock could both succeed.
- **Money arithmetic is rounded consistently** (`Helper.roundMoney`), applied to the Paystack kobo conversion and order-total accumulation, closing a floating-point drift edge case.
- **Controllers were de-duplicated**: `asyncHandler` + `ApiResponse.fromResult` replace a repeated try/catch-and-branch in every controller method, and fix an inconsistency where some controllers hardcoded a status code (e.g. 401) for *any* thrown error regardless of cause.
- **`config/env.ts` was restructured from one flat object into namespaced sub-configs** (`db`, `jwt`, `redis`, `cors`, `workers`, `rateLimit`), removing a fragile pattern in the TypeORM `DataSource` setup that had to manually exclude every non-DB key from a full-config spread.
- **Rate limiting is now Redis-backed** and auth endpoints get a materially tighter limit than general traffic.
- **Socket.IO now requires authentication on connect and uses the Redis adapter** — closing both a real eavesdropping hole (any client could previously join any user's room via a client-supplied `join-room` event) and a horizontal-scaling gap (events wouldn't have reached users connected to a different instance).
- **DB connection pool size and BullMQ worker concurrency are now configurable** via `DB_POOL_MAX` and `WORKER_CONCURRENCY`.
- **Swagger docs now include real path annotations** for every route, not just component schemas.

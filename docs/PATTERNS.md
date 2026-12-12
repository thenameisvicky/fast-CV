# Backend patterns: Go reference to Node/Express (v3)

Status: **proposal, awaiting approval**. No backend code exists yet.

Reference: `nile/nile-webapp` (read-only, as found on 2026-12-12, including staged changes) and its `AGENTS.md`.

Tags: **[you]** decided by you, **[ref]** taken from the reference, **[new]** my proposal where neither says.

## 1. The reference in brief

- One binary. `main` only calls `bootstrap.CreateApplication()` and `app.Start()`.
- Bootstrap: config, then dependencies, then router, then each module registers its routes.
- Modules (`internal/auth`) hold `routes`, `handler`, `repository`, `validator`, `types`, `constants`.
- Shared code is in `internal/infrastructure/`: `http`, `middleware`, `storage`, `tables`, `queue`, `redis`.
- `ResponseHandler(auth, handler, validator)` wraps every validated route. The handler writes its own response and logs its own errors inline.
- Postgres generates UUIDs. Deletes are soft, applied in the storage layer.
- Tests live in `internal/test/`, mirror the source folders, and run the real bootstrap against an embedded Postgres with real migrations.

## 2. Folders

The reference's `internal/` is named `src/` here [you].

```text
backend/
  package.json  tsconfig.json  .mocharc.json
  server.ts                      single entrypoint [you]
  src/
    bootstrap/        app.ts  config.ts  dependencies.ts  router.ts  types.ts
    infrastructure/
      http/           responseHandler.ts  types.ts
      middleware/     middleware.ts  types.ts  constants.ts
      storage/        postgres.ts  migrate.ts  types.ts
      tables/         one file per table [you]
      queue/          connection.ts  producer.ts  consumer.ts  types.ts
      logger/         logger.ts
    auth/             users, sign-in, refresh tokens; oauth.ts
    settings/         settings and resumes
    billing/          subscriptions, credits, usage
    wire/             models, tailoring, saved results; llm.ts
    tests/            bootstrap/ db/ infrastructure/ modules/<name>/ seed/
  migrations/         001_users.sql  002_...
  Dockerfile  docker-compose.yml  Makefile  .env.example
```

`infrastructure/` holds only what several modules share. There are four modules only [you]; you will set out what each file holds and how multiple providers are handled. There is no `providers` folder: `wire/llm.ts` has one function per model vendor, each returning the text and the token counts used for billing.

## 3. Entrypoint and processes [you]

`server.ts` uses `throng` with **4 workers** by default (`WORKERS` overrides). Each worker calls `createApplication()` and `app.start()`, which runs both the HTTP server and the queue consumers. There is no `cmd/` folder.

- Rate limit counters are held in the throng master (`@express-rate-limit/cluster-memory-store`), so limits stay correct across 4 workers.
- The 60-second user cache is per worker.
- Migrations run with `npm run migrate`, never from a worker.
- `SIGINT` and `SIGTERM` close the server, then the queue, then the database pool [ref].

## 4. Modules and layering

`routes` → `controller` → `service` → `repository` in **every** module [you].

```
<module>/  routes.ts  controller.ts  service.ts  repository.ts  validator.ts  types.ts  constants.ts
```

| Layer | Does |
|---|---|
| routes | `authRoutes(router, db, cfg)` registers with `handlePublic` or `handleProtected` [ref] |
| controller | reads the validated payload, calls the service, writes the response, logs failures |
| service | business rules and transactions |
| repository | SQL for its tables |

A module reaches another only through its service, injected from `bootstrap/dependencies.ts` [you]. This keeps rules such as credit spending in one place.

## 5. Types [you, ref]

- TypeScript with `strict`, compiled to CommonJS.
- Each module's `types.ts` holds what the Go `types.go` holds: request and response types, config types, repository and service interfaces, error classes.
- Module-prefixed names: `AuthController`, `AuthService`, `AuthRepository`, `AuthValidator`.
- A Go struct with methods becomes a class. Dependencies arrive through the constructor.
- Table models are in `infrastructure/tables/`, one interface per table: `UserDetailsTable`, `ResumeTable`, and so on [you, ref].
- `constants.ts` holds constants owned by that module. No constants for one-off literals.

From `AGENTS.md`: no helper used in fewer than three places, no interfaces or wrappers without a need, no process-wide singletons.

## 6. Dependency wiring and config [ref]

- `createApplication()`: `loadConfig()`, `loadDeps(cfg)`, `newRouter(authMiddleware)`, `getRoutes()`.
- `loadConfig()` reads the environment once and fails with `"<NAME> is required"`. `PORT` defaults to `8080`.
- Reference names: `ENV`, `NODE_ENV`, `DB_URI`, `JWT_SECRET`, `ENCRYPTION_KEY`, `PORT`, `GOOGLE_CLIENT_ID_WEB`. `ENCRYPTION_KEY` replaces the prompt's `SETTINGS_ENCRYPTION_KEY`.
- No `dotenv`. Docker Compose and `.vscode/launch.json` supply the environment.

## 7. HTTP, errors, validation [ref]

- Routes are versioned: `/api/v1/...`. Health is `GET /_health`.
- `responseHandler(auth, controller, validator)` keeps the Go argument order. It runs auth, then validator, then controller.
- Success returns the body as it is, with no envelope. Errors return `{ "error": { "code", "message", "fields" } }`.
- Controllers call `writeSuccess` or `writeError`. Each has one `try/catch`, the equivalent of Go's `if err != nil`: log at that line, map the error class, respond.
- The response handler catches anything that escapes, as a last resort, and returns 500 `internal_error`.
- Each module has a validator class. Methods use `zod` and throw `ValidationError` with per-field messages.
- Body limit 1 MiB.

**Development login [you, ref].** When `NODE_ENV=development`, login does not check the password, and logs that it skipped it. Startup fails if this is combined with `ENV=production` [new].

| Status | Code |
|---|---|
| 400 | `validation_error`, `bad_request` |
| 401 | `unauthorized`, `invalid_credentials`, `invalid_token` |
| 402 | `not_subscribed`, `no_credits` |
| 403 | `user_disabled` |
| 404 | `not_found` |
| 409 | `email_taken`, `variant_limit` |
| 429 | `rate_limited`, with `Retry-After` |
| 500 | `internal_error` |
| 503 | `managed_unavailable` |

Every response carries an `x-request-id` header. The error body shape does not change.

## 8. Middleware [you: order approved]

1. request context: drop incoming `x-user-*` and `x-plan`, set the request id
2. request log
3. CORS
4. body parser
5. per-IP rate limit (public auth routes)
6. authenticate, per-user rate limit, then validator and controller
7. not found, then a last-resort error handler

**Rate limits** use `express-rate-limit` [you: no limiter of our own]. Node itself has none. We only declare the numbers in `middleware/constants.ts`.

**Client IP.** `TRUSTED_PROXY_HOPS` sets Express `trust proxy`: `0` locally, `1` behind Azure, `2` if Cloudflare's proxy sits in front of Azure [you].

Authentication follows the reference: `Bearer` token, HS256, required `sub`, `iat`, `exp`, `iss`, `aud`, 30 seconds of clock skew, 15-minute lifetime. Issuer `fastcv`, audience `fastcv-backend`. Inactive users are rejected. The principal is `req.user`, extended with plan and flags.

## 9. Logging

- `pino` [you], one instance, injected.
- **Every log call is written where the event happens.** No logging functions or wrapper layer [you, ref].
- Message tag from the reference: `[INTERNAL][AUTH][LOGIN] find user failed`.
- The logger config adds `caller` (for example `src/auth/controller.ts:42`) to each line, and logs the error stack. Source maps make both point at the `.ts` line, clickable in the editor.
- Request log: UTC time, remote address, method, path [ref].
- No success-path logs. Never passwords, tokens, keys or bodies.

```ts
this.logger.error({ err, userId }, '[INTERNAL][AUTH][LOGIN] find user failed');
```

## 10. Database

| Topic | Convention |
|---|---|
| Primary keys | `id UUID PRIMARY KEY DEFAULT gen_random_uuid()`. The app never generates ids [you, ref] |
| Soft delete | `is_active BOOLEAN NOT NULL DEFAULT true` on **every** table. Delete sets it to `false`; reads filter on it [you] |
| Timestamps | `created_at`, `updated_at` as `TIMESTAMPTZ NOT NULL DEFAULT now()` [ref] |
| Indexes | No `CREATE INDEX`. You add them by hand [you] |
| Integrity | Inline `PRIMARY KEY`, `UNIQUE`, `REFERENCES`, `CHECK`. Postgres builds an index behind the first two; accepted [you] |
| Enums | `TEXT` with `CHECK` [ref] |
| Migrations | `001_name.sql`, idempotent (`IF NOT EXISTS`), applied in order [ref] |
| Access | A `Store` class with `find`, `create`, `update`, `delete`, where `delete` is the soft delete, plus typed SQL for identity-critical work [ref] |
| Duplicates | Detected by SQLSTATE `23505`, never by message text [ref] |
| Version | Postgres 16 [ref] |

- **Wire ids:** the worker must be able to retry a message safely, so Postgres issues the id first (`usage_events.wire_id DEFAULT gen_random_uuid() RETURNING wire_id`, or `SELECT gen_random_uuid()` for `/wire/save`) and it travels in the message.
- **Credits:** reserved under a row lock before the model call, then settled or refunded. `credit_grants.credits_remaining` is spent from the grant that expires first.
- **Flags:** a `feature_flags` table backs the flags loaded at authentication.

## 11. Queue [you: approved for now]

- `producer.ts` and `consumer.ts` are the shared helpers that modules use, matching the reference's two empty files.
- Persistent messages with publisher confirms. Manual ack, prefetch 10, 3 delayed retries, then a dead-letter queue.
- `wire` is the first user (`wire.saved`). Your later design replaces the internals behind the same two classes.

## 12. Tests [you]

- `mocha`, `chai`, `sinon`, in `src/tests/`.
- Tests boot through the same `createApplication()` that `server.ts` uses, then listen on a free port and call it with `fetch`. Only throng is left out.
- Real Postgres (`embedded-postgres`, version 16) with the real migrations, as in the reference.
- RabbitMQ from Docker Compose for queue tests.
- `sinon` stubs only external services: model providers, Google, GitHub, and the producer where the queue is not under test.
- Tests run with `NODE_ENV=test`, so password checks are exercised.
- Seed helpers in `tests/seed/`. Each test makes and cleans its own data.
- `npm test` runs the format check, the compile, then mocha, like `cmd/test`.

## 13. Versions and dependencies

**Node 24** (LTS, supported until April 2028). You asked for 22 if it is the stablest release. Node 22 is supported only until April 2027, and 26 became LTS in October 2026, so 24 is the settled choice.

| Package | Note |
|---|---|
| express 5, pg, amqplib, jose, zod, pino | |
| argon2 | reference parameters: t=3, m=64 MiB, p=2 |
| express-rate-limit, `@express-rate-limit/cluster-memory-store` | the cluster store has had no release since October 2024; verify with throng in phase 1 |
| throng | requested |
| typescript and `@types/*` | requested |
| mocha, chai, sinon | requested |
| embedded-postgres (16.x), prettier | approved |

## 14. Conflicts: build prompt vs reference

| # | Prompt | Reference | Decision |
|---|---|---|---|
| 1 | Controllers throw, never touch `res`, no `try/catch` | Handler writes the response and logs inline | Reference [you] |
| 2 | Validation is 422 | 400 | Reference |
| 3 | "Response envelope" | No success envelope | Reference |
| 4 | `/auth/social`, `/health` | `/api/v1/auth/sso`, `/_health` | Reference |
| 5 | Server-side code exchange with PKCE | Client sends an ID token and nonce | Prompt (GitHub issues no ID token), with the reference's checks on Google's token |
| 6 | Tables `userdetails`, `usersettingsdetails`, ... | plural `snake_case` | Keep your listed names |
| 7 | Entrypoints `api` and `worker` | `cmd/server` | Neither: single `server.ts` [you] |

## 15. Product decisions [you]

- **Nothing to install**, for paid and unpaid users. The local server is no longer part of the product. A Local model user still runs their own model.
- **Every user's results are saved** and shown in a dashboard, so every user signs in. This replaces "Own key and Local modes work with no backend".
- **Free trial stays.** Unpaid users can use Managed until their trial credits run out; after that it is locked and they use their own key or local model.
- **Email verification:** no route yet; still being decided. Until then only a provider-verified Google or GitHub email triggers the trial.

## 16. What this changes in the build

| Work | Where it goes |
|---|---|
| PDF import, preview, PDF download (today in `server/`) | Cloud backend, reusing `pdf-import.js`, `render.js`, `pdf-out.js`. The container needs Chromium |
| Model calls for Own key and Local | The extension, so keys never reach the backend (question 1) |
| Invented-fact check (`server/verify.js`) | Runs on every result |
| Saved results list | New `GET /api/v1/wires` and a dashboard page; neither is in the build prompt |

`server/` itself is not edited or deleted.

Phases after 5: **6** resume pipeline (import, preview, PDF), **7** extension, **8** web UI with dashboard, **9** hardening.

Still to handle:

- `server/tailor.js` calls the model once per section. Managed uses one prompt, and very long resumes may exceed `max_tokens` 3000.
- `manifest.json` has only `background.service_worker`; Firefox needs `background.scripts` and a Gecko id.
- Ollama must be told to accept requests from the extension (`OLLAMA_ORIGINS`).
- The landing page and `README.md` say data stays on the user's computer. Both must change before release.

## 17. Open question

1. For Own key and Local, may the extension call the model itself, with the cloud doing only the PDF work and saving? (Proposed: yes.)

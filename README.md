# JumpJob

Open a job posting, click the extension, and your resume comes back re-angled to that posting: your format, one page, editable, downloadable as a PDF. Nothing is invented.

| Folder | What it is |
|---|---|
| `backend/` | API, database migrations and the resume engine (`backend/src/builderEngine/`) |
| [client/](client/README.md) | web dashboard with the job tracker, and the [API client](client/README.md#shared-code) the extension also uses |
| [extension/](extension/README.md) | browser extension for Chrome, Brave and Firefox |
| [mobile-client/](mobile-client/README.md) | Android app |
| `landing/` | marketing site, published by `.github/workflows/production.yml` |

Resumes and crafted results are stored by the backend. Your own model key stays in the browser.

## Run locally

You need Node 24 (through nvm), Docker, and Chrome or Chromium (for PDF output).

In VS Code, open this folder, go to **Run and Debug**, pick a configuration and press F5.

1. **Run webapp** starts PostgreSQL and RabbitMQ, builds, creates the tables and starts the server on port 8080.
2. **Run client** starts the dashboard at http://localhost:3000.
3. **Build extension** builds it. Then open `chrome://extensions`, turn on Developer mode, choose **Load unpacked** and pick `extension/dist/chrome-mv3`. For Firefox see [extension/](extension/README.md).

**Run mobile** starts the Android app, see [mobile-client/](mobile-client/README.md). **Run unit test** runs the backend tests.

### Settings

All backend settings are environment variables, set in `.vscode/launch.json`. That file holds secrets and is not committed, so on a new machine create it with a `node-terminal` configuration that runs the server from `backend/` with these:

| Variable | Meaning |
|---|---|
| `ENV` | `local`, `staging` or `production` |
| `NODE_ENV` | `development` skips the password check; refused when `ENV=production` |
| `DB_URI`, `RABBITMQ_URL` | required |
| `JWT_SECRET` | required; `openssl rand -hex 32` |
| `ENCRYPTION_KEY` | required; 32 bytes, base64: `openssl rand -base64 32` |
| `PORT`, `WORKERS`, `LOG_LEVEL` | 8080, 4, `info` |
| `TRUSTED_PROXY_HOPS` | proxies in front of the app, so IP limits see the real client; 0 |
| `ALLOWED_ORIGINS` | other web origins allowed to call the API, comma separated |
| `PASSWORD_PEPPER` | optional; changing it breaks existing passwords |
| `QUEUE_PREFIX`, `QUEUE_RETRY_DELAY_MS` | empty, 5000 |
| `GOOGLE_CLIENT_ID_WEB`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | empty turns that sign-in off |
| `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` | for Managed AI |
| `MANAGED_ENABLED` | `false` turns Managed off |
| `DAILY_SPEND_LIMIT_USD`, `DAILY_TRIAL_GRANTS_LIMIT` | 20, 50 |

- **Managed AI locally:** set `ANTHROPIC_API_KEY` or `OPENAI_API_KEY`. New email accounts have no credits; social sign-ins get a trial. To give yourself credits:

  ```sql
  INSERT INTO credit_grants (user_id, credits, credits_remaining, reason)
  SELECT id, 10, 10, 'manual' FROM userdetails WHERE email = 'you@example.com';
  ```

- **Crons:** registered in `backend/src/cron/index.ts`; their times and switches are in the `cron` table. To turn one off without a restart:

  ```sql
  UPDATE cron SET is_enabled = false WHERE name = 'plan_reminder';
  ```

  `website_watcher` checks the careers pages people watch every 30 minutes; switch it off the same way with `WHERE name = 'website_watcher'`.

- **Local models:** start Ollama with `OLLAMA_ORIGINS` set to the value shown on the extension's settings page.

To run everything in containers, export `JWT_SECRET` and `ENCRYPTION_KEY` in your shell and run `docker compose --profile app up --build` in `backend/`.

## Deploy (by hand, not done yet)

- **Database and queue:** a PostgreSQL 16 database (`DB_URI`, with `sslmode=require`) and RabbitMQ (`RABBITMQ_URL`, `amqps://`). Run migrations before the first start and after each new one: run the backend image with `node dist/src/infrastructure/storage/migrate.js`.
- **Images:** build from the repo root with `docker build -f backend/Dockerfile .` and `docker build client`. Set `ENV=production`, set `TRUSTED_PROXY_HOPS` to the number of proxies, health check `GET /_health`.
- **Model keys:** set a monthly spend limit and a low-balance alert in each provider console.
- **Google and GitHub sign-in:** register the redirect URL of the dashboard and of the extension (`https://<extension id>.chromiumapp.org/`; Firefox shows its own). GitHub needs a GitHub App with "Email addresses: read-only" to accept several URLs.
- **Extension:** build with `WXT_API_URL` and `WXT_DASHBOARD_URL` set to the real addresses, then `npm run zip` for the store packages.
- **Before release:** publish a privacy policy and check the claims on the landing page.

## What it does not do

It will not add a skill, employer, tool, number or outcome that is not already in your resume. That is enforced by code, not by asking the model:

- Every rewritten bullet must cite the source bullet it came from. No citation, or one it barely overlaps with, and your original is restored.
- Every proper noun, tool and number in the output is checked against your resume. Anything unattested is highlighted for you to decide on.
- Skills can only be re-ordered, never added to.
- Things the job wants that you don't have are listed separately as gaps.

## Models

- **Managed:** JumpJob runs the model and you spend credits.
- **Your own key** (Gemini, OpenAI or Anthropic): entered in the extension's settings. It goes only to the provider.
- **Local:** Ollama on your own computer.

## Credits

The layout and structure take ideas from these projects. No code was copied from them.

- [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin), MIT: dashboard shell, settings, tables
- [shadcn-ui/ui](https://github.com/shadcn-ui/ui), MIT: component styling
- [wxt-dev/wxt](https://github.com/wxt-dev/wxt) and [wxt-dev/examples](https://github.com/wxt-dev/examples), MIT: extension structure

Libraries in use include Next.js, React, Tailwind CSS, TanStack Query, zod and WXT (MIT), dnd-kit (MIT) and Lucide icons (ISC).

# JumpJob web app

Next.js 16, TypeScript, Tailwind CSS 4 and TanStack Query. It needs Node 20.9 or newer.

## Run locally

Start the backend first (**Run webapp** in VS Code), then:

```bash
cd client
nvm use 24
npm install
npm run dev      # http://localhost:3000
```

Or choose **Run client** in the VS Code Run panel.

The browser calls `/api` on this app, and `src/proxy.ts` forwards it to the backend at
`API_URL` (default `http://localhost:8080`). The backend therefore needs no CORS setting.

The refresh token is an httpOnly cookie the backend sets on `/api/v1/auth`; the access token is
held in memory only. The cookie is marked `Secure` unless the backend runs with `ENV=local`, so a
deployed dashboard must be served over HTTPS.

## Layout

| Folder | What is in it |
|---|---|
| `src/app` | one folder per page; `(app)` holds the signed-in pages, and its `layout.tsx` the sidebar |
| `src/api` | the web sign-in session and data hooks, on top of the client in `src/components/common/shared` |
| `src/components/atoms` | button, input, badge, card, logo |
| `src/components/molecules` | field, alert, empty state, stat card, tabs, PDF drop and preview, provider picker |
| `src/components/common` | applications table, job board, resume editor |
| `src/context` | query client, toast and confirm dialog, theme |

### Shared code

`src/components/common/shared` is also used by the extension and the phone app. It has no build step
or dependencies of its own; each app compiles it and supplies `zod`.

- `client.ts`, `schemas.ts`, `social.ts`, `errors.ts`: the typed API client, sign-in and error messages.
  Tests are in `extension/tests/api-client.test.ts`.
- `llm.ts`: calls a model with the user's own key. `plans.ts`: plans and prices.
- `scenes.ts`: what the suitcase does on each loading page. `web/` draws it, and the animated logo, for
  the dashboard and the extension. The phone app draws the same scenes itself.

## Deploy to Azure

The app is one container that listens on port 3000. The backend must be hosted too.

```bash
# from the repository root
az acr build --registry <registry> --image jumpjob-web client
az containerapp up --name jumpjob-web --image <registry>.azurecr.io/jumpjob-web \
  --ingress external --target-port 3000 --env-vars API_URL=https://<backend host>
```

Then:

1. Add `app.jumpjob.in` as a custom domain on the container app. Azure shows the CNAME and TXT
   records to create at the domain's DNS provider, and issues the certificate.
2. Set `TRUSTED_PROXY_HOPS` on the backend, so its per-IP limits see the visitor and not this
   app. Count the proxies in front of the backend and confirm with the `remoteAddr` in its
   request logs.
3. For Google and GitHub sign-in, register `https://app.jumpjob.in/auth/callback`
   (and `http://localhost:3000/auth/callback` for local use) as redirect URLs.

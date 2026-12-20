# JumpJob extension

WXT, React, TypeScript and Tailwind CSS 4, for Chrome, Brave and Firefox. It needs Node 24.

```bash
cd extension
npm install
npm run build            # dist/chrome-mv3    (Chrome, Brave)
npm run build:firefox    # dist/firefox-mv3
npm run dev              # rebuilds and reloads while you edit
```

Load it: `chrome://extensions` or `brave://extensions` → Developer mode → **Load unpacked** →
`dist/chrome-mv3`. Firefox: `about:debugging` → This Firefox → **Load Temporary Add-on** →
`dist/firefox-mv3/manifest.json`.

## Settings at build time

| Variable | Default |
|---|---|
| `WXT_API_URL` | `http://localhost:8080` |
| `WXT_DASHBOARD_URL` | `http://localhost:3000` |

## How it is put together

| Path | What it is |
|---|---|
| `src/entrypoints/background.ts` | the only code that holds the sign-in and calls JumpJob or a model |
| `src/entrypoints/launcher.content` | the button on job pages; it opens the panel in an iframe |
| `src/entrypoints/{panel,popup,sidepanel}` | one panel, three places |
| `src/entrypoints/welcome` | set-up steps, opened once after installing |
| `src/entrypoints/options` | your API keys, local model, hidden and added sites |
| `src/lib` | messages, page reading, tailoring with your own key or a local model |
| `src/ui` | the panel: a first screen of boxed rows, each opening its own screen |
| `../client/src/components/common/shared` | the API client, shared with the dashboard |
| `../client/src/components/common/shared/web` | the animated logo and loaders, shared with the dashboard |

The extension only does what belongs beside a job posting. Resumes, the job tracker, plans and
account settings are on the dashboard; the panel links there.

Sign-in forms and keys are only ever typed into extension pages, never into a web page. API keys
stay in the browser's extension storage and are sent only to their provider.

The button appears on the job boards in `src/lib/sites.ts`. On any other site, open the toolbar
popup and choose **Show button on this site**.

## Tests

```bash
npm run typecheck
npm test                 # API client and tailoring, against mocks
npm run test:e2e         # a real browser
```

The browser test needs `npx playwright install chromium` once, the backend and dashboard running,
and a build made for them:

```bash
WXT_API_URL=http://localhost:8080 WXT_DASHBOARD_URL=http://localhost:3000 \
  WXT_EXTRA_MATCH='http://127.0.0.1/*' npm run build
npm run test:e2e
```

It creates a throwaway account, so point it at a local database. Rebuild afterwards, without
`WXT_EXTRA_MATCH`.

# shared

Used by the dashboard, the extension and the phone app. `llm.ts` calls a model with the user's
own key. `scenes.ts` says what the suitcase does on each loading page; `web/` draws it, and the
animated logo, for the dashboard and the extension. The phone app draws the same scenes itself.

The typed API client used by the dashboard and by `extension/`, which imports it from here: response schemas (zod), sign-in with
PKCE, token refresh and error messages. It is plain source with no build step or dependencies of
its own; each app compiles it and supplies `zod`. Its tests are in `extension/tests/api-client.test.ts`.

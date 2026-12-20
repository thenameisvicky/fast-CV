# shared

Used by the dashboard, the extension and the phone app. `llm.ts` calls a model with the user's
own key.

The typed API client used by the dashboard and by `extension/`, which imports it from here: response schemas (zod), sign-in with
PKCE, token refresh and error messages. It is plain source with no build step or dependencies of
its own; each app compiles it and supplies `zod`. Its tests are in `extension/tests/api-client.test.ts`.

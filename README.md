# gatekeeper-ui

The admin web app for **gatekeeper**, the identity service shared by all the owner's apps
([gatekeeper-be](../gatekeeper-be)). An admin uses it to approve new users, manage their access
and roles per application, reset passwords, and register applications and their OAuth2 clients.

It's a client of the `gatekeeper` application: the admin logs in on gatekeeper's own login page
(authorization code + PKCE) and the app calls gatekeeper's admin API with the access token.

React 19, TypeScript, Vite, React Router.

- [FEATURES.md](FEATURES.md): what is done and what comes next.
- [CLAUDE.md](CLAUDE.md): the project's decisions, working rules and React best practices.
- [gatekeeper-be/INTEGRATION.md](../gatekeeper-be/INTEGRATION.md): the API and login contract.

## Run locally

**Needs:** Node 22.22 or newer (the current LTS, 26, is used), and gatekeeper running locally
(`http://localhost:8081`, see gatekeeper-be's README).

```bash
npm ci        # install the exact versions from package-lock.json
npm run dev   # http://localhost:5174
```

The dev server always runs on port `5174` (`5173` is mybudget's web app): gatekeeper's
registered redirect URIs name this port, so it refuses to start if the port is taken.

Local settings are in `.env.development`:

| Setting | Local value | What |
|---|---|---|
| `VITE_GATEKEEPER_URL` | `http://localhost:8081` | gatekeeper's issuer URL, also its API's base URL |
| `VITE_CLIENT_ID` | `gatekeeper-admin` | This app's OAuth2 client id in gatekeeper |

The app stops at startup with a clear error if one is missing.

## Checks

```bash
npm run lint           # oxlint (warnings fail too)
npm run format:check   # Prettier (npm run format fixes it)
npm run test           # unit tests, Vitest (npm run test:watch while working)
npm run build          # type check and production build into dist/
```

### Browser checks (Playwright)

The login flow in a real browser, against the locally running gatekeeper: log in on
gatekeeper's page, reload (back without the password), log out (refresh token revoked, then
gatekeeper asks for the login again). Playwright's own Chromium, with no profile and no access
to any host but `localhost`. It starts `npm run dev` itself (or uses the one already running).

It logs in with a local admin account, given only as environment variables (never written in a
file):

```powershell
npx playwright install chromium   # once: Playwright's own Chromium
$env:E2E_ADMIN_EMAIL = 'admin@example.com'; $env:E2E_ADMIN_PASSWORD = '...'
npm run e2e
```

Failure screenshots go to `test-results/` (ignored by git). Traces are off: they would record
the typed password.

## Deploy

Every step and setting a deployment needs. Completed by the *README and deployment guide*
feature; later features add to it here.

### Register the admin UI in gatekeeper

The admin UI is a public client of gatekeeper's own `gatekeeper` application. Each
environment gets its own registration, made as data through the admin API (never by editing
gatekeeper's config or SQL). Replace `<admin-host>` with the host the admin UI is served from.

1. Register the client (as an admin, from Postman until this UI can do it):
   `POST /api/v1/applications/gatekeeper/clients`
   ```json
   { "clientId": "gatekeeper-admin", "name": "Gatekeeper Admin",
     "redirectUris": ["https://<admin-host>/callback"],
     "postLogoutRedirectUris": ["https://<admin-host>/"],
     "scopes": ["openid", "profile", "email"] }
   ```
   Build the UI with `VITE_CLIENT_ID` set to the same `clientId`.
2. Add `https://<admin-host>` to gatekeeper's `GATEKEEPER_CORS_ALLOWEDORIGINS` (comma
   separated), so the browser can call the token endpoint.

Locally the same client is registered with `http://localhost:5174/callback` and
`http://localhost:5174/`; `http://localhost:5174` is already in gatekeeper's local
`gatekeeper.cors.allowed-origins`.

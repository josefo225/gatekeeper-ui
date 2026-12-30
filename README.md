# gatekeeper-ui

[![Tests](https://github.com/josefo225/gatekeeper-ui/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/josefo225/gatekeeper-ui/actions/workflows/tests.yml)

The admin web app for **gatekeeper**, the identity service shared by all the owner's apps
([gatekeeper-be](https://github.com/josefo225/gatekeeper)). gatekeeper keeps the users, their passwords and their
access to each app; this UI is where an admin manages all of it from the browser, instead of
calling the admin API from Postman.

- [FEATURES.md](FEATURES.md): what is done and what comes next.
- [CLAUDE.md](CLAUDE.md): the project's decisions, working rules and React best practices.
- [gatekeeper-be/INTEGRATION.md](https://github.com/josefo225/gatekeeper/blob/main/INTEGRATION.md): the API and login contract
  this app follows (endpoints, shapes, error codes).

## What an admin can do

- **Users:** list them (filters by name, email and status, sorting and paging kept in the URL),
  see who is *waiting for access* (signed up, no access yet), create a user with a temporary
  password, edit a user's name and email, deactivate and reactivate them.
- **Access:** grant a user access to an application with roles (free text, e.g. `USER`,
  `ADMIN`), change the roles, revoke the access.
- **Passwords:** set a temporary password for a user; gatekeeper asks them to change it at the
  next login. The admin types it (12–128 characters); the UI never generates or shows it back.
- **Applications:** list, create (a fixed code and a name), rename, close (stops all its
  clients) and reopen. `gatekeeper` itself can't be closed.
- **Clients:** the OAuth2 clients of each application (the web or mobile apps that log in
  through gatekeeper): register, edit (name, redirect URIs, scopes) and delete.

![Users page: the users, their applications and roles](docs/users.png)

![A user's access: the roles in each application](docs/user-access.png)

The people in these screenshots are invented.

It never shows a login form and never handles an admin's own password: those pages are
gatekeeper's.

## How it works

```
 Browser (this app, static files)                  gatekeeper (http://localhost:8081)
 ───────────────────────────────                   ──────────────────────────────────
 1. not logged in ── redirect ───────────────────▶ login page (authorization code + PKCE)
 2. /callback ◀───── code ─────────────────────── 
    exchanges the code for tokens ──────────────▶ /oauth2/token
 3. pages call the admin API with the token ────▶ /api/v1/** (needs the ADMIN role)
```

- **Login:** the app is a public OAuth2 client (`gatekeeper-admin`) of gatekeeper's own
  `gatekeeper` application. It uses the certified OIDC library `oidc-client-ts`: authorization
  code with PKCE, silent renewal with the refresh token, and on logout the refresh token is
  revoked and gatekeeper's session ended.
- **Tokens live only in memory**, never in `localStorage` or `sessionStorage`. After a reload
  the app sends the admin to gatekeeper again, and gatekeeper's session brings them straight
  back without the password.
- **Admins only:** the app checks the access token's `roles` contains `ADMIN` and otherwise
  shows "not an admin" with a logout button. That check is for display only: the API enforces
  it (`403`).
- **API calls** go through one small module over `fetch`: bearer token, an `X-Request-Id` per
  request, JSON, and every error turned into one `ApiError`. A `401` gets one silent renewal
  and a retry, then the login.
- **Errors** are translated by their `code` (never by parsing the English `detail`); field
  errors are shown next to their field; every error shows its *Error id* (the request id) for
  support. Updates send back the `version` they loaded: if someone else changed the data
  (`409`), the page says so and reloads it.
- **No backend logic here:** the UI shows what the API returns and lets the API refuse (e.g.
  "can't remove the last admin"). This repository never changes the backend; when the UI needs
  something the API lacks, it becomes a gatekeeper-be feature first.

## Stack

| What | Choice |
|---|---|
| Language and UI | React 19 + TypeScript (strict), built with Vite |
| Routing and data | React Router (data mode): route `loader`s load each page's data, `action`s save it |
| Login | `oidc-client-ts` |
| API | the browser's `fetch`, through `src/api/api.ts` (no axios, no state library) |
| Styling | plain CSS: design tokens in `src/index.css` plus CSS modules; dark theme (default) and light theme, purple as the main color; own icons in `src/components/Icon.tsx` (no component or icon library) |
| Translations | one TypeScript object per language in `src/i18n/` and a small `t(key, args)` (English for now) |
| Tests | Vitest + React Testing Library (unit), Playwright (login flow in a real browser) |
| Lint and format | oxlint, Prettier |
| Deployment | static files; a Docker image with nginx (see *Deploy*) |

Versions: Node's active LTS, and the latest stable release of every library (see CLAUDE.md,
*Versions*).

## Project layout

```
src/
  main.tsx            entry: applies the saved theme, creates the router
  routes.tsx          every route (pages, loaders, actions)
  config.ts           the settings (VITE_GATEKEEPER_URL, VITE_CLIENT_ID)
  index.css           design tokens (dark and light themes) and base element styles
  auth/               login, callback, logout, "not an admin" (oidc-client-ts UserManager)
  api/                fetch wrapper, ApiError, runAction (the actions' result)
  i18n/               English messages, t(), error translation, date formatting
  layout/             header and navigation, theme switch, error and not-found pages
  users/              users list, user page, access, password reset, new user
  applications/       applications list and page, clients
  components/         shared pieces (back link, badges, icons, confirm dialog, errors, paging)
  test/               test setup and helpers (mocked fetch and login)
e2e/                  Playwright browser checks
public/               favicon
Dockerfile            production image (build, then nginx)
nginx/                nginx site config (SPA fallback, cache and security headers)
compose.yaml          runs the production image locally
```

A component, its CSS module and its test live side by side.

## Run locally

**Needs:** Node 22.22 or newer (the current LTS, 26, is used), and gatekeeper running locally
on `http://localhost:8081`. Without a JDK, gatekeeper-be's Docker Compose runs it:

```bash
git clone https://github.com/josefo225/gatekeeper.git ../gatekeeper-be   # once
cd ../gatekeeper-be && docker compose up -d --build   # PostgreSQL and gatekeeper
```

**First time only, register this app in the local gatekeeper** (as data, through the admin API
from Postman, logged in as gatekeeper's first admin; see gatekeeper-be's README):
`POST /api/v1/applications/gatekeeper/clients`

```json
{ "clientId": "gatekeeper-admin", "name": "Gatekeeper Admin",
  "redirectUris": ["http://localhost:5174/callback"],
  "postLogoutRedirectUris": ["http://localhost:5174/"],
  "scopes": ["openid", "profile", "email"] }
```

`http://localhost:5174` is already an allowed origin in gatekeeper's `local` profile. The
registration lives in gatekeeper's database, so it survives restarts (not `docker compose
down -v`, which deletes the data).

Then:

```bash
npm ci        # install the exact versions from package-lock.json
npm run dev   # http://localhost:5174
```

Log in with an account that has the `ADMIN` role in the `gatekeeper` application (the first
admin from gatekeeper's initial data, at first).

The dev server always runs on port `5174` (`5173` is mybudget's web app): the registered
redirect URIs name this port, so it refuses to start if the port is taken.

### Settings

| Setting | Local value | What |
|---|---|---|
| `VITE_GATEKEEPER_URL` | `http://localhost:8081` | gatekeeper's issuer URL, also its API's base URL |
| `VITE_CLIENT_ID` | `gatekeeper-admin` | this app's OAuth2 client id in gatekeeper |

Local values are in `.env.development` (tests use the fake ones in `.env.test`). The app stops
at startup with a clear error if one is missing. They end up in the browser bundle: never put
a secret in a `VITE_` variable (a public client has none anyway).

## Checks

```bash
npm run lint           # oxlint (warnings fail too)
npm run format:check   # Prettier (npm run format fixes it)
npm run test           # unit tests, Vitest (npm run test:watch while working)
npm run build          # type check and production build into dist/
```

Unit tests render pages in a memory router with their real loaders and actions, and mock only
`fetch`: no real gatekeeper is called.

GitHub runs these four checks on every pull request and on every change in `main`
([tests.yml](.github/workflows/tests.yml)). The browser checks below are not included: they need
gatekeeper running.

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

Every step and setting a deployment needs. Later features add to it here.

The admin UI is **static files** (HTML, JS, CSS) with no server code: any static host works if
it meets the requirements below. The repository includes a Docker image (nginx) that does.

### 1. Register the admin UI in gatekeeper

The admin UI is a public client of gatekeeper's own `gatekeeper` application. Each
environment gets its own registration, made as data through the admin API (never by editing
gatekeeper's config or SQL). Replace `<admin-host>` with the host the admin UI is served from.

1. Register the client (as an admin: from Postman for the first environment, or from an
   admin UI already running elsewhere, *Applications → gatekeeper → Register a client*):
   `POST /api/v1/applications/gatekeeper/clients`
   ```json
   { "clientId": "gatekeeper-admin", "name": "Gatekeeper Admin",
     "redirectUris": ["https://<admin-host>/callback"],
     "postLogoutRedirectUris": ["https://<admin-host>/"],
     "scopes": ["openid", "profile", "email"] }
   ```
   Build the UI with `VITE_CLIENT_ID` set to the same `clientId`.
2. Add `https://<admin-host>` to gatekeeper's `GATEKEEPER_CORS_ALLOWEDORIGINS` (comma
   separated), so the browser can call the token endpoint and the admin API.
3. The admins log in with accounts that have the `ADMIN` role in the `gatekeeper` application.

Locally the same client is registered with `http://localhost:5174/callback` and
`http://localhost:5174/`; `http://localhost:5174` is already in gatekeeper's local
`gatekeeper.cors.allowed-origins`.

### 2. Build

The settings are read **at build time** and baked into the bundle, so each environment has its
own build:

```bash
npm ci
VITE_GATEKEEPER_URL=https://<gatekeeper-host> VITE_CLIENT_ID=gatekeeper-admin npm run build
# PowerShell: $env:VITE_GATEKEEPER_URL = '...'; $env:VITE_CLIENT_ID = '...'; npm run build
```

The result is in `dist/`: `index.html`, `favicon.svg` and `assets/` (file names with a
content hash).

### 3. Serve it

Whatever serves `dist/` must:

- **Fall back to `index.html`** for every path that is not a file (`/users/42`, `/callback`):
  the routes exist only in the browser.
- **Cache:** `index.html` with `Cache-Control: no-cache` (a new deployment is picked up at the
  next load); `assets/*` for a year (`public, max-age=31536000, immutable`).
- **Send the security headers**, above all this Content-Security-Policy (with gatekeeper's
  URL):
  ```
  default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:;
  font-src 'self'; connect-src 'self' https://<gatekeeper-host>; object-src 'none';
  base-uri 'self'; form-action 'self'; frame-ancestors 'none'
  ```
  plus `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
  `X-Frame-Options: DENY`. The login itself is a full-page redirect to gatekeeper, so it needs
  nothing more; `connect-src` allows the token, revocation and API calls.
- **HTTPS only.** The host or the reverse proxy in front of it terminates TLS, redirects HTTP
  to HTTPS and sends `Strict-Transport-Security: max-age=31536000`. The redirect URIs
  registered in gatekeeper use `https://`.

[nginx/default.conf.template](nginx/default.conf.template) does all of this except TLS, and is
the reference for another server.

### 4. Docker image

The [Dockerfile](Dockerfile) builds the app (Node) and serves `dist/` with nginx's official
unprivileged image (non-root, port **8080**), with the config above. The settings are build
arguments, and the build fails if one is missing:

```bash
docker build \
  --build-arg VITE_GATEKEEPER_URL=https://<gatekeeper-host> \
  --build-arg VITE_CLIENT_ID=gatekeeper-admin \
  -t gatekeeper-ui .
docker run -d -p 127.0.0.1:8080:8080 gatekeeper-ui   # behind the HTTPS reverse proxy
```

`VITE_GATEKEEPER_URL` also goes into the CSP's `connect-src`, so it is set in one place. To
update, build a new image and replace the container; to roll back, run the previous image.

### 5. Try the production image locally

[compose.yaml](compose.yaml) builds the image with the local settings and serves it on
`http://localhost:5174`, against the local gatekeeper. Same port as the dev server, so the
local registration and CORS origin work unchanged: stop `npm run dev` first.

```bash
docker compose up -d --build   # http://localhost:5174
docker compose down            # stop and remove the container
```

### 6. After the first deployment

- Log in, open a user and an application, and check the browser console shows no CSP errors.
- Once the admin UI does everything that was done from Postman, retiring gatekeeper's `postman`
  client is the owner's choice: delete it from *Applications → gatekeeper* (or the admin API).

## Troubleshooting

- **`Port 5174 is already in use`:** another dev server or the compose container is running.
  Stop it (`docker compose down`), or find the process listening on 5174.
- **gatekeeper says the redirect URI is invalid:** the client's registered redirect URIs don't
  match `<origin>/callback` exactly (scheme, host, port).
- **Login works but every API call fails with a CORS error:** the app's origin is missing from
  gatekeeper's allowed origins (`GATEKEEPER_CORS_ALLOWEDORIGINS`).
- **"Not an admin":** the account has no `ADMIN` role in the `gatekeeper` application. Another
  admin grants it on the user's page.
- **Logged out after gatekeeper restarts locally:** its `local` profile generates a new signing
  key at each start, so old tokens stop working; log in again.

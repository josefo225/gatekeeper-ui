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

## Deploy

Every step and setting a deployment needs. Completed by the *README and deployment guide*
feature; later features add to it here.

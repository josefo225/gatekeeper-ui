# Features

Work on one feature at a time, in the order listed. New features discovered during a session
go into Phase 2 (or into Phase 1 only if the goal can't be met without them).

Status: `[ ]` todo · `[~]` in progress · `[x]` done

## Phase 1 — the admin UI replaces Postman

The goal: an admin logs in through gatekeeper and does everything the admin API offers
(`../gatekeeper-be/INTEGRATION.md`, *Admin API*) from the browser, so gatekeeper's Phase 1
("Admin UI") is done and the `postman` client can be retired.

- [x] **Project setup:** Vite + React + TypeScript (strict) on Node 22.22+, dev server on port
      `5174`; React Router (data mode); oxlint + Prettier; Vitest + React Testing Library; `config.ts`
      reading `VITE_GATEKEEPER_URL` and `VITE_CLIENT_ID` (`.env.development` with the local
      values); the folder layout from `CLAUDE.md`; one global CSS file; `README.md` (what it
      is, run locally, tests, and an empty *Deploy* section); `.gitignore`. Scripts `dev`,
      `build`, `preview`, `lint`, `test`.
- [x] **Register the admin UI in gatekeeper (local):** data through the admin API from Postman,
      no code here: client `gatekeeper-admin` of the `gatekeeper` application (redirect
      `http://localhost:5174/callback`, post-logout `http://localhost:5174/`, scopes
      `openid profile email`). Needs from **gatekeeper-be**: `http://localhost:5174` added to
      the local `gatekeeper.cors.allowed-origins` (a gatekeeper-be change, asked there). The
      production registration goes to the README's *Deploy* section.
- [x] **Login and logout:** `oidc-client-ts` `UserManager` as in `CLAUDE.md` (tokens in memory,
      silent renew with the refresh token, revoke on logout); `/callback` route returning to the
      page the admin was on; every other route needs a logged-in user (sends to gatekeeper
      otherwise); "not an admin" page when `roles` lacks `ADMIN`; renewal failure → logged out;
      admin's name and logout in the header. Playwright check of login, reload and logout
      against the local gatekeeper.
- [x] **API module and errors:** `fetch` wrapper (base URL, bearer token, `X-Request-Id`,
      JSON, `ApiError` with status, `code`, `args`, field `errors`, `requestId`); `401` → one
      silent renew and retry, then login; `403` → "not an admin"; translation files with
      `t(key, args)` and a message for every error and field code in INTEGRATION.md; shared
      pieces to show an error (with "Error id"), field errors next to inputs, and the
      `409` "changed elsewhere, reloaded" message. Unit tests.
- [x] **Layout and navigation:** header (app name, admin's name, logout), navigation between
      *Users* and *Applications*, a "waiting for access" count or link, a not-found page,
      loading and empty states, a confirmation dialog for destructive actions. Simple and
      usable on a laptop screen; no mobile layout needed.
- [x] **Users list:** paged table (`GET /users`): name, email, active, applications with
      roles, "must change password"; filters `name`, `email`, `active`, and a *Waiting for
      access* view (`hasAccess=false`, the default landing page); sorting and paging (`page`,
      `size`, `sort`) kept in the URL, so a reload or a link keeps the view. An empty state
      (no users match, nobody waiting), moved here from *Layout and navigation*.
- [x] **User detail and access:** `GET /users/{id}`: details and audit fields (created,
      updated, by whom); deactivate / reactivate (`PATCH /active`, with confirmation); the
      grants: grant access to an application with roles (`POST /access`, application picked
      from the open applications), change the roles (`PUT`), revoke (`DELETE`, with
      confirmation). Handles `user.selfDeactivation`, `access.lastAdmin`, `access.exists` and
      `conflict.version`. Roles are free text (1–20 names, 1–50 characters each).
- [x] **Password reset:** on the user detail, the admin types a temporary password (12–128
      characters, with a confirmation field) and sends it (`PUT /users/{id}/password`); the
      fields are cleared, the password is never shown again, and the page explains the user
      must change it at the next login. Shows `passwordChangeRequired` on the user.
- [x] **Create and edit users:** create a user (email, name and a temporary password, 12–128
      characters with a confirmation field; no access until granted) and edit a user's name and
      email on the user detail (with version). Uses gatekeeper-be's "Admin API — create and
      edit users" (`POST /users`, `PUT /users/{id}`, `user.emailTaken`). Moved here from
      Phase 2 (the owner's choice).
- [x] **Minor visual changes:** small usability fixes (the owner's list, plus the improvements
      agreed in the feature's plan):
      - A "back" link on every page below a list (a user, a new user; later an application, a
        client), back to the list as it was (filters, sorting, page). A standard for every new
        page (CLAUDE.md, *Page standards*).
      - The users list's status filter reloads the list as soon as it changes (no search
        button needed), and its default is *Active only* (`active=any` for every status); the
        "waiting for access" count counts active users only, as its list shows.
      - A browser tab title per page ("Ana · Users · gatekeeper admin").
      - The user page's sections in order: details, name and email, access, grant access,
        password, and the account status (deactivate / reactivate) last; "(inactive)" next to
        an inactive user's name.
      - Name and email's Save enabled only once a value changes.
      - A "created" message on a new user's page.
- [x] **Applications:** paged list (`GET /applications`, filters `name`, `active`), create
      (code + name; code rules shown in the form and fixed after creation), rename (`PUT`, with
      version), close / reopen (`PATCH /active`, with a warning that closing stops every client
      of the app; `gatekeeper` can't be closed). Handles `application.codeTaken`,
      `application.gatekeeperRequired`, `conflict.version`. An empty state when no application
      matches (shared with the users list's, extracted at this second use, with the sort
      headers, paging and list parameters). Same standards as the users pages: status filter
      reloading at once and defaulting to *Open only*, back links, tab titles, Save enabled
      only after a change.
- [x] **Clients:** on the application page, its clients (`GET /applications/{code}/clients`);
      register (client id, name, 1–5 redirect URIs, 0–5 post-logout URIs, scopes with `openid`
      always on), edit (`PUT`: name, URIs, scopes), delete (`DELETE`, with a confirmation that
      it's final and logs out that client's users). Handles `client.clientIdTaken`,
      `client.invalidRedirectUri`, `client.invalidScope`, `application.inactive`. Warns before
      deleting the client the admin UI itself uses. URIs typed one per line; a client page per
      client (back link, tab title, Save enabled only after a change); no register link while
      the application is closed. Also made three users-list tests wait for the page to be
      drawn (they failed now and then on busy runs).
- [x] **Visual style:** a consistent look for the whole interface: colors, typography,
      spacing, buttons (primary, secondary, danger), inputs, tables, dialogs, messages and the
      header, in plain CSS (global variables for the colors and sizes; no component library).
      Keeps the contrast and visible focus that accessibility needs.
- [x] **README and deployment guide:** complete *Deploy* section: production build
      (`npm run build`, static files in `dist/`), the environment variables at build time, how
      to serve it (any static host, with every route falling back to `index.html`), HTTPS, a
      Content-Security-Policy, the production client registration in gatekeeper (redirect URIs)
      and the origin to add to gatekeeper's `GATEKEEPER_CORS_ALLOWEDORIGINS`. A Dockerfile
      (build, then a static server with the `index.html` fallback) and a `compose.yaml` to run
      the built app locally against the local gatekeeper. Then retiring the `postman` client is
      the owner's choice.

## Phase 2 — extras

Not needed for the goal; done after the admin UI is live, in any order the owner chooses.
Several need a gatekeeper-be feature first.

- [ ] **Automatic tests on GitHub and repository page** (started, then paused by the owner on
      2026-12-29): GitHub runs the tests on every pull request and on every change in `main`,
      and the repository's page says what the project is, because it is part of the owner's
      portfolio.
      - **Done so far:** `.github/workflows/tests.yml` was written on 2026-12-29. It has never
        run on GitHub. It runs `npm ci`, lint, format check, unit tests and build. The
        Playwright checks in `e2e/` are not included: they need gatekeeper and its data running.
      - **Result:** In two clean Linux containers with 4 processors, one run passed (201 tests)
        and the other failed in one test.
      - **Fix first the test that fails at random:** `src/users/UserPage.test.tsx`, "revokes
        after asking, then moves the focus to the access section". Its last line checks
        `toHaveFocus()` without waiting, but `UserPage` moves the focus in a `useEffect`, a
        moment after the message appears. Wrap that check in `await vi.waitFor(() => …)`. The
        change was tried only in a temporary copy, and the focus check did not fail there. See
        also *Intermittent Vitest suite error*: it can appear right after an install, and GitHub
        installs every time.
      - **To continue:** use a new branch from an updated `main`, check the latest versions of
        the `actions/…` in the file, open the PR and check that the tests pass there. Then mark
        this feature `[x]`.
      - **GitHub page:** the repository `gatekeeper-ui` has no description or topics. Proposed
        ones, not approved or published yet. Description: "Admin web app for gatekeeper: manage
        users, applications and access. React, TypeScript and plain CSS, with no component
        library." Topics: react, typescript, vite, react-router, openid-connect,
        admin-dashboard, accessibility, vitest, playwright.
      - **Costs:** free while the repository is public and uses the standard machine
        (`ubuntu-latest`). The larger machines are always paid. Don't save files from the tests,
        because the storage can cost money.
- [ ] **My account:** the admin's own name and password (needs gatekeeper-be's "Me"
      endpoints).
- [ ] **Audit log view:** who granted, revoked, deactivated, when (needs gatekeeper-be's "Audit
      log").
- [ ] **Second language:** a Spanish translation file next to the English one, and a language
      picker (or the browser's language).
- [ ] **Intermittent Vitest suite error:** sometimes every test file fails with "Vitest failed to
      find the current suite" (at `afterEach` in `src/test/setup.ts`), usually on the first run
      after a batch of file changes (an install, a checkout, a Prettier write); the next run
      passes. Not reproducible on demand. Leads: Vite's caches in `node_modules/.vite`, and an
      orphaned Vite dev server watching the same files (one was running unseen during several
      of the failures).
- [ ] **Role suggestions:** suggest role names already used in an application when granting
      access (still free text). Needs the roles in use from the API.
- [x] **Frontend playbook:** CLAUDE.md as the template for the owner's other React frontends:
      what is generic and what is *(gatekeeper-ui only)*, the gaps in login, data loading and
      page standards, the pitfalls already hit, the deployment pattern, local tooling notes,
      working in the backend's repository, and a *Starting a new frontend project* checklist.

## Not planned

- A login, signup or "change password" form in this app: those pages are gatekeeper's own.
- Mobile app (Capacitor): the admin UI is web only.
- Keeping tokens in `localStorage` or `sessionStorage` to survive reloads: gatekeeper's session
  already brings the admin back without the password.

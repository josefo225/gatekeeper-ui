# gatekeeper-ui

Admin web app for **gatekeeper**, the identity service shared by all the owner's apps
(backend: `../gatekeeper-be`). An admin uses it to approve new users, manage their access and
roles per application, reset passwords, and register applications and their OAuth2 clients.
It replaces the use of the admin API from Postman.

It is a **client of the `gatekeeper` application**: it logs in through gatekeeper's own login
page (authorization code + PKCE) and calls gatekeeper's admin API (`/api/v1/**`) with the
access token. It never shows a login form and never handles a user's own password.

**This file is also the template for the owner's other React frontends** (web apps that log in
through gatekeeper and call their own backend). Copy it to a new project and follow
*Starting a new frontend project* at the end. Everything applies to every frontend except
what is marked *(gatekeeper-ui only)*: replace those parts with the new app's own (its name,
port, client id, backend contract, roles and pages).

## Main principles (always apply)

1. **Keep it simple.** Before proposing any solution, check it against this principle first.
   Pick the simplest option that works: no extra layers, no state library, no component
   library or abstraction "for later". If a more complex option seems necessary, explain why
   the simple one is not enough.
2. **Security first, but standard.** This app administers every user of every app. Use a
   certified OIDC library (`oidc-client-ts`) for the login; never write the OAuth flow, token
   handling or crypto by hand. When simplicity and security conflict, explain the trade-off
   and let the owner decide.
3. **Work by features.** All work is organized as features listed in [FEATURES.md](FEATURES.md).
   - Work on **one feature at a time**.
   - If a new feature is discovered during a session, add it to `FEATURES.md` (Phase 2,
     unless the Phase 1 goal can't be met without it) and to the session's todo list. Do not
     start it until the current one is finished.
   - When a feature is finished, mark it `[x]` in `FEATURES.md` before the user commits.

## Working rules

- **Exceptions to the rules.** When Claude considers it necessary, it can propose an exception to
  any rule in this file, but it always asks the user first, explains why, and waits for the
  answer. No rule can be skipped with only a warning.
- **Only this repository.** Never work in another repository or project than the one the session
  has open: no file changes, no branches, no git. Reading the others and running them locally is
  fine. The only place outside to write in is the workspace guide (next rule).
- **Important decisions are stored in the workspace guide.** When a decision matters for the
  future, add one line to `../../claude/decisions.md` (date, project, decision, why), and keep
  the detail here.
- **Approval before any file change.** Before creating or modifying any file, describe what
  will be done. For several changes, give a numbered task list. Implement only after the user
  approves it. Unrelated or additional changes found along the way need a new approval.
- **Libraries and tools go in the plan.** While planning a feature, look for libraries, packages
  or tools that can help, and propose the useful ones in the plan (what for, and why it is better
  than doing without it). Never propose or add one during the execution: if one turns out to be
  needed, stop and go back to the plan with the user.
- **One branch per feature.** Never work on `main`. Before starting a new feature, check
  whether `main` has changes to pull from `origin`; if it does, ask the user before pulling.
  Then suggest a branch name (`feature/NNN-short-name`, numbered in sequence) and ask the
  user to confirm it. Once confirmed, create the branch from `main` and do all the feature's
  work there.
- **Git responsibilities.** Never commit: commits are the user's responsibility. Pushing and
  creating pull requests are Claude's, only when the user asks:
  - Push only what the user has committed; if there are uncommitted changes, warn before pushing.
  - Never force-push and never push to `main`; only feature branches.
  - Create PRs against `main` with a summary and test plan. Never merge them.
  - When the work of the plan is complete, suggest a short commit message.
- **The backend's contract is `../gatekeeper-be/INTEGRATION.md`.** Read it before a feature
  that calls the API (endpoints, shapes, error codes, rules). This repository never changes
  the backend. If the UI needs something the API doesn't offer (an endpoint, a field, a
  setting), stop and tell the owner: it becomes a gatekeeper-be feature first.
- **Backend work happens in a session opened in the backend's repository**, following **its**
  CLAUDE.md, never from here. When the UI needs a backend change, describe it for the owner (the
  endpoint, fields, rules and errors), so they can take it to that session.
- **Registrations are data, not configuration.** The admin UI's client, applications, users
  and grants are created through gatekeeper's admin API (from Postman until this UI can do it),
  never by editing gatekeeper's config or SQL, and never with per-item scripts.
- **Deployment notes.** When a feature adds something a deployment needs (an environment
  variable, a redirect URI to register, an origin to allow in gatekeeper's CORS), add it to
  the *Deploy* section of [README.md](README.md) in the same change.
- **Versions: LTS or the latest stable.** Tools with an LTS line (Node) use the **active
  LTS**. Libraries without LTS (React, Vite, TypeScript, React Router, …) use the **latest
  stable release** (npm's `latest` tag), which is the version their authors support. Never
  pre-releases (`alpha`, `beta`, `rc`, `canary`, `next`, `experimental`), never deprecated or
  unmaintained packages. Before adding a package, check its version, that it is maintained and
  that its `engines` accept our Node version. `package-lock.json` is committed and installs
  use `npm ci`. Upgrading a library to a new **major** version is its own feature in
  `FEATURES.md` (read its migration guide first); minor and patch updates can go with any
  feature, with the owner's approval.
- **Keep the local Docker deployment current.** After every finished feature, rebuild and
  restart the app's container (`docker compose up -d --build`), check that it answers on a
  deep link (`curl` a page path: 200), and tell the owner it is updated. The container and
  `npm run dev` share the dev port (5174): before starting the dev server for a feature's
  browser check, stop the container (`docker compose stop`); once the dev server is stopped
  and the port is free, bring the container back with `--build`. Never leave both trying to
  use the port.
- **Temporary fixes are hardcoded** with a `TEMPORARY:` comment that explains what replaces
  them and when. Environment variables are only for settings that will stay.

## Project decisions

### Stack

Same frontend stack as mybudget's web app (React + TypeScript), without Capacitor (the admin
UI is web only):

- **React 19 + TypeScript 7** (strict mode), built with **Vite 8** (from Vite's `react-ts`
  template). **Node 22.22+** (the current LTS, 26, is used; React Router 8 and jsdom need 22.22+), set in
  `package.json` `engines`.
- **Routing:** React Router 8 in **data mode**: one router created with
  `createBrowserRouter` outside the React tree, rendered with `RouterProvider` (from
  `react-router/dom`). Route objects, not JSX `<Routes>`. (`react-router-dom` no longer
  exists: import from `react-router`.)
- **Login:** `oidc-client-ts` (see *Login* below).
- **API calls:** the browser's `fetch` through one small API module (see *API calls*). No
  axios, no data-fetching or state library unless a feature proves it necessary.
- **Styling:** plain CSS (one global file plus CSS modules where a component needs its own).
  No component library for now. Colors, spacing and radii are **design tokens** (CSS variables)
  in `src/index.css`; modules use the tokens, never raw colors. Dark theme is the default, a
  light theme is set by `data-theme="light"` on `<html>` (`src/layout/theme.ts`, the choice kept
  in `localStorage`). Purple is the main color.
- **Icons:** our own, drawn in `src/components/Icon.tsx` (24px grid, thick round strokes with a
  soft duotone fill). Add a new one there in the same style. If drawing them stops being enough,
  the fallback is `lucide-react` (ask first).
- **Tests:** Vitest + jsdom + React Testing Library (+ `user-event`, `jest-dom`) for unit
  tests; Playwright (its own Chromium, see *Testing*) for the login flow in a real browser.
- **Lint:** oxlint (the linter Vite's template ships; much faster than ESLint, same rules) with
  the `react` (includes the hooks rules), `jsx-a11y` and `vitest` plugins. **Format:** Prettier.
- **Deployment:** static files. A two-stage `Dockerfile` (`node` LTS alpine builds, then
  `nginxinc/nginx-unprivileged:stable-alpine` serves `dist/` as non-root on 8080, with the SPA
  fallback, cache rules and security headers/CSP in `nginx/default.conf.template`).
  `compose.yaml` runs that image locally on port 5174. Settings are build arguments. Changes
  to them go in README *Deploy*.
- **React Compiler:** not enabled (Vite's template leaves it off because it slows dev and
  build). Reconsider only if the app gets measurably slow.

### General

- **Language:** everything in code is English (names, comments, file names). Texts shown to
  the user come from the translation files (see *Errors and translation*).
- **Ports (local):** the Vite dev server runs on **`5174`** (`5173` is mybudget's web app).
  gatekeeper runs on `8081` (issuer `http://localhost:8081`).
- **Settings** are Vite environment variables, read in one `config.ts` module:
  `VITE_GATEKEEPER_URL` (the issuer, also the API's base URL) and `VITE_CLIENT_ID`. Local
  values in `.env.development`; production values given at build time (README *Deploy*).
  Never put a secret in a `VITE_` variable: they end up in the browser bundle (and a public
  client has no secret anyway).
- **Folder layout** by feature, kept flat: `src/auth/`, `src/api/`, `src/i18n/`,
  `src/users/`, `src/applications/`, `src/layout/`, `src/components/` (only shared,
  generic pieces). A component, its CSS module and its test live side by side. `src/routes.tsx`
  holds every route (the browser router is built from it in `main.tsx`, tests use a memory
  router); `src/test/setup.ts` runs before every test file.
- **Settings in tests** come from `.env.test` (fake values; no real gatekeeper is called).

### Login

Follow *Login flow (web apps)* and *React setup* in `../gatekeeper-be/INTEGRATION.md`:

- One `UserManager` (`oidc-client-ts`): authority = gatekeeper's issuer, the admin UI's client
  id, `redirect_uri` `<origin>/callback`, `post_logout_redirect_uri` `<origin>/`,
  scope `openid profile email`, `automaticSilentRenew: true`, `revokeTokensOnSignout: true`.
- **Tokens only in memory** (`InMemoryWebStorage`), never `localStorage` or `sessionStorage`.
  After a page reload, `signinRedirect()` again: gatekeeper's session brings the admin back
  without the password.
- **Silent renewal uses the refresh token** gatekeeper gives public clients (rotated on every
  use): no iframe and no `silent_redirect_uri`, so the CSP needs no `frame-src`. If the
  renewal fails, the user is logged out (the "logged out" page with a login button).
- Every route except `/callback` needs a logged-in user: a router **middleware**
  (`requireLogin`) sends an anonymous visitor to `signinRedirect({ state: path })`. The
  callback returns to that path only after `safeReturnPath` checks it is a path inside the
  app (no `//host`, no `/callback`): the state must never become an open redirect.
- `hasAdminRole` decodes the access token with `jwt-decode` **only for display**; the token's
  signature is checked by the API on every call, never in the browser.
- **Admin only** *(gatekeeper-ui only)*: the UI checks the access token's `roles` contains
  `ADMIN` and otherwise shows "not an admin" with a logout button. This is only for display:
  the API enforces it (403). Another app checks its own role names in its own `roles` claim
  (the token's `aud` is the app's application code).
- `/callback` route: `signinRedirectCallback()`, then back to the page the admin was on.
- Logout: `signoutRedirect()` (revokes the refresh token first, then ends gatekeeper's
  session).
- The admin's name and email come from the ID token (`user.profile`).

### API calls

- One `api` module wraps `fetch`: base URL `${VITE_GATEKEEPER_URL}/api/v1`, adds
  `Authorization: Bearer <access token>` and an `X-Request-Id` (a `crypto.randomUUID()` per
  request), sends and reads JSON, and turns every error into one `ApiError` (status, `code`,
  `args`, field `errors`, `requestId`).
- On `401`: try `signinSilent()` once and repeat the request, then `signinRedirect()`.
- On `403` (`auth.forbidden`): show "not an admin".
- **Updates send back the `version`** they loaded. On `409` (`conflict.version`,
  `conflict.data`): tell the admin the data changed, reload it and let them retry.
- Paged lists send `page`, `size`, `sort` and filters as query parameters and read
  `{ content, page: { size, number, totalElements, totalPages } }`.
- The UI **doesn't recalculate or second-guess** the backend's rules: it shows what the API
  returns and lets the API refuse (e.g. "last admin"); it may disable an action the API will
  surely refuse, as a convenience.

### Errors and translation

- The backend writes English only; **the UI translates every message by its `code`**
  (`user.notFound`, `access.lastAdmin`, field codes `NotBlank`, `Size` with `args`), never by
  parsing `detail`. `detail` is only a fallback for an unknown code (also logged to the
  console with the code).
- Translations: one plain TypeScript object per language in `src/i18n/` (key → message with
  `{arg}` placeholders) and one small `t(key, args)` function. No i18n library unless several
  languages and plurals make it necessary. Every error code in INTEGRATION.md's table has a
  message.
- Field errors (`request.validation`) are shown next to their field.
- Every error message shown to the admin includes the **request id** ("Error id: …") for
  support.
- User data (names, emails, role names, application names) is never translated.

### Security rules

- Never log tokens, the `Authorization` header, temporary passwords or form passwords (not
  even with `console.debug`). Password fields are never pre-filled and are cleared after
  sending.
- Render user data only through React's escaping; never `dangerouslySetInnerHTML`.
- Temporary passwords *(gatekeeper-ui only)*: typed by the admin (12–128 characters), sent once, never shown back,
  never generated by the UI.
- Dates from the API (`createdAt`, `updatedAt`) are UTC; show them in the browser's time zone.

## React best practices

Based on the official React docs (*Rules of React*, *You Might Not Need an Effect*,
*Choosing the State Structure*), React Router's data mode and Testing Library's guidance. The
linter enforces part of it; the rest is reviewed by hand.

### Components

- **Function components only**, one exported component per file, file named after it in
  PascalCase (`UserList.tsx`); hooks in `useSomething.ts`. Named exports (`export function
  UserList`), no default exports.
- **Components and hooks are pure:** the same props, state and context always give the same
  output. No side effects while rendering (no API calls, no `Math.random()` or `Date.now()`
  that changes the output, no writing to variables outside the component).
- **Never mutate** props, state, or anything already passed to JSX: create new objects and
  arrays (`{ ...user, name }`, `map`, `filter`, `toSorted`, `toSpliced`).
- **Rules of Hooks:** call hooks only at the top level of a component or custom hook, never in
  conditions, loops, nested functions or after an early `return`. Never call a component as a
  function (`<UserRow />`, not `UserRow()`).
- **Props:** typed with `type UserRowProps = { ... }` next to the component; no `React.FC`.
  `children: ReactNode` when a component wraps content.
- **Keys:** stable ids from the data (`user.id`, `application.code`, `clientId`), never the
  array index for lists that can change.
- **Small and focused:** split a component when it does two things. Extract a shared component
  only at its second real use, not "in case".
- `StrictMode` stays on: its double render and double effects in development reveal bugs.

### State

- **The least state possible:** if a value can be computed from props or other state, compute
  it while rendering; don't store it.
- **One `status`** instead of several booleans that can contradict each other
  (`'idle' | 'saving' | 'saved' | 'error'`, not `isSaving` + `isSaved`).
- **Store ids, not copies** of objects that already live elsewhere (`selectedUserId`, not
  `selectedUser`); keep state flat.
- **Group** values that always change together in one state object.
- **Keep state where it's used**; lift it to the nearest common parent only when two
  components need it. **Context only for app-wide values** (the logged-in user and the
  `UserManager`), never as a general store.
- **The URL is state:** list filters, sorting and paging live in the query string
  (`useSearchParams`), so reloads, links and the back button work.
- **Reset a component's state** by giving it a `key` (`<UserForm key={user.id} />`), not with
  an effect.
- Don't copy a prop into state unless it is only an initial value (name it `initialName`).

### Effects

- **Effects are an escape hatch** to synchronize with something outside React (a browser API,
  a timer, a subscription, a non-React widget). Before writing one, check whether it's needed:
  - Data derived from props or state → compute it while rendering.
  - Something that happens because the user did something → the event handler.
  - Notifying a parent of a change → call its callback in the event handler.
  - Effects that set state to trigger other effects → compute it in render or the handler.
  - Subscribing to an external store → `useSyncExternalStore`.
- Every effect that subscribes, starts a timer or a request **returns a cleanup**.
- Dependency arrays are complete (`react/exhaustive-deps` is an error): never silence it; fix
  the code instead (move the function inside the effect, or out of the component).

### Data loading and saving

- **Route `loader`s load a page's data** and **route `action`s save it** (React Router data
  mode), not `useEffect` + `fetch` in components: no race conditions, no loading flags to
  manage by hand, the page renders with its data, and after an action the router reloads the
  data (revalidation) on its own. Loaders and actions call the `api` module.
- Pending state from the router (`useNavigation`, `useFetcher().state`): show it and **disable
  submit buttons while saving** (no double submits).
- Forms use the router's `<Form method="post">` (or `fetcher.Form` for actions that stay on
  the page, like "revoke" in a table row) and read `FormData` in the action. An action returns
  the API's field errors to show next to the fields.
- Errors a page can't handle (404, 500) go to the route's `errorElement`, which translates
  them by code; errors the admin can fix (validation, 409, 422) are returned by the action and
  shown in the form.
- **The pattern every page follows** (set by the *API module and errors* feature):
  - Loaders call `api.get<T>(path, { query, signal: request.signal })` and return the data; an
    `ApiError` they throw goes to the route's `errorElement` (`ErrorPage`, translated, with the
    error id).
  - Actions read `FormData` and wrap the call in `runAction`, which returns
    `{ status: 'saved', data }` or `{ status: 'error', error }` for errors the admin can act on
    (`0` unreachable, `400`, `409`, `422`) and throws the rest to the `errorElement`. Because
    the action *returns*, the router reloads the page's data after a `409` on its own.
  - The form reads `useActionData<ActionResult<T>>()`: `<ErrorMessage error={…} />` for the
    error, `<FieldError id=… error={error.fieldErrors.name} />` next to each input (with
    `aria-describedby` and `aria-invalid`).

  ```ts
  export async function userLoader({ params, request }: LoaderFunctionArgs) {
    return api.get<User>(`/users/${params.id}`, { signal: request.signal })
  }

  export async function userActiveAction({ params, request }: ActionFunctionArgs) {
    const form = await request.formData()
    return runAction(() =>
      api.patch<User>(`/users/${params.id}/active`, {
        active: form.get('active') === 'true',
        version: Number(form.get('version')),
      }),
    )
  }
  ```
- The `api` module handles `401` (one silent renewal and a retry, then the login) and `403`
  (a renewal, so the layout shows "not an admin" if `ADMIN` is gone); pages don't.
- **Messages after a redirect go in the URL:** an action that creates or deletes and then
  redirects adds a query parameter the next page reads (`/users/{id}?created`,
  `/applications/{code}?clientDeleted={clientId}`), shown in an `<output>`. No flash state.
- **Messages that stay on the page** (a `fetcher.Form` that saved) read `fetcher.data`. A
  fetcher with a `key` loses its data when the component that called `useFetcher` unmounts:
  never put a `key` on that component. To reset a form after a save, key only the inner
  `<fetcher.Form>`, and derive "saved" from the data (e.g. the saved `version` equals the
  loaded one).
- **List filters:** a `<search>` with a GET `<Form>`. A `<select>` (status) submits as soon as
  it changes (`useSubmit`); text filters wait for the Search button. The default value means
  "not filtered" and is left out of the URL (`activeFilter`: missing = active only,
  `any` = every status), so the empty state only says "no match" when the admin chose a
  filter. Changing a filter starts again at page 1.
- **Save is enabled only after a change:** compare the form's current values with the loaded
  ones (as a string key, e.g. `JSON.stringify` of the body, because revalidation gives new
  objects); disabled while saving.

### Performance

- **No `useMemo`, `useCallback` or `memo` by default.** Add one only for a problem measured
  with the React DevTools Profiler, with a comment saying why.
- Split code per route (`lazy` in the route object) only if the bundle gets big; not now.

### TypeScript

- `strict` stays on. **No `any`:** use `unknown` and narrow it (e.g. parsing an error body).
  No `as` casts or `!` to silence errors, except `document.getElementById('root')!`.
- API types (`User`, `Grant`, `Application`, `Client`, `Page<T>`, `ProblemDetails`) are written
  by hand from INTEGRATION.md, in the feature folder that owns them (`users/types.ts`); they
  match the API's JSON exactly (camelCase, dates as ISO strings).
- Fixed value sets as union types (`'openid' | 'profile' | 'email'`), not `enum`
  (`erasableSyntaxOnly` is on). `import type` for types only (`verbatimModuleSyntax`).

### Forms

- Native elements: every input has a `<label>` (or `aria-label`) and a `name`; the right
  `type` (`email`, `password`, `url`); `autoComplete="new-password"` on temporary passwords.
- Simple checks with HTML attributes (`required`, `minLength`, `maxLength`, `pattern`) that
  match the API's limits; **the API is the authority** and its field errors are always shown.
- After a successful save, show a short confirmation and move the focus sensibly.

### Accessibility

- Semantic HTML: `<button>` for actions, `<Link>` for navigation, `<table>` for tabular data,
  one `<h1>` per page and headings in order, `<main>`/`<nav>`/`<header>` landmarks.
- Confirmation dialogs use the native `<dialog>` element (focus handling for free).
- The focus is always visible; nothing works only with the mouse; color is never the only
  signal (e.g. "inactive" is written, not only greyed out).
- The `jsx-a11y` lint rules stay on.

### Page standards

- **Every page below a list** (a user, a new user, an application, a client) starts with a
  `BackLink` ("← Back to …") to that list. The list passes its own address in its links'
  `state` (`backState(location)`), so going back keeps its filters, sorting and page; a page
  opened directly goes to the list's plain address.
- **Every page names the browser tab** with React's `<title>` and `pageTitle(...)`: the page,
  then the sections above it ("Ana · Users · gatekeeper admin").
- **Shared page styles** live in `src/components/Page.module.css`: each section of a detail
  page is a `card` with an icon in its `<h2>`; sections with destructive or risky actions
  (deactivate, close, delete) add `dangerZone` and go last. Statuses are a
  `Badge` (`success`, `neutral`, `warning`) whose text says the status.
- **Icons are decorative:** `aria-hidden`, always next to text that says the same thing, never
  the only label of a control.
- **Order of a detail page:** back link, `<h1>` (with "(inactive)" / "(closed)" written next
  to the name), the redirect message, the details (`<dl>`), then the edit sections, then
  related lists, and the risky actions (deactivate, close, delete) **last**, in a danger zone,
  each behind a `ConfirmButton` (native `<dialog>`) that says what will happen.
- **"New …" links** are shaped like the primary button (`page.actionLink`), next to the
  heading of the list they add to; they are not shown when the API would refuse (e.g. a closed application).

### Testing

- Unit tests (Vitest + React Testing Library) for every module with logic: the API module,
  error translation, loaders and actions, forms and pages (with `fetch` mocked; no real
  gatekeeper). Components with no logic don't need their own test.
- **Test what the user sees and does**, not implementation details (no checking state or
  calling internal functions). Query by role first (`getByRole('button', { name: /save/i })`),
  then label, then text; `getByTestId` only when nothing else works. `screen` for queries.
- **`userEvent.setup()`** for interactions (it behaves like a real user), `fireEvent` only for
  what `user-event` can't do. `findBy…` to wait for something async; `queryBy…` to check
  something is absent.
- Mock at the network boundary (`fetch`), not React components or hooks. Pages under test are
  rendered in a memory router (`createMemoryRouter`) with their real loaders and actions.
- No snapshot tests.
- **Browser checks** (Playwright) for the login and logout flow and the main admin actions,
  against a locally running gatekeeper. Always Playwright's own Chromium with no profile,
  never the owner's personal browser.
- **Test setup** (`src/test/setup.ts`): Vitest globals are off, so it calls Testing Library's
  `cleanup()` in an `afterEach` itself, logs the user out between tests and restores mocks.
  jsdom has `<dialog>` but not `showModal()`/`close()`: the setup adds simple versions.
  Helpers in `src/test/` mock `fetch` by path (`api.ts`) and log a user in (`auth.ts`).
- Playwright: credentials only from environment variables (`E2E_ADMIN_EMAIL`,
  `E2E_ADMIN_PASSWORD`), never in files; traces off (they would record the typed password);
  the browser starts with `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost` so
  nothing leaves the machine. The owner runs `npm run e2e` (it needs their password).

## Pitfalls we already hit

Each cost time once; check for them before debugging from scratch.

- **A fetcher's result disappears after saving:** a `useFetcher({ key })` in a component that
  gets a new `key` (or unmounts) loses its `data`. Key only the inner form; keep the fetcher
  in a stable component (see *Data loading and saving*).
- **"Changed" state comes back after an error:** revalidation replaces the loaded objects, so
  comparing objects by reference says "changed". Compare a string key of the values instead.
- **A heading's accessible name is missing a space:** `<h1>{name}<span> (inactive)</span></h1>`
  is read "Ana(inactive)" (the space inside the span is dropped). Render the space outside:
  `{name}{' '}<span>…</span>`.
- **A label is found twice:** a section heading with the same text as a field's label (e.g.
  "Name") makes `getByLabelText` / `getByRole` ambiguous and confuses screen readers. Name the
  section by what it does ("Rename").
- **Styles leaking between pages:** a plain element selector in a CSS module (`table { … }`)
  is global. Use classes in modules; element styles belong in `index.css`.
- **Flaky page tests:** after a navigation, the router's location changes before React has
  drawn the new page. Wrap DOM checks that follow a navigation in `await vi.waitFor(() => …)`
  (or use `findBy…`). Run the suite several times after adding such tests.
- **Tests break when a page loads one more thing:** the `fetch` mock answers only the paths
  it knows; add the new endpoint to every test of that page. Layout tests use a path with no
  loader (`/no-such-page`) so they don't depend on a page's data.
- **The same text twice in the DOM:** a closed `<dialog>` still holds its text. Use
  `getAllByText` or query inside the dialog.
- **A Docker build that should fail passes:** in a `RUN` line, `check || (echo … && exit 1);
  next` continues after the `;`. Chain checks with `&&`.
- **oxlint `consistent-function-scoping`:** a function inside a component that uses nothing
  from it must move to module level.

## Deployment pattern

The same for every frontend (gatekeeper-ui's files are the reference to copy):

- **Static files only**, built with the settings as **build arguments** (`VITE_*`), so each
  environment has its own build or image. The build fails if one is missing (Dockerfile
  check), and `config.ts` also stops the app at startup with a clear error.
- **`Dockerfile`, two stages:** `node:<LTS>-alpine` runs `npm ci` and `npm run build`; then
  `nginxinc/nginx-unprivileged:stable-alpine` (official, non-root, port **8080**) serves
  `dist/`. Check that both tags exist (`docker manifest inspect`) before using them.
- **`nginx/default.conf.template`:** every path falls back to `index.html`; `index.html` is
  `no-cache`, `assets/*` cached a year (`immutable`); security headers repeated in every
  `location` that sets headers (nginx drops inherited `add_header` lines there): CSP
  (`default-src 'self'`, `connect-src 'self' <gatekeeper> <the app's API>`, `img-src 'self'
  data:`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`,
  `frame-ancestors 'none'`), `X-Content-Type-Options`, `Referrer-Policy: no-referrer`,
  `X-Frame-Options: DENY`, `Permissions-Policy`. The URLs come from the build arguments
  through `ENV` and nginx's template step, with `NGINX_ENVSUBST_FILTER` so nginx's own
  `$variables` stay untouched. No inline scripts or styles in the app, so the CSP needs no
  `'unsafe-inline'`.
- **`.dockerignore`:** `node_modules`, `dist`, `.env*`, test output, `.git`, editor folders.
- **`compose.yaml`:** runs the image locally on `127.0.0.1:<dev port>`, the same port as the
  dev server, so the local client registration and CORS origin work unchanged (stop
  `npm run dev` first). The browser calls gatekeeper on `localhost`, so no Docker network is
  needed.
- **HTTPS** is the job of the host or reverse proxy (TLS, HTTP → HTTPS, HSTS); the container
  serves HTTP.
- **Checks before the PR:** `docker build` without the arguments fails; `docker compose up
  --build`; `curl -I` on a deep link (200, the app), on `index.html` and on an asset (cache
  headers, CSP); the owner logs in through the container and sees no CSP errors in the
  console; then `docker compose down --rmi local`.

## Local tooling (Windows)

- **Stopping the dev server** (a background `npm run dev`) leaves a `node` process holding the
  port. After stopping it, check `Get-NetTCPConnection -LocalPort <port> -State Listen`,
  `Stop-Process` its owner and confirm the port is free. Check the port is free before
  starting too. Claude starts and stops the dev server for the owner's browser checks.
- **PR descriptions:** `gh pr create --body-file <file>` (multi-line `--body` breaks the
  arguments in PowerShell).
- **No Python** on this machine: write helper scripts in Node (`.mjs` in
  `C:\Users\josef\Downloads\claude\`, never in the repository).
- Some files in other repositories use CRLF line endings (gatekeeper-be's FEATURES.md):
  scripted edits must keep the file's line endings.

## Finishing a feature

1. `npm run lint`, `npm run test` and `npm run build` pass.
2. Run the app (`npm run dev`, after `docker compose stop`) against the local gatekeeper and
   check the feature in the browser, including the error cases (validation, 409, 422, 403).
   Delete any test data afterwards.
3. Update [README.md](README.md) (*Deploy*) if the feature adds a setting or a registration.
4. Mark the feature `[x]` in [FEATURES.md](FEATURES.md).
5. **Update the local Docker deployment:** stop the dev server and confirm the port is free,
   then `docker compose up -d --build`, check a deep link answers 200, and tell the owner.

## Starting a new frontend project

How to reproduce this setup for another of the owner's web apps (e.g. a new app's frontend
that logs in through gatekeeper and calls its own backend). Each step is approved like any
other change; the first feature in the new project's FEATURES.md is *Project setup*.

1. **Repository and rules:** create the repository with `main`, copy this CLAUDE.md and adapt
   the *(gatekeeper-ui only)* parts and the names (app, ports, client id, backend contract,
   roles, folders). Start FEATURES.md with *Project setup*, *Register the app in gatekeeper
   (local)*, *Login and logout*, *API module and errors*, *Layout and navigation*, then the
   app's pages, *Visual style* and *README and deployment guide* (the order this project
   used).
2. **Versions:** check Node's active LTS and every package's npm `latest` tag and `engines`
   (*Versions* rule). Set `engines` in `package.json`; commit `package-lock.json`; `npm ci`.
3. **Scaffold** with Vite's `react-ts` template. Then:
   - `vite.config.ts`: a fixed dev port with `strictPort: true` (the redirect URIs name it;
     pick the next free one: 5173 mybudget, 5174 gatekeeper-ui), and the Vitest settings
     (`environment: 'jsdom'`, `include: ['src/**/*.test.{ts,tsx}']`,
     `setupFiles: ['./src/test/setup.ts']`).
   - `tsconfig.app.json`: keep the template's `strict`, `verbatimModuleSyntax`,
     `erasableSyntaxOnly`, `noUnusedLocals`, `noUnusedParameters`, `allowImportingTsExtensions`
     (imports end in `.ts` / `.tsx`).
   - `.oxlintrc.json`: plugins `eslint`, `typescript`, `unicorn`, `oxc`, `react`, `jsx-a11y`,
     `vitest`; `correctness` error, `suspicious` warn; `react/rules-of-hooks` and
     `react/exhaustive-deps` errors; `typescript/no-explicit-any` error. Script
     `oxlint --deny-warnings`.
   - `.prettierrc.json`: `{ "semi": false, "singleQuote": true, "printWidth": 110 }`;
     `.prettierignore`: `dist`, `package-lock.json`, `*.md` (docs keep their own layout).
   - Scripts: `dev`, `build` (`tsc -b && vite build`), `preview`, `lint`, `format`,
     `format:check`, `test` (`vitest run`), `test:watch`, `e2e` (`playwright test`).
   - `.gitignore`: the template's, plus `.claude/settings.local.json`, `test-results`,
     `playwright-report`.
4. **Settings:** `config.ts` reads the `VITE_*` settings and throws a clear error if one is
   missing; `.env.development` (local values, committed: not secrets), `.env.test` (fake
   values for unit tests).
5. **Register the app in gatekeeper (local)**, as data through the admin API (this admin UI
   can do it now: *Applications → <app> → Register a client*): the app's application (if
   new), a public client with redirect `http://localhost:<port>/callback` and post-logout
   `http://localhost:<port>/`, scopes `openid profile email`. Ask the owner to add
   `http://localhost:<port>` to gatekeeper's local CORS origins (a gatekeeper-be change, in
   a session opened in that repository).
6. **Copy the pieces that are the same in every app** from gatekeeper-ui, adapting names:
   - Login: `src/auth/` (`userManager.ts`, `requireLogin` middleware and `/callback` in
     `authRoutes.ts`, `useAuthUser`, logged-out page, logout button).
   - API: `src/api/` (`api.ts`, `ApiError`, `runAction`, `types.ts`) with the app's base URL.
   - Translations: `src/i18n/` (`t`, `errors.ts`, `formatDateTime`, `en.ts` with the app's
     error codes).
   - Layout: `src/layout/` (`AppLayout` with skip link, header and loading line, `ErrorPage`,
     `NotFoundPage`, `pageTitle`, `theme.ts`, `useTheme`, `ThemeToggle`).
   - Look: `src/index.css` (tokens, dark and light, base elements) and `src/components/`
     (`Icon`, `Badge`, `Page.module.css`, `BackLink` + `backTo`, `ConfirmButton`,
     `ErrorMessage`, `FieldError`, `EmptyState`, `Pagination`, `SortHeader`, `listParams`,
     `ListPage.module.css`); `public/favicon.svg`.
   - Tests: `src/test/` (`setup.ts`, `api.ts`, `auth.ts`), `playwright.config.ts` and the
     login check in `e2e/`.
   - Deployment: `Dockerfile`, `nginx/default.conf.template` (add the app's API origin to
     `connect-src`), `.dockerignore`, `compose.yaml` (the app's port).
   Copy with their tests, and run lint, tests and build right after.
7. **README:** what the app is and what a user can do, how it works (login, API), stack,
   project layout, run locally (backend, gatekeeper, the one-time registration), settings,
   checks, browser checks, *Deploy* (registration and CORS, build, serving requirements,
   HTTPS, Docker image, compose), troubleshooting. gatekeeper-ui's README is the model.
8. **Every feature after that** follows *Working rules* and *Finishing a feature*, and every
   page follows *Page standards*.

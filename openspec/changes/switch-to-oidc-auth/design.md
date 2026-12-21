# Design

## Context

See proposal.md for the motivation. The backend's handoff is `../rqfapp-backend/docs/frontend-oidc-migration.md`.

Current state that shapes the approach:

- The token lives in the cookie `token` and in Redux (`userData.token`). About 30 request sites in `src/actions/` and the components send `{Authorization: token}` straight from Redux. The old token was already the string `"Bearer <jwt>"`.
- Only `Home.jsx` and `Person.jsx` check for a session (`loadUserFromCookie`, then `history.push("/login")`). The settings pages and `/post/{id}` render without one and their requests fail.
- `App.jsx` `componentDidMount` dispatches `UPDATE_CONFIG` with the hard-coded `https://rqfapp.ch/api/`, so even the dev server talks to production. With OIDC that can't work: the production backend rejects `rqfapp-dev` tokens (`aud`).
- `catchNetworkError` and `Person.jsx` `catchRefreshError` send the browser to `/app/logout` on 401 or on more than 10 polling failures.
- The app uses class components, `connect` and actions that call `store.dispatch` outside React. `index.jsx` doesn't use `StrictMode`.
- Pocket ID facts: public clients must use PKCE; refresh tokens are issued to every client without `offline_access`; access tokens last 60 minutes and refresh tokens 30 days of inactivity (defaults, per client); refresh tokens rotate with a 1-minute grace period for the old one; allowed groups are checked again on every refresh.

## Goals / Non-Goals

**Goals:**
- One place that knows the Pocket ID client and the backend URL per build mode.
- Leave the existing request call sites and their `{Authorization: token}` shape untouched.
- One route guard instead of per-page session checks.
- No redirect loops, whatever the backend or Pocket ID answers.

**Non-Goals:**
- Runtime configuration (config served by nginx, environment variables in the container). There is one deployed stage, so build-time selection is enough.
- `offline_access`. The session ends at the next refresh after the Pocket ID session ends.
- A hint about the first login in the group dialog (`GroupSettingsAddGroup.jsx`). Leaders only appear in `GET user/getall` after their first login, so they can't be added to a group before that. Not decided in this change; it can be added later.
- Syncing logout to other open tabs immediately. Another tab notices on its next protected route or failed request.
- Hook-based rewrites of the touched components.

## Decisions

### D1: `oidc-client-ts` alone, with one shared `UserManager`

`src/actions/authentication.js` is rewritten around one `UserManager` instance that the rest of the app imports. Its events (`userLoaded`, `userUnloaded`, `silentRenewError`) dispatch `SET_TOKEN` / `SET_USER` to the existing Redux store.

Alternatives: `react-oidc-context` (named in the backend doc) adds a second package and is built around `useAuth()`, so every class component would need a wrapper. Hand-rolled PKCE means owning discovery, the code exchange, refresh and logout ourselves. Neither pays off here.

### D2: Client and backend URL from the Vite mode

A new module `src/config.js` exports `{authority, clientId, baseurl}`, chosen by `import.meta.env.DEV`:

| Mode | `clientId` | `baseurl` |
| --- | --- | --- |
| dev server (`npm start`) | `64cd28f0-9231-47bc-a0a8-ded672d8fd31` (`rqfapp-dev`) | `http://localhost:8082/` |
| production build | `2b527037-8d1f-4169-9fbc-6c37f2bff666` (`rqfapp`) | `https://rqfapp.ch/api/` |

`authority` is `https://login.eddjos.ch` in both. `redirect_uri` and `post_logout_redirect_uri` are built from `window.location.origin + import.meta.env.BASE_URL` (`/app/`) plus `login` or `logout`. The config reducer takes its initial `baseurl` from this module, and the `UPDATE_CONFIG` dispatch in `App.jsx` is removed.

Alternatives: `.env.development` / `.env.production` with `VITE_*` variables do the same, but they are protected files and only hold public values. Client ids aren't secrets, so plain code is simpler and visible in review.

### D3: Redux keeps `"Bearer " + access_token`; a request interceptor keeps it current

On every `userLoaded`, the app dispatches `SET_TOKEN` with `"Bearer " + user.access_token`. The existing call sites keep sending `{Authorization: token}` unchanged, and components that react to a token change (`Home`, `Person` `componentDidUpdate`) keep working.

In addition, an axios request interceptor sets `Authorization` from the current user in the store for every request whose URL starts with `baseurl`. This covers a request built from a stale prop just after a renewal, and the retries in D7. Requests to other URLs (Pocket ID uses `fetch` anyway) are left alone.

Alternative: change all ~30 call sites to read the token themselves. That's more diff and more places to get it wrong, for the same behavior.

### D4: Tokens in `localStorage`

`userStore: new WebStorageStateStore({store: window.localStorage})`. The PKCE state store stays on the library default. This keeps today's behavior (logged in across tabs and after a restart), and the XSS exposure is the same as the current non-`httpOnly` cookie.

Alternative: `sessionStorage` (library default) means every new tab or opened link goes through Pocket ID again. Rejected.

### D5: Renewal with refresh tokens, no iframe

`automaticSilentRenew: true` with the scopes `openid email profile`. When the user has a refresh token, `signinSilent` uses it, so no `silent_redirect_uri` page and no third-party cookies are involved. `silent_redirect_uri` is not configured, so a missing refresh token fails fast instead of falling back to an iframe.

With several tabs, each tab's timer may refresh at about the same time. `signinSilent` reads the user from storage first, so a later tab normally uses the already rotated token. Two exactly simultaneous refreshes are covered by Pocket ID's 1-minute grace period.

### D6: One route guard, `RequireAuth`

A new `src/components/RequireAuth.jsx` wraps every route in `App.jsx` except `/login` and `/logout`:

```
mount --> getUser()
  user && !expired            --> SET_TOKEN, load GET user/ if missing, render children
  user && expired && refresh  --> signinSilent() --> ok: as above | fail: redirect
  otherwise                   --> signinRedirect({state: {returnTo: path + search}})
while deciding                --> <LoadingAnimation/>, children are not rendered
```

`returnTo` is the router path without the `/app` basename. Because children aren't rendered before a session exists, no page sends a request without a token. The `loadUserFromCookie` checks in `Home.jsx` and `Person.jsx` are removed.

Alternative: a check in each page. That repeats logic in six places, and today four pages already lack it.

### D7: `/login` is the callback; logout via `signoutRedirect`

`/login`:
- with `code` and `state`: run `signinRedirectCallback()` once (guarded by a module-level promise so a second mount doesn't consume the code twice), then `history.push(state.returnTo || '/')`.
- with `error`: show the error and a "Erneut anmelden" button.
- without parameters: `/` if a valid user exists, otherwise `signinRedirect({state: {returnTo: '/'}})`.

This keeps the route list of `client-routing` unchanged and needs only one redirect URI per client.

`/logout`: if a user exists, dispatch `SET_USER null` / `SET_TOKEN null` and call `signoutRedirect()`. The library removes the user from storage and sends `id_token_hint` and `post_logout_redirect_uri`. Back on `/logout` with no user, the page shows "Erfolgreich Ausgeloggt." and a button that starts the login. It doesn't navigate on its own, because a jump to `/login` would immediately send the leader back to Pocket ID.

### D8: Response interceptor for 401 and 503

The interceptor only acts on requests to `baseurl`:

- **401**: if the request hasn't been retried yet, renew the token. All parallel 401s share one in-flight `signinSilent()` promise. Then repeat the request once with the new token. If the renewal fails, or the repeated request gets 401 again, call `signinRedirect({state: {returnTo: current path}})`.
- **Loop guard**: right after a completed login, `/login` writes a marker with a timestamp to `sessionStorage`. If a 401 arrives within 60 seconds of that marker, the interceptor doesn't redirect. Instead it navigates to `/login?error=rejected`, which shows the error and the button (see the spec "Failed login does not loop"). Clicking the button clears the marker.
- **503**: repeat up to 3 times with a 2-second delay, then reject as before.

`catchNetworkError` loses its 401 branch (the interceptor owns that now) and keeps logging the rest.

### D9: Polling failures show a toast

`Person.jsx` `catchRefreshError` keeps the existing counter (more than 10 failures in a window of 10 cycles). Instead of `window.location.href = "/app/logout"`, it shows `M.toast({html: "Verbindung zum Server unterbrochen."})` once per window and lets the interval keep running. 401s never reach this counter as a reason to log out: the interceptor has already handled them.

### D10: Navbar from `userData.user`

`Navbar.jsx` already reads `userData.user` for the greeting. When it's set, it shows the greeting, Übersicht, Einstellungen and Logout. When it's `null`, it shows only Login, in both the desktop bar and the side menu.

### D11: Old cookie cleanup

On start (module load of the auth module), the app expires the old cookie with `document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/"`. The `getCookie` helpers in `authentication.js` and `App.jsx` are removed.

### D12: Read-only user list

`UserSettings.jsx` keeps `GET user/getall/`, drops the delete callback and the "add" card, and shows the note from the `leader-management` spec above the list. `UserSettingsUser.jsx` shows username, `firstName lastName` and `email` (each only if present), and no delete icon. `UserSettingsAddUser.jsx` is deleted.

### D13: Fixed dev port

`vite.config.mjs` gets `server.strictPort: true`. Without it, Vite moves to 3001 when 3000 is taken, and the redirect URI registered on `rqfapp-dev` no longer matches. With it, the dev server fails with a clear message instead. This is a protected file, so the edit needs approval.

## Risks / Trade-offs

- **[Redirect URIs not registered in Pocket ID]** The login fails with an invalid redirect URI. → The migration plan lists the exact URIs, and the backend checklist is run against `rqfapp-dev` before deploying.
- **[Backend expects another client id]** Every token gets 401. → Loop guard in D8. The error page says that the backend rejected the login, so the cause is visible.
- **[`npm run preview` runs in production mode]** It uses the `rqfapp` client on `localhost:4173`, which isn't registered, so preview can't log in. → Documented in `README.md`. Register `http://localhost:4173/app/login` and `/app/logout` on `rqfapp` only if preview logins are needed.
- **[Refresh token rotation across tabs]** A tab could use an outdated refresh token after the grace period and get `invalid_grant`. → D5 reads from storage before each refresh. If it still happens, the guard or the interceptor starts the login, which returns without interaction while the Pocket ID session is active. Checked manually with two tabs open over a token lifetime.
- **[Tokens in `localStorage` are readable by scripts]** → Same exposure as the current cookie. Access tokens are short-lived. No new HTML injection paths are added.
- **[Access token stays valid until `exp` after a revocation]** The backend only checks the signature. → Accepted. The 60-minute default bounds it, and the lifetime can be shortened per client in Pocket ID.
- **[New dependency]** → `oidc-client-ts` is widely used and has no runtime dependencies apart from `jwt-decode`. `npm audit` is checked after the install, according to `dependency-security`.

## Migration Plan

1. In Pocket ID, register the URIs on both clients and set "Allowed user groups":
   - `rqfapp-dev`: redirect `http://localhost:3000/app/login`, post-logout `http://localhost:3000/app/logout`
   - `rqfapp`: redirect `https://rqfapp.ch/app/login`, post-logout `https://rqfapp.ch/app/logout`
2. Local check: backend with `OIDC_CLIENT_ID=64cd28f0-9231-47bc-a0a8-ded672d8fd31`, frontend with `npm start`. Work through the checklist in `../rqfapp-backend/docs/frontend-oidc-migration.md` section 9.
3. Deploy the backend's OIDC change and this frontend together. Leaders log in once at Pocket ID. Their old `token` cookie is deleted.
4. Rollback: roll back frontend and backend together. The old frontend can't log in against the new backend, and the reverse is also true.

## Open Questions

- Access token lifetime: keep Pocket ID's default of 60 minutes, or shorten it on `rqfapp`? This doesn't affect the frontend code, because renewal works with any lifetime.

# Proposal

## Why

The backend no longer has its own login (see `../rqfapp-backend/docs/frontend-oidc-migration.md`). Leaders log in at Pocket ID (`https://login.eddjos.ch`) and the backend only accepts Pocket ID access tokens as `Authorization: Bearer <access_token>`. `POST authenticate`, `POST register`, `POST logout` and `DELETE user/delete/{id}` are removed, so the current frontend can't log in at all. Frontend and backend have to be deployed together.

## What Changes

- **BREAKING** Replace the username and password form with the OpenID Connect authorization code flow with PKCE against Pocket ID, using `oidc-client-ts` (new dependency). The `token` cookie is no longer used and is deleted once; leaders logged in with the old version have to log in again.
- Choose the Pocket ID client and the backend URL together from the Vite mode: the dev server (`npm start`) uses the client `rqfapp-dev` and `http://localhost:8082/`, the production build uses the client `rqfapp` and `https://rqfapp.ch/api/`. The hard-coded production URL in `App.jsx` is removed.
- **BREAKING** Send `Authorization: Bearer <access_token>` on every backend request. Renew the access token in the background with the refresh token. Keep the tokens in `localStorage`, so a leader stays logged in across tabs and browser restarts as before.
- Every route except `/login` and `/logout` is protected. Opening a protected route without a session starts the Pocket ID login and returns to that route afterwards.
- Logout ends the Pocket ID session (`end_session_endpoint`) and shows a logout message with a button to log in again.
- On 401 the frontend renews the token once and otherwise starts the login again. On 503 it retries after a short wait. Repeated polling failures on the person page show a warning and polling continues, instead of logging the leader out.
- The navigation bar depends on the login state: logged in it shows Übersicht, Einstellungen and Logout, logged out only Login.
- **BREAKING** Remove creating and deleting leaders. The user settings page lists all known leaders (username, name, email) read-only, with a note that leaders are managed at `login.eddjos.ch`.

Out of scope: any backend change, rewriting class components as hooks, runtime configuration of the client (there is only one deployed stage), and the Pocket ID client settings themselves (redirect URIs and allowed groups are set by hand in the Pocket ID admin).

## Capabilities

### New Capabilities
- `leader-authentication`: how a leader logs in and out with Pocket ID, which client is used in development and production, how the access token is kept, renewed and sent, and how protected routes start the login.
- `leader-management`: the user settings page as a read-only list of the known leaders, with the pointer to Pocket ID for managing them.

### Modified Capabilities
- `backend-api-contract`: the base URL also covers the dev server; `authenticate`, `register/` and `user/delete/{userId}` leave the endpoint list; the login and session token requirement is removed; the `Authorization` header carries `Bearer <access_token>`; error handling changes for 401, 503 and repeated polling failures.
- `client-routing`: `/login` and `/logout` change their behavior; every route except `/login` and `/logout` starts the login when there is no session; the navigation bar links depend on the login state.

## Impact

- **Code**: `src/actions/authentication.js` (rewritten around a shared `UserManager`), a new auth module and route guard, `src/App.jsx` (routes, base URL), `src/reducers/config.js`, `Login.jsx`, `Logout.jsx`, `Navbar.jsx`, `Home.jsx`, `Person.jsx`, `UserSettings.jsx`, `UserSettingsUser.jsx`; `UserSettingsAddUser.jsx` is removed. The request call sites in `src/actions/` and the components keep passing `{Authorization: token}` unchanged.
- **Dependencies**: adds `oidc-client-ts` to `package.json` and `package-lock.json` (needs approval).
- **Config**: `vite.config.mjs` gets `server.strictPort: true`, so the dev redirect URI on port 3000 always matches (protected file, needs approval).
- **Docs**: `AGENTS.md` and `README.md` (local backend URL is no longer set by editing `baseurl`, local backend needs `OIDC_CLIENT_ID` of `rqfapp-dev`).
- **Pocket ID (manual)**: register the redirect and post-logout URIs on both clients and set the allowed user groups.
- **Backend**: no change. Deploy together with the backend's OIDC change.

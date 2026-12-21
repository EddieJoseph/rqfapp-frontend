# Tasks

## 1. Setup

- [ ] 1.1 Install `oidc-client-ts` (current 3.x) with `npm install` (needs approval). Verify that `npm ci --dry-run` passes and that `npm audit` reports no new high or critical findings (`dependency-security`)
- [ ] 1.2 Add `server.strictPort: true` to `vite.config.mjs` (protected file, needs approval). Verify that `npm start` fails with a clear message while port 3000 is taken, and serves `http://localhost:3000/app/` otherwise
- [ ] 1.3 Register the URIs from design.md "Migration Plan" step 1 on `rqfapp-dev` and `rqfapp` in Pocket ID and set the allowed user groups (done by a person in the Pocket ID admin). Verify by looking at both clients in the admin

## 2. Configuration per build mode

- [ ] 2.1 Add `src/config.js` with `authority`, `clientId` and `baseurl` chosen by `import.meta.env.DEV` (D2). Take the initial `baseurl` of `src/reducers/config.js` from it and remove the `UPDATE_CONFIG` dispatch and the `getCookie` helper from `App.jsx`. Verify with a Vitest test `src/config.test.js` that both modes give the client ids and URLs from design.md D2 (`npm test`), and that `grep` finds `rqfapp.ch/api` only in `src/config.js`
- [ ] 2.2 Update `AGENTS.md` (the backend URL follows the Vite mode and is no longer edited in `baseurl`; the local backend needs `OIDC_CLIENT_ID=64cd28f0-9231-47bc-a0a8-ded672d8fd31`) and `README.md` (local login with `rqfapp-dev`, the strict port 3000, `npm run preview` can't log in, see design.md Risks). Verify that both files no longer tell you to change `baseurl` by hand

## 3. Auth module and request handling

- [ ] 3.1 Rewrite `src/actions/authentication.js` around one shared `UserManager` (D1, D4, D5): `localStorage` user store, scopes `openid email profile`, `automaticSilentRenew`, no `silent_redirect_uri`, redirect URIs from origin plus `/app/login` and `/app/logout`. Its events dispatch `SET_TOKEN` (`"Bearer " + access_token`) and `SET_USER`. On module load, expire the old `token` cookie (D11). Remove `login`, `setToken`'s cookie write, `getCookie` and `loadUserFromCookie`. Verify with `npm run build` and with `grep` that nothing in `src/` reads `document.cookie` except the cleanup
- [ ] 3.2 Add the axios request interceptor (D3) and the response interceptor for 401 with one shared renewal, the loop guard and 503 retries (D8). Remove the 401 branch from `catchNetworkError`. Verify with Vitest tests using a custom axios adapter: the header is set only for `baseurl` requests; a 401 renews once and repeats; parallel 401s share one renewal; a 401 within 60 s after login goes to `/login?error=rejected`; a 503 is repeated up to 3 times at least 2 s apart (fake timers). `npm test` passes
- [ ] 3.3 Run `npx --no-install eslint src` and verify that no new errors come from the files touched in this group

## 4. Login, logout and route guard

- [ ] 4.1 Rewrite `Login.jsx` as the start and callback page (D7): callback once with `returnTo`, error page with "Erneut anmelden" for `error` (including `error=rejected`), redirect when there are no parameters. Verify against `rqfapp-dev`: login from `/app/login` ends on `/app/`, and an `?error=access_denied` URL shows the error without a redirect
- [ ] 4.2 Rewrite `Logout.jsx` (D7): clear Redux, `signoutRedirect()`, and after the return show "Erfolgreich Ausgeloggt." with a button to log in again and no automatic navigation. Verify that `localStorage` no longer holds the user, that the Pocket ID session has ended (a new login asks for the passkey), and that the page stays on `/app/logout`
- [ ] 4.3 Add `src/components/RequireAuth.jsx` (D6) and wrap every route in `App.jsx` except `/login` and `/logout`. Remove the session checks (`loadUserFromCookie`, `history.push("/login")`) from `Home.jsx` and `Person.jsx`. Verify in a fresh browser profile that opening `/app/`, `/app/person/{id}`, `/app/settings`, `/app/usersettings`, `/app/personsettings`, `/app/groupsettings` and `/app/post/{id}` each goes to Pocket ID without sending a backend request first, and returns to the opened route
- [ ] 4.4 Change `Navbar.jsx` to show greeting, Übersicht, Einstellungen and Logout when `userData.user` is set, and only Login otherwise, in the desktop bar and in the side menu (D10). Verify both states at desktop and mobile width
- [ ] 4.5 Update the session-related hints in `README.md` if any remain after 2.2, and verify that it describes the login as a Pocket ID redirect

## 5. Polling and user settings

- [ ] 5.1 Change `catchRefreshError` in `Person.jsx` to show the toast "Verbindung zum Server unterbrochen." once per window of 10 cycles and keep polling, without any navigation to `/app/logout` (D9). Verify by stopping the local backend while a person page is open: the toast appears, no logout happens, and the data updates again after the backend is restarted
- [ ] 5.2 Make the user settings read-only (D12): remove the delete callback and the add card from `UserSettings.jsx`, add the note with the link to `https://login.eddjos.ch`, show username, name and email in `UserSettingsUser.jsx` without a delete icon, and delete `UserSettingsAddUser.jsx` with `./scripts/fs.ps1 rm ./src/components/UserSettingsAddUser.jsx`. Verify that `/app/usersettings` shows the note and the list, and that `grep` finds no `register` or `user/delete` in `src/`

## 6. Integration checks

- [ ] 6.1 Run the checklist in `../rqfapp-backend/docs/frontend-oidc-migration.md` section 9 against the local backend with `rqfapp-dev`, and verify that every item passes
- [ ] 6.2 Keep a person page open in two tabs for longer than the access token lifetime (or with a shortened lifetime on `rqfapp-dev`). Verify that both tabs keep polling without 401 and without a redirect to Pocket ID
- [ ] 6.3 Start the local backend with a wrong `OIDC_CLIENT_ID` and log in. Verify that the app shows the error page after one attempt instead of looping, then restore the correct client id
- [ ] 6.4 Verify that `npm run build`, `npm test`, `npx --no-install eslint src` and `docker build -t qualitool-frontend:test .` succeed, and that `build/` contains the client id `2b527037-8d1f-4169-9fbc-6c37f2bff666` and not `64cd28f0-9231-47bc-a0a8-ded672d8fd31`

## Workflow follow-up

- Deploy together with the backend's OIDC change (design.md "Migration Plan" steps 3 and 4).
- Remove `tmp/switch-to-oidc-auth/` if it was used, then archive the change.

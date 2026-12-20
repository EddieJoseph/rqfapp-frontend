# Tasks

## 1. Baseline

- [x] 1.1 Record the current state on `master`: save the full `npm audit` summary and the `npm ls --depth=0` output to `tmp/modernize-frontend-stack/baseline-audit.txt` and `baseline-ls.txt`, and verify both files exist
- [x] 1.2 With the backend running locally in its `dev` profile and a temporary, uncommitted `baseurl` change in `src/reducers/config.js` and `src/App.js`, record the requests of every flow listed in `specs/backend-api-contract` (login, overview, person page with polling, set a criterion, add/star/delete an observation, add/delete user, person, group, logout) as HAR exports outside the repository. Verify there is one HAR file per flow and no real personal data is in `tmp/`
- [x] 1.3 Take baseline screenshots of login, overview, person page (with criteria and observations), settings, user/person/group settings, at desktop width and at mobile width (including the open sidenav), and verify each page has a desktop and a mobile screenshot

## 2. Runtime image

- [x] 2.1 Look up the current stable nginx line on Docker Hub and change the runtime stage in `Dockerfile` to `nginx:<major>.<minor>-alpine`, leaving `COPY nginx.conf`, `EXPOSE 80` and `CMD` unchanged. Verify with `docker build -t qualitool-frontend:test .`
- [x] 2.2 Verify the deep-link scenario of `specs/container-image-delivery` against the built image: a request for `/person/1` with `Host: rqfapp.ch` returns `index.html`, and its script references start with `/app/static/` (a person has to approve the `docker run` for this)
- [x] 2.3 Update the image section of `README.md` (nginx release and the rule that the tag is pinned to a minor version) and verify it names the same tag as the `Dockerfile`

## 3. Dependency cleanup and axios

- [x] 3.1 Remove `@stomp/stompjs`, `react-stomp`, `sockjs-client`, `stomp-websocket`, `websocket`, `jqwidgets-scripts` and `react-materialize` with `npm uninstall` (needs approval). Verify with `grep` that none of them is imported in `src/`, that `npm run build` succeeds, and that `npm ci --dry-run` passes
- [x] 3.2 Upgrade axios to the current 1.x with `npm install` (needs approval), with no change to the call sites. Verify `npm run build` succeeds and that a request comparison of the login and overview flows against the baseline HAR shows the same methods, URLs, `Authorization` headers and bodies
- [x] 3.3 Update the STOMP/SockJS mention in `AGENTS.md` (live updates are polling) and verify `AGENTS.md` no longer mentions STOMP or SockJS

## 4. Vite migration

- [x] 4.1 Bump React and React DOM to 16.14 and replace `react-scripts` with `vite` and `@vitejs/plugin-react` as devDependencies (needs approval). Add a Vite config with `base: '/app/'`, `build.outDir: 'build'`, `build.assetsDir: 'static'` and `server.port: 3000`, and verify that `npm ci --dry-run` passes
- [x] 4.2 Rename every file in `src/` that contains JSX to `.jsx` with `git mv`, and verify with `git status` that the files show up as renamed and that no `.js` file in `src/` still contains JSX
- [x] 4.3 Move the store into `src/store.js` and change all imports of `store` from `../index.js` to the new module. Verify with `grep` that nothing imports `store` from the entry module any more
- [x] 4.4 Move `public/index.html` to the project root, replace `%PUBLIC_URL%` with root-relative paths and add the module script for `src/index.jsx`. Replace `src/serviceWorker.js` with the minimal unregister code and change `process.env.PUBLIC_URL` in `App` to `import.meta.env.BASE_URL`. Verify with `grep` that nothing in `src/` or `index.html` uses `process.env` or `%PUBLIC_URL%`
- [x] 4.5 Change the `start` and `build` scripts in `package.json` to Vite (without `--openssl-legacy-provider`) and add a `preview` script. Verify that `npm run build` writes `build/index.html` with script and style references under `/app/static/`, and that `npm start` serves the app at `http://localhost:3000/app/`
- [x] 4.6 Verify the image with `docker build -t qualitool-frontend:test .` and repeat the deep-link check from 2.2
- [x] 4.7 Update `README.md` (remove the CRA sections and the `CI=true` warning, document `npm start`, `npm run build` and `npm run preview`) and `AGENTS.md` (project facts, commands, no `BROWSER=none` hint). Verify every command documented in both files runs as written

## 5. React 19, Redux and React Router 7

- [x] 5.1 Upgrade `react` and `react-dom` to 19, `react-redux` to 9 and `redux` to 5 (needs approval), and change `src/index.jsx` to `createRoot` without `StrictMode`. Verify `npm run build` succeeds and the overview loads in `npm start` without errors in the browser console
- [x] 5.2 Replace `react-router-dom` 5 with `react-router` 7 (needs approval) and add the shim `src/withRouter.jsx`, which passes `history.push`, `match.params` and `location`. Verify `npm run build` succeeds
- [x] 5.3 Convert `App.jsx` to `<Routes>` with `element` props and keep the `/app` basename and all 9 routes. Wrap `Home`, `Login`, `Logout`, `Person` and the `Post` route with the shim (outside `connect`), drop `withRouter` from `Navbar`, and remove the `match.params` write in `Person.handleLinkClicked`. Verify with `grep` that nothing imports `react-router-dom`
- [x] 5.4 Check every scenario of `specs/client-routing` by hand in `npm start`: deep links, active link, redirect to login without a token, login and logout navigation, switching persons, back button. Verify each scenario behaves as described
- [x] 5.5 Check the polling and error scenarios of `specs/backend-api-contract` by hand: an update appears in a second browser within about 5 seconds, polling stops after leaving the person page, and a 401 leads to `/app/logout`. Verify each scenario behaves as described

## 6. UI libraries

- [x] 6.1 Replace `materialize-css` with `@materializecss/materialize` 1.2.x (needs approval), change the CSS and JS imports in `App.jsx`, and keep `M.Sidenav` working. Verify the mobile sidenav opens and closes in `npm start`
- [x] 6.2 (package already upgraded in 5.2 because react-select 3 conflicts with React 19) Upgrade `react-select` to 5 (needs approval) with no change to the `AddComment` props. Verify that choosing a block and a group and saving an observation works in `npm start`
- [x] 6.3 Compare the screenshots of every page from 1.3 with the new build. Fix any visible difference with a small change in `src/index.css`, or else fall back to `materialize-css` 1.0.0 as described in the design. Verify that no page shows an unexplained visual difference
- [x] 6.4 Run `npm audit` and fix or document every remaining finding (package, advisory id, reason) in `README.md`. Verify that there are 0 high and 0 critical findings and that every reported finding is documented (`specs/dependency-security`)
- [x] 6.5 Move build-, lint- and test-only packages to `devDependencies`, and verify `npm audit --omit=dev` covers only bundled packages and `npm ci --dry-run` passes

## 7. Linting, tests and agent configuration

- [x] 7.1 Add ESLint 9 with `eslint.config.js` (`@eslint/js`, `eslint-plugin-react`, `eslint-plugin-react-hooks`, browser globals) as devDependencies (needs approval), and set rules the current code violates to `warn`. Remove the `eslintConfig` block from `package.json`. Verify that `npx --no-install eslint src` runs and exits with code 0
- [x] 7.2 Add Vitest as a devDependency (needs approval) and set `"test": "vitest run --passWithNoTests"`. Verify `npm test` exits with code 0 and doesn't start watch mode
- [x] 7.3 Add ask-on-edit rules for `vite.config.*` and `eslint.config.*` to `opencode.jsonc` and the same names to `$protectedNames` in `scripts/fs.ps1`, and update the `react-scripts` comment (both files need approval). Verify `./scripts/fs.ps1 rm ./vite.config.js` is refused
- [x] 7.4 Update the command table and the test and lint commands in `AGENTS.md` and `README.md`. Verify every documented command runs as written

## 8. Integration check

- [x] 8.1 Repeat the request recording from 1.2 on the new build and compare it with the baseline per flow (method, URL, `Authorization` header, body). Verify there are no differences apart from timing headers
- [x] 8.2 Verify that a session from the old build survives the switch: log in on the baseline build, then open the new build in the same browser, and the leader is still logged in
- [x] 8.3 Run `npm ci --dry-run`, `npm run build`, `npx --no-install eslint src`, `npm test` and `docker build -t qualitool-frontend:test .`, and verify that all of them succeed
- [x] 8.4 Remove `tmp/modernize-frontend-stack/` with `./scripts/fs.ps1 rm ./tmp/modernize-frontend-stack -Recurse` and verify that it is gone

## Workflow follow-up

- Open a pull request and wait for the CI image build to pass.
- After merging, cut a release with the Release workflow and switch the cluster to the new version tag. Roll back by pointing it to the previous tag.
- Archive the change once the release runs in the cluster.

# Design

## Context

See `proposal.md` for the motivation. The current state is described below.

- **Build**: Create React App 3.4.1 (webpack 4, run with `--openssl-legacy-provider` on Node 26). `homepage` in `package.json` sets the base path `/app`, and the build writes `build/` with assets under `static/`. `public/index.html` uses `%PUBLIC_URL%`.
- **Code**: about 40 files, all `.js` with JSX. Class components with `connect`, no hooks. `src/index.js` creates the Redux store with `createStore` and exports it, and the action modules import it from `../index.js` (a circular import between the entry and the actions). `src/serviceWorker.js` is the CRA template and only calls `unregister()`. It reads `process.env.NODE_ENV` and `process.env.PUBLIC_URL`, as does a `console.log` in `App.js`.
- **Routing**: `<BrowserRouter basename="/app">` with 9 `<Route>`s and no `<Switch>`. Only `Home`, `Login`, `Logout` and `Person` use `history.push`, and only `Person` uses `match.params`, including in `mapStateToProps` and in a direct write to `match.params.person_id`. `Navbar` is wrapped in `withRouter` but doesn't use its props.
- **UI**: Materialize 1.0.0 CSS and JS (`M.Sidenav` in `App.js`), `material-design-icons` for the icon font, `react-select` 3 in `AddComment`, and custom CSS in `src/index.css`.
- **Backend calls**: axios in `src/actions/*` and in a few components. The backend URL is set in `src/reducers/config.js` and overwritten with the same value in `App.js` `componentDidMount`.
- **Image**: `node:26-alpine` build stage and `nginx:1.16.0-alpine` runtime stage. `nginx.conf` is copied to `/etc/nginx/conf.d/nginx.conf`, next to the image's `default.conf`.

## Goals / Non-Goals

**Goals:**
- Each step leaves the app in a state that builds and runs, so the work can be reviewed and, if needed, released step by step.
- Before and after can be compared: the same requests to the backend (see `specs/backend-api-contract`) and the same screens.
- The image layout stays as it is: `build/`, `/app/static/...`, nginx on port 80 (see `specs/container-image-delivery`).

**Non-Goals:**
- No refactoring beyond what the upgrades require. Dead code (for example the old comment methods in `Checkbox.js`, the unused `axios` import in `PersonInfo.js`, the double `connect` in `Person.js`) stays as it is, unless a tool forces a change.
- No TypeScript, no hooks rewrite, no Redux Toolkit, no `StrictMode`.
- No change to how `baseurl` is set and no environment-based configuration.

## Decisions

### 1. Vite replaces Create React App

The Vite configuration sets:
- `base: '/app/'`
- `build.outDir: 'build'` and `build.assetsDir: 'static'`, so the Dockerfile, `.dockerignore`, `.gitignore` and the deep-link scenario (`/app/static/...`) stay valid
- `server.port: 3000`
- `@vitejs/plugin-react`

`index.html` moves from `public/` to the project root and gets the `<script type="module" src="/src/index.jsx">` entry. `%PUBLIC_URL%/favicon.ico` and `%PUBLIC_URL%/manifest.json` become `/favicon.ico` and `/manifest.json`, which Vite prefixes with the base path. `public/` keeps the static files.

Alternatives considered:
- **react-scripts 5:** deprecated, and it would keep many findings that can't be fixed.
- **Rsbuild or Parcel:** viable, but Vite is the default that the React docs recommend and has the larger ecosystem.

### 2. JSX files are renamed to `.jsx`

Vite only treats `.jsx` and `.tsx` as JSX out of the box. Files that contain JSX are renamed with `git mv` so the history is kept. Files without JSX (actions, reducers) stay `.js`. Configuring the transformer to parse JSX in `.js` files depends on the Vite version and its internal transformer, so it is avoided.

### 3. The Redux store moves to its own module

`createStore(...)` moves from `src/index.js` into `src/store.js`. The entry and all action modules import it from there. This removes the circular import from the entry module. CRA tolerated it, but in Vite it is a source of HMR and initialization-order problems. Behaviour is the same, including the Redux DevTools hook.

### 4. React 19 with `createRoot`, react-redux 9, redux 5

`src/index.jsx` uses `createRoot(...).render(<Provider store={store}><App/></Provider>)`, without `StrictMode`, because its double-invoked effects in development would also double the polling setup. Class components and `connect` work unchanged on react-redux 9. `createStore` is still exported by redux 5 and only marked deprecated in the typings, so it stays.

The CRA `serviceWorker.js` is replaced by a few lines that unregister any existing service worker registration. That is the only thing it did before, and clients that once had a worker still get it removed. It no longer uses `process.env`, which doesn't exist in Vite. The `console.log` of `process.env.PUBLIC_URL` in `App.js` switches to `import.meta.env.BASE_URL`.

### 5. React Router 7 in declarative mode, with a `withRouter` shim

The app imports from `react-router` (v7 merges `react-router-dom` into it). `App.jsx` keeps `<BrowserRouter basename="/app">` and `<Navbar/>` outside the routes, and puts the routes into `<Routes>` with `element` props.

A shim in `src/withRouter.jsx` uses `useNavigate`, `useParams` and `useLocation`. It passes `history` (with `push`), `match` (with `params`) and `location` to the wrapped component. These are the props the class components use today. It wraps outside `connect` (for example `withRouter(connect(...)(Person))`), because `Person`'s `mapStateToProps` reads `props.match`. The `Route` elements for `Home`, `Login`, `Logout`, `Person` and `Post` render the wrapped components. `Navbar` loses its `withRouter`, since `NavLink` reads the router context itself.

`Person.handleLinkClicked` no longer writes `this.props.match.params.person_id = id`. The `history.push` before it changes the URL, the shim passes the new `params`, and the existing `componentDidUpdate` comparison of `person_id` reloads the data.

v5 matched `/login` as a prefix (`/login/x` also showed the login page). v7 matches exactly. No link in the app relies on prefix matching, so the routes stay exact.

Alternative considered: **keep v5.3.4.** It avoids the shim, but v5 is frozen and isn't tested on React 19.

### 6. axios 1.x with unchanged calls

Every call keeps its form: `axios.get/post/put/delete(url, [body], {headers})`. axios 1.x serializes object bodies as JSON with `Content-Type: application/json`, as 0.19 did. Network errors still have `error.response === undefined`, which `catchNetworkError` relies on. The comparison of requests (see Migration Plan) is the check that nothing changed.

### 7. Materialize fork 1.2.x, with a fallback to 1.0.0

`materialize-css` 1.0.0 is replaced by `@materializecss/materialize` 1.2.x. The CSS import moves to the fork's `dist/css/materialize.min.css`, and `M` comes from the fork's JS bundle, with `window.M` as a fallback if the bundle doesn't export it. `M.Sidenav` is initialized as before in `App` `componentDidMount`. The 1.x fork keeps the class names and the 1.0 look. 2.x is excluded because it switches to Material 3.

Fallback: if the screenshot comparison shows differences that can't be fixed with a few lines in `src/index.css`, `materialize-css` 1.0.0 stays. Its advisories (Autocomplete, Tooltip, Toast) are then documented as accepted, because the app doesn't use those components (see `specs/dependency-security`).

`material-design-icons` 3.0.1 stays as long as it doesn't produce an audit finding or a build problem. If it does, it is replaced with `material-icons`, which has the same font and the same `material-icons` class.

### 8. react-select 5

`AddComment` only uses the default `Select` export with `value`, `onChange`, `options`, `placeholder` and `tabIndex`, which v5 still accepts. `src/index.css` doesn't style react-select, so the hashed class names of v5 don't matter. The look of the two selects is part of the screenshot comparison.

### 9. ESLint flat config and Vitest

The ESLint that came with `react-scripts` is replaced by ESLint 9 as a devDependency, with `eslint.config.js` (`@eslint/js` recommended, `eslint-plugin-react`, `eslint-plugin-react-hooks`, browser globals). Rules that the current code violates are set to `warn`, so that linting reports problems without blocking. `npx --no-install eslint src` keeps working.

`npm test` becomes `vitest run --passWithNoTests` (it exits instead of watching). Vitest shares the Vite config. A test environment such as jsdom is only added when the first component test needs it.

### 10. Runtime image on a current nginx release

The runtime stage becomes `FROM nginx:<major>.<minor>-alpine` on the current stable line at the time of implementation. Check the available tags on Docker Hub when implementing. `COPY nginx.conf /etc/nginx/conf.d/nginx.conf`, `EXPOSE 80` and `CMD` stay unchanged. The image's `default.conf` stays too, so requests for hosts other than `rqfapp.ch` are handled exactly as before.

Newer official images run scripts in `/docker-entrypoint.d/`:
- an IPv6 `listen` in `default.conf`
- `envsubst` on templates, which only applies if a `templates` folder exists
- worker tuning, which only runs if an environment variable is set

None of them changes the behaviour of `nginx.conf`.

The build stage stays `node:26-alpine` (an LTS line). This step doesn't depend on the code changes and is done first, so the image findings are fixed even before the frontend work is finished.

Alternative considered: **`nginxinc/nginx-unprivileged`.** It is better hardened, but it listens on 8080 and would require a change in the cluster.

### 11. Documentation and agent configuration

`README.md` drops the CRA text and the `CI=true` warning, and documents the new commands and the accepted audit findings.

`AGENTS.md` updates the project facts:
- Vite, React 19, Router 7, axios 1
- no STOMP
- `npm start` no longer opens a browser, so the `BROWSER=none` hint goes away
- the test command

`opencode.jsonc` gets the same ask-on-edit protection for `vite.config.*` and `eslint.config.*` as for `.eslintrc*` and `babel.config.*`, because these files run JS on every build or lint. The comment about `react-scripts` is updated. `scripts/fs.ps1` (`$protectedNames`) gets the same names. Both files are protected, so a person has to approve these edits.

## Risks / Trade-offs

- **The fork changes the look** in places, for example spacing, form fields or the sidenav. Mitigation: the screenshot comparison, a CSS fix in `src/index.css`, or the fallback to 1.0.0 (decision 7).
- **react-select 5 looks slightly different** (focus ring, menu shadow). Mitigation: the screenshot comparison. Small differences can be adjusted with the `styles` prop if needed.
- **axios 1.x changes a header or a body** in an edge case (for example empty bodies on `POST comment/star/...`). Mitigation: compare the requests before and after for every flow in `specs/backend-api-contract`.
- **React 19 batching or timing differences** in the polling or in `componentDidUpdate` chains, for example in `Person` when switching persons. Mitigation: the scenarios in `specs/client-routing` (switching persons, back button) are checked by hand.
- **Exact matching in v7** makes paths like `/login/x` show nothing, which v5 showed as the login page. Accepted, since no link uses them.
- **Sessions after deployment**: the cookie name and path stay `token` and `/`, so leaders who are logged in stay logged in (`specs/backend-api-contract`).
- **The hard-coded `baseurl`** makes testing against a local backend harder. Mitigation: for the comparison, the old and the new build are both pointed to the local backend with a temporary, uncommitted change in `src/reducers/config.js` and `src/App.js`. Nothing with real personal data goes into `tmp/`.

## Migration Plan

1. **Baseline**: on the current `master`, with the local backend in the `dev` profile, record the requests (browser DevTools, HAR export, stored outside the repository or with test data only) and take screenshots of the main pages (login, overview, person with criteria and observations, settings pages, mobile sidenav) at desktop and mobile width.
2. **Steps**, each in its own commit that builds and runs:
   1. runtime image to the current nginx
   2. remove unused dependencies, axios 1.x (still on CRA)
   3. Vite migration (`.jsx` renames, `index.html`, `store.js`, service worker), with React bumped only as far as the JSX runtime requires (16.14)
   4. React 19, react-redux 9, redux 5, React Router 7 with the shim
   5. Materialize fork and react-select 5
   6. ESLint, Vitest, docs and agent configuration
3. **Comparison**: repeat the baseline on the result and compare the requests (method, URL, headers apart from timing headers, body) and the screenshots.
4. **Release**: after merging to `master`, cut a version with the Release workflow. The cluster switches to the new version tag.
5. **Rollback**: point the cluster back to the previous version tag. No data or backend change is involved, and sessions keep working in both directions because the cookie stays the same.

## Open Questions

- Which nginx minor version is the current stable line at implementation time. It is read from Docker Hub when the Dockerfile is changed, and the decision doesn't depend on it.
- Whether the fork's Autocomplete changes fully clear both Autocomplete advisories in `npm audit`. If not, they are documented as accepted, since the app doesn't use Autocomplete.

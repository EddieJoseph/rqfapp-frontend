# Proposal

## Why

The frontend stack dates from 2020 (Create React App 3.4.1, React 16, axios 0.19), and `npm audit` reports 251 findings (21 critical, 68 high). The runtime image is based on `nginx:1.16.0-alpine` from 2019, which carries many unpatched OS and nginx vulnerabilities. Create React App is deprecated, so most findings can't be fixed without replacing the build tooling. The goal is a current, supported stack without changing what the leaders see, how the app behaves, or what it sends to the backend.

## What Changes

- Remove the seven dependencies that are declared but never imported: `@stomp/stompjs`, `react-stomp`, `sockjs-client`, `stomp-websocket`, `websocket`, `jqwidgets-scripts`, `react-materialize`. Live updates stay on the existing 5-second polling.
- Replace Create React App (`react-scripts`) with Vite. The production build still goes to `build/` and is still served under `/app` with the scripts under `/app/static/...`. The bundled ESLint is replaced by a project ESLint config, and Jest by Vitest (there are no tests yet).
- Upgrade React 16 to React 19 (`createRoot` instead of `ReactDOM.render`), react-redux 7 to 9 and redux 4 to 5. The class components, `connect` and `createStore` stay as they are.
- Upgrade React Router 5 to 7 (declarative mode). A small `withRouter` shim keeps passing `history` and `match` to the class components. The routes and URLs stay the same.
- Upgrade axios 0.19 to 1.x. The requests to the backend stay the same: methods, URLs, headers and bodies.
- Replace `materialize-css` 1.0.0 (abandoned, unfixed XSS advisories) with the maintained 1.x fork `@materializecss/materialize` 1.2.x, and upgrade `react-select` 3 to 5. The look is checked by comparing screenshots before and after. If the fork changes the look in a way that can't be fixed with a small CSS change, `materialize-css` 1.0.0 stays and its findings are documented as accepted, because the app doesn't use Autocomplete, Tooltip or Toast.
- Move the runtime image from `nginx:1.16.0-alpine` to a current stable `nginx:<major.minor>-alpine` release, pinned to the minor version. The nginx configuration, port 80 and the URL layout stay the same. The build stage stays on `node:26-alpine`.
- Update `README.md`, `AGENTS.md` and `opencode.jsonc` for the new commands (Vite, ESLint, Vitest).

Out of scope: the way the login token is stored in a cookie, the hard-coded backend URL in `App.js`, rewriting class components as hooks, Redux Toolkit, and any change to the backend.

## Capabilities

### New Capabilities
- `backend-api-contract`: the HTTP requests the frontend sends to the backend (endpoints, methods, headers, bodies, base URL) and how it reads the responses, including the polling of versioned data. This change adds it as a spec so the contract is fixed and can be checked against.
- `client-routing`: the client-side routes under the `/app` base path and how deep links and navigation behave.
- `dependency-security`: rules for the app's dependencies: no known high or critical vulnerabilities, no declared but unused packages, and a documented reason for every remaining finding.

### Modified Capabilities
- `container-image-delivery`: the requirement "The served app is unchanged by the move" fixed the web server as it was. It now allows a newer nginx release, as long as the configuration, port and URL layout stay the same. A new requirement says the runtime base image is a supported nginx release, pinned to its minor version.

## Impact

- **Code**: `src/index.js` (root rendering), `src/App.js` (routes), the components that use `history` or `match` (`Home`, `Login`, `Logout`, `Person`, `Navbar`), the Materialize imports, and JSX files renamed or configured for Vite.
- **Build and config**: `package.json`, `package-lock.json`, the new `vite.config.*` and ESLint config, `public/index.html` (moved and `%PUBLIC_URL%` replaced), `Dockerfile` (runtime base image only).
- **Docs and agent config**: `README.md`, `AGENTS.md`, `opencode.jsonc` (protected, so editing it needs approval).
- **Backend**: no change. `../rqfapp-backend` stays as it is.
- **Cluster**: only the image reference changes. Ports, ingress paths, environment variables and volumes stay the same.

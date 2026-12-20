## Development

The app is built with [Vite](https://vite.dev/). Run these in the project directory:

- `npm start` starts the dev server at [http://localhost:3000/app/](http://localhost:3000/app/). It doesn't open a browser, and the page reloads when you edit a file.
- `npm run build` builds the app for production into `build/` (assets under `build/static/`, served under `/app`).
- `npm test` runs the tests once with Vitest and exits (there are no tests yet).
- `npx --no-install eslint src` lints the sources with ESLint 9 (`eslint.config.mjs`).
- `npm run preview` serves the production build from `build/` locally.

## Build and release

### Image

The container image is built with `docker build .` from the `Dockerfile`. The build stage runs on Node 26 (`node:26-alpine`) and the runtime stage is `nginx:1.30-alpine` (the current stable nginx line). The tag is pinned to a minor version: it picks up patch releases when the image is rebuilt, and moving to a new minor version is a deliberate change in the `Dockerfile`. The production build of the app (`npm run build`) runs inside the image build.

- Dependencies are installed with `npm ci`, exactly as recorded in `package-lock.json`. The build fails if the lockfile doesn't match `package.json`. After changing dependencies, check `npm ci --dry-run` before you commit.
- The build writes `build/` (assets under `/app/static/`, the app is served under `/app`).

### CI (`.github/workflows/ci.yml`)

The image is published to the GitHub Container Registry as `ghcr.io/eddiejoseph/rqfapp-frontend`. No secrets are needed, the workflows use the `GITHUB_TOKEN` of each run.

- **Pull requests** (job `build`): builds the image (`npm ci` and the production build). Nothing is pushed, and the job has read-only access.
- **Pushes to `master`** (job `publish`): builds the image and pushes it with the tags `latest` and `sha-<short-sha>`. `latest` always means the newest `master` build.
- These builds never change `package.json`, never commit, and never create a git tag or a GitHub Release.
- A build that fails (compile error, or a lockfile that doesn't match `package.json`) publishes nothing.

### Release (`.github/workflows/release.yml`)

1. In GitHub, open Actions, select "Release", click "Run workflow" on `master` and enter the version as `X.Y.Z` (no `v` prefix, for example `1.2.3`).
2. The workflow checks the version format and that no tag of that name exists. It sets the version in `package.json` and `package-lock.json` (step "Set version in package.json and package-lock.json"), and builds the image once without pushing it.
3. Only then does it commit `Released X.Y.Z` (only if the version changed) and push the commit and the tag `X.Y.Z` to `master`, as `github-actions[bot]`. The release commit doesn't start `ci.yml`.
4. It pushes the image with the tag `X.Y.Z` (`latest` doesn't move) and creates a GitHub Release for the tag.

If a release fails after the tag was pushed (for example while pushing the image), delete the tag with `git push origin --delete X.Y.Z` and run the release again with the same version.

If branch protection is ever added to `master`, the Actions bot must be allowed to push to `master`, or the release workflow fails at the step "Commit and tag".

### One-time setup

After the first push to `master` has created the package, set its visibility to **Public** (profile, Packages, `rqfapp-frontend`, Package settings, Change visibility). This is a one-way step. After that, `docker pull ghcr.io/eddiejoseph/rqfapp-frontend:<tag>` works without credentials.

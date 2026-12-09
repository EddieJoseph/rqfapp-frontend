# Proposal

## Why

The frontend image is built by an automated build on Docker Hub and stored in the Docker Hub registry. This costs money, the build is configured only in the Docker Hub UI, and there is no defined way to create a versioned release. The backend has already moved to GitHub Actions and the GitHub Container Registry (GHCR). The frontend should follow the same pipeline, so that both images are built, tagged and released the same way.

It is also urgent: the current `Dockerfile` can't build `master` anymore. Its build stage uses `node:12.2.0-alpine`, but the `build` script now passes `--openssl-legacy-provider`, which Node 12 rejects (`node: bad option`). The committed `package-lock.json` is also out of sync with `package.json`, so even a modern `npm ci` refuses to install from it.

## What Changes

- Add a **CI workflow**, the same as in the backend, that builds the image from the `Dockerfile` (which runs the production build of the app):
  - **Pull requests**: build only, nothing is pushed.
  - **Commits to `master`**: build and push to GHCR as `latest` and `sha-<short-sha>`. These builds never change `package.json`, never create a git tag and never create a release.
- Add a **release workflow**, the same as in the backend, that is started manually and takes an explicit version such as `1.2.3`. It:
  - validates the version (strict semver, no `v` prefix, tag doesn't exist yet),
  - sets the version in `package.json` and `package-lock.json`, commits it and creates the git tag (the existing tags `0.0.1` and `0.1.0` have no prefix),
  - builds and pushes the image to GHCR as `1.2.3`,
  - creates a GitHub Release.
- The image is published as `ghcr.io/eddiejoseph/rqfapp-frontend`. The package is public, so the cluster pulls it without credentials.
- **Fix the build stage of the `Dockerfile`**: pin a current Node image (`node:26-alpine`), install with `npm ci` from the lockfile, and remove the global `react-scripts@3.0.1` install and the debug lines. The runtime stage (nginx and `nginx.conf`) stays the same.
- **Repair `package-lock.json`** so that it matches `package.json` and `npm ci` works on the Linux runner.
- Extend `.dockerignore`, so that `.idea`, `.github`, `openspec`, `public/fotos`, certificates and env files don't reach the build context.
- Document the pipeline, the tag scheme and the one-time manual setup in `README.md`.
- The Docker Hub automated build and the old Docker Hub images **stay as they are** during cutover. Nothing is deleted in this change.

## Capabilities

### New Capabilities

- `container-image-delivery`: how the frontend image is built, tagged and published. This covers the PR and `master` builds, the manually started release, the GHCR image name and tag scheme, what a build is allowed to change in the repository, and that the build is reproducible from the lockfile.

### Modified Capabilities

None.

## Impact

- **New files**: `.github/workflows/ci.yml`, `.github/workflows/release.yml`.
- **Changed files**: `Dockerfile` (build stage only), `.dockerignore`, `package-lock.json`, `README.md`. `package.json` changes only when a release is run.
- **Dependencies**: the repaired lockfile adds the missing entries only. The dependency versions that are built into the app stay the same. A test build produced the same vendor bundle hash as the April 2023 build.
- **GitHub settings**: after the first publish, the package visibility must be set to public by hand. This is a one-way step.
- **Branch protection**: `master` has none today. The release workflow pushes a commit and a tag straight to `master` with `GITHUB_TOKEN`.
- **Out of scope**: the Flux and HelmRelease change in the cluster config repo that switches the image reference to GHCR. Also out of scope: removing the Docker Hub build and old images after cutover, upgrading nginx, and the 249 known npm vulnerabilities (for example `axios` 0.19). Each is its own change.
- **Cutover order**: run the first release before the cluster config switches, because the cluster pins a released version.
- **Runtime**: the image serves the same files from the same nginx with the same config. The API URL `https://rqfapp.ch/api/` and the `/app` base path are still compiled into the app, as today.

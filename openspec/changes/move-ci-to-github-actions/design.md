# Design

## Context

For the motivation, see `proposal.md`, section "Why". For the required behavior, see `specs/container-image-delivery/spec.md`. This change follows the backend change `move-ci-to-github-actions` (archived in `rqfapp-backend` on 2026-12-09) as closely as possible. The decisions below say where the frontend is the same and where it has to differ.

These facts about the current state shape the approach:

- **Dockerfile.** Three stages: `build` (`node:12.2.0-alpine`, copies only `package.json`, runs `npm install --only=production` and a global `npm install react-scripts@3.0.1`), `build2` (`COPY . /app`, `npm run build`) and the runtime stage on `nginx:1.16.0-alpine`, which gets `build/` and `nginx.conf`. It needs no build args and no secrets. It also contains debug lines (`RUN ls -a`, `RUN cat /etc/nginx/conf.d/default.conf`) and commented-out lines.
- **The Dockerfile can't build `master`.** Commit `3dd3daf` changed the scripts to `react-scripts --openssl-legacy-provider build`. `react-scripts` passes the flag to `node`, and Node 12 rejects it (`node: bad option: --openssl-legacy-provider`, checked with `node:12.2.0-alpine`). The flag is needed because `react-scripts` 3.4.1 uses webpack 4, which needs the legacy OpenSSL provider on Node 17 and later.
- **Lockfile out of sync.** The same commit upgraded `package-lock.json` from `lockfileVersion` 1 to 3, using npm 12.2.0 on Windows. `npm ci` rejects it with every npm tried (10, 11 and 12, including the local one):
  - the optional peer `typescript` is missing,
  - `bindings` and `file-uri-to-path` are missing. They are dependencies of the macOS-only `fsevents@1`, which is nested under `watchpack`, `jest-haste-map` and `webpack-dev-server`.
  The current Dockerfile doesn't notice, because it ignores the lockfile.
- **Spike result.** In `node:26-alpine` (Node 26.14, npm 11.21.3): `npm install --package-lock-only` on top of the committed lockfile, then `npm ci`, then `npm run build` succeeds. The install takes about 2 minutes, the build about 13 seconds, and the build prints "Compiled with warnings." The resulting image serves a deep link (`/person/1`, host `rqfapp.ch`) with 200. Its `index.html` references `/app/static/js/...`. The vendor chunk `2.e6412a9f.chunk.js` has the same hash as the April 2023 build, so the libraries compiled into the app didn't change.
- **No tests.** There are no `*.test.js` files. In CI mode, `react-scripts test` fails with "no tests found".
- **Version.** `package.json` has version `0.1.0`. The git tags `0.0.1` and `0.1.0` exist (no `v` prefix). Nothing reads the version at runtime.
- **Repository.** `github.com/EddieJoseph/rqfapp-frontend`, a single `master` branch, no branch protection. There is no `.github/` directory and no `AGENTS.md`. `README.md` is the unchanged Create React App text.
- **Build context.** `.dockerignore` excludes only `.git`, `node_modules` and `build`. `public/fotos/**` is gitignored. If it exists in a working tree, it would be copied into `build/` and into the image. `.idea`, `openspec`, `opencode.jsonc`, `/certs` and `.env*.local` reach the context too.
- **Compiled-in settings.** The API URL `https://rqfapp.ch/api/` and the router base `/app` are in the source code, and `homepage` in `package.json` sets the asset paths to `/app/...`. The image is therefore built for production only, as today.
- **Agent permissions.** `opencode.jsonc` requires a confirmation before an agent edits `package.json` or `package-lock.json`, or runs `npm install` or `npm ci`.

## Goals / Non-Goals

**Goals:**
- The same pipeline shape as the backend: two small workflow files, no secrets to maintain.
- A build that fails can never produce a published image.
- A release is the only way a version, a tag or a GitHub Release comes into existence.
- The image is built reproducibly from the lockfile.

**Non-Goals:**
- Changing the app, the runtime stage, `nginx.conf` or the URLs compiled into the app.
- Upgrading `react-scripts`, webpack, nginx or any dependency, or fixing `npm audit` findings.
- Adding tests or a test step, and making the build fail on compiler warnings.
- Multi-arch images, image signing, SBOMs or vulnerability scanning.
- Building one image for several environments (runtime configuration of the API URL).
- Everything in the cluster config repo, and removing Docker Hub.

## Decisions

### D1: Two workflow files (same as backend)

`ci.yml` handles `pull_request` and pushes to `master`. `release.yml` handles only `workflow_dispatch`. The structure, permissions and job names are the same as in the backend, so the two repositories can be read side by side.

**Why not one file?** The two have different triggers, permissions and failure rules. In separate files, each file's permissions can be read at a glance, and a mistake in the release logic can't affect the ordinary build.

### D2: The Docker build is the check

Both workflows build with `docker/build-push-action` and don't run `npm` on the runner. In the backend, the build includes the tests. Here, the build is `npm ci` plus `npm run build`. It proves that the lockfile is valid and that the app compiles. There's nothing else to run, since the repository has no tests.

**Why not `npm run build` on the runner?** It would run the build twice, possibly with a different Node. Also, GitHub Actions sets `CI=true` on the runner. With that, `react-scripts build` treats warnings as errors, and the current code has warnings. `docker build` doesn't pass the runner's environment into the build, so the build in the image behaves like a local build. **Rule:** don't pass `CI` as a build arg or environment variable into the Docker build. Making warnings fatal is a separate decision.

**Builds once per workflow run.** The release flow builds the image twice (D6, steps 3 and 5), but both builds run in the same job on the same Buildx builder. The second build is served from the builder's own layer cache, so `npm ci` and `npm run build` don't run again.

### D3: Separate jobs for build-only and publish in `ci.yml` (same as backend)

- Job `build` runs on `pull_request`. It has `permissions: contents: read` and `push: false`. It never logs in to GHCR.
- Job `publish` runs on `push` to `master`. It has `permissions: contents: read, packages: write`, logs in with `GITHUB_TOKEN`, and pushes `latest` and `sha-<short-sha>`.

**Why not one job with a conditional push?** Then a pull request run would hold a token with `packages: write` as well. Splitting the jobs makes the spec requirement "PR builds have no write access" true by construction.

**Concurrency.** Group by ref. For PRs, `cancel-in-progress: true`. For `master`, `cancel-in-progress: false`, so an older run can't be cancelled halfway through pushing, and runs are queued.

### D4: Tags and image name (same as backend)

- The image name is hardcoded as `ghcr.io/eddiejoseph/rqfapp-frontend`, in an `env` value at the top of each workflow. GHCR requires lowercase.
- `docker/metadata-action` produces the tags and the OCI labels. For `master`: `latest` and `type=sha,prefix=sha-`. For releases, the tag is the exact version, with `flavor: latest=false`.
- The label `org.opencontainers.image.source` links the package to the repository, which gives this repository's workflows push access. For this to work, **the first publish must come from the workflow**, not from a `docker push` on a laptop.
- `latest` means "newest master build". Releases don't move it.

### D5: Layer caching with the GitHub Actions cache (same as backend)

`cache-from: type=gha` and `cache-to: type=gha,mode=max`. With `mode=max`, the `npm ci` layer is cached. It only depends on `package.json` and `package-lock.json`, so most builds skip the 2-minute install.

**Shared cache scope.** Each repository has its own GHA cache, so the frontend and backend caches can't collide. No `scope` is needed.

### D6: Release flow and its order (same as backend, different version tool)

The order is the same as in the backend, and for the same reasons: a failure leaves nothing behind until the git push.

```
 workflow_dispatch(version)
   |
   0. require    github.ref == refs/heads/master
   1. validate   regex ^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$
   |             git ls-remote --tags: tag must not exist
   2. set ver.   npm version <v> --no-git-tag-version --allow-same-version
   |             -> verify package.json .version and package-lock.json
   |                .version and .packages[""].version == <v>
   3. build      docker build, push:false  (npm ci + build, fills cache)
   |             ----- nothing is published yet; failure = no side effects -----
   4. git        commit "Released <v>" (skipped if both files are unchanged)
   |             tag <v>; git push --atomic origin HEAD:master <v>
   |             ----- point of no return for the version -----
   5. push image build-push-action again (cache hit), push:true, tag <v>
   6. release    gh release create <v> --generate-notes --verify-tag
```

- **`npm version` instead of `versions-maven-plugin`.** It edits `version` in `package.json` and both version fields in `package-lock.json`, and touches nothing else. `--no-git-tag-version` stops it from committing and tagging, because step 4 does that after the build. `--allow-same-version` lets a rerun after a failed release (see Risks) work without an error. Then step 4 doesn't create a second commit. The runner's preinstalled Node is enough, since `npm version` only edits JSON. No `npm install` runs on the runner.
- **Verify after setting.** Read the three version fields back with `node -p` and compare them with the input, as the backend does with `help:evaluate`.
- **Order, atomic push, commit identity and message** are as in the backend: git before the image push, `--atomic`, `github-actions[bot]`, "Released <version>". Pushes made with `GITHUB_TOKEN` don't start `ci.yml`, so the release commit doesn't publish a second `latest`.
- **The version isn't visible in the app.** Nothing reads it at build time or at runtime, and `package.json` doesn't reach the runtime stage. A release image therefore serves the same files as the `master` image of the same code. Showing the version in the app is out of scope.

### D7: Fix the Dockerfile build stage

The build stage becomes:

```
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build
```

The runtime stage stays as it is (`nginx:1.16.0-alpine`, `COPY --from=build /app/build ...`, `COPY nginx.conf ...`, `EXPOSE 80`, `CMD`). Only the debug line `RUN cat /etc/nginx/conf.d/default.conf` and the commented-out lines are removed.

- **Node 26, pinned by major version.** It is the current LTS line and the same major version as local development (Node 26.11). The spike shows that webpack 4 builds on it with `--openssl-legacy-provider`. A major tag gets security patches but no surprise major upgrade. This matches the backend's `maven:3.9-eclipse-temurin-17`. Node 22 and 24 weren't tested past the install step, because the broken lockfile stopped them first.
- **The image's npm (11.x) is not pinned.** npm 11 and 12 both read and write `lockfileVersion` 3. Once the lockfile is valid (D8), `npm ci` works with both. Pinning npm 12 would add a global install step to every uncached build and gains nothing.
- **`npm ci` instead of `npm install`.** It installs exactly what is in the lockfile and fails if the lockfile doesn't match `package.json` (spec: "Dependencies are installed exactly from the lockfile"). `--only=production` is dropped. All dependencies are in `dependencies` and there are no `devDependencies`, so it made no difference.
- **No global `react-scripts`.** The global `react-scripts@3.0.1` didn't match the 3.4.1 in `package.json`, and `npm run build` uses the local one from `node_modules/.bin` anyway.
- **Two stages instead of three.** Copying the package files first and the source afterwards keeps the `npm ci` layer cacheable, as `build`/`build2` tried to do.

### D8: Repair `package-lock.json`

Regenerate the missing entries with `npm install --package-lock-only` inside `node:26-alpine` (the build image, Linux), on top of the committed lockfile, and commit the result. This is the exact step that succeeded in the spike.

- **Why in the container, not on Windows?** The broken entries came from a run of npm 12 on Windows. A Linux run records the platform-specific optional dependencies that the Linux build needs, and the result is proven to work with the build image.
- **Why `--package-lock-only` on top of the existing file, not a fresh lockfile?** It only adds what is missing and keeps every resolved version. The spike confirms this: the vendor chunk hash is unchanged. A fresh lockfile would re-resolve every `^` range and change dependencies without need.
- **Check it both ways.** After the repair, `npm ci --dry-run` must pass in `node:26-alpine` and with the local npm 12 on Windows. If the local npm still rejects it, that is a local-tooling problem (see Risks), and the container result counts.
- The agent permissions in `opencode.jsonc` mean the person running the tasks must confirm this edit.

### D9: `.dockerignore`

Exclude: `.git`, `.github`, `.idea`, `openspec`, `node_modules`, `build`, `public/fotos`, `cert`, `certs`, `*.pem`, `*.p12`, `*.cer`, `.env.local`, `.env.*.local`, `npm-debug.log*`, `opencode.jsonc`, `README.md`.

**Keep** `package.json`, `package-lock.json`, `public/`, `src/` and `nginx.conf`: the build and the runtime stage need them.

- **`public/fotos`.** Everything in `public/` is copied into the build output and served. The folder is gitignored, so it never exists on the runner. Excluding it makes a local build behave the same and keeps local photos out of locally built images.
- **`.env*.local`.** `react-scripts` reads them at build time, so a local `docker build` could compile local settings into the app. `.env` and `.env.production` are not excluded. None exist today, and if one is ever committed, it is meant to be part of the build.

### D10: Actions versions (same as backend)

Use the same major versions as the backend workflows: `actions/checkout@v7`, `docker/setup-buildx-action@v4`, `docker/login-action@v4`, `docker/metadata-action@v6`, `docker/build-push-action@v7`. Check at implementation time whether a newer major version exists. If so, use it, and note it as a follow-up for the backend. Pin by major tag, as the backend does.

### D11: Documentation in `README.md`

There is no `AGENTS.md` in this repository, and `README.md` contains only the Create React App text. Add a section "Build and release" at the top of `README.md`. It covers the two workflows and their triggers, the tag scheme, how to start a release, the recovery after a failed release, the one-time step of making the package public, and the rules from D2 (no `CI` in the Docker build) and D8 (check `npm ci` after changing dependencies). The Create React App text stays below it.

**Alternative:** a new `AGENTS.md`, as in the backend. It was not chosen because this repository doesn't have one yet, and the pipeline concerns people as well as agents.

## Risks / Trade-offs

- **[Risk] The release's git push succeeds but the image push or release creation fails.** The tag exists, so a rerun with the same version is refused. → Recovery, documented in `README.md`: delete the tag (`git push origin --delete 1.2.3`) and rerun the same version. `--allow-same-version` and the "skip commit if unchanged" rule make the rerun clean.
- **[Risk] `master` moves between starting the release and the push.** The atomic push is rejected. → The release fails with nothing published. Rerun it.
- **[Risk] Adding branch protection to `master` later breaks the release push.** → Noted in `README.md`. The fix then is a bypass for the Actions bot or a PR-based release flow, which is a separate change.
- **[Risk] Package visibility is private after the first publish, so the cluster can't pull.** → Manual step in the tasks, before any cutover. It is one-way, which is accepted.
- **[Risk] A later local `npm install` with npm 12 on Windows breaks the lockfile again.** → The PR build fails at `npm ci` before anything is published, which is the intended guard. `README.md` says to check with `npm ci --dry-run` after changing dependencies.
- **[Risk] A future Node 26 patch or a later major version removes the legacy OpenSSL provider.** → The pinned major version keeps the build stable. Moving off webpack 4 (upgrading `react-scripts`) is the long-term fix and a separate change.
- **[Risk] The runtime base `nginx:1.16.0-alpine` is old and unpatched.** → Accepted for this change, so that the served behavior stays identical. Upgrading it is a separate change.
- **[Trade-off] The Docker Hub build is already broken.** If the cluster tracks a moving Docker Hub tag, it gets no new frontend versions until the cutover. Nothing is lost by switching, but the old Docker Hub images are the only rollback target.
- **[Risk] GHA cache eviction (7 days unused, 10 GB total).** → Only slows the next build by about 2 minutes.

## Migration Plan

1. Merge the workflows, the Dockerfile change, `.dockerignore`, the repaired lockfile and the README section. The first `master` build pushes `latest` and `sha-*`, which creates the package.
2. Set the package visibility to **Public** (one time, manual).
3. Run the release workflow for the first release. Check that an anonymous `docker pull ghcr.io/eddiejoseph/rqfapp-frontend:<version>` works.
4. In the cluster config repo (separate change): switch the image reference to GHCR and pin the released version.
5. Later, once the cluster runs from GHCR: remove the Docker Hub automated build and the old images (separate, not in this change).

**Rollback:** until step 4 nothing consumes the new image, so everything before it can be reverted or ignored. After step 4, point the cluster config back at the old Docker Hub tag, which still exists.

## Open Questions

- **First release number.** `0.1.1`, `0.2.0` or `1.0.0`? It can be decided when running the first release.
- **Cleanup of `sha-*` tags.** They accumulate on GHCR with every master build. A retention rule can be added later, for both repositories.

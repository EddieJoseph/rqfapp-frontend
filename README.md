## Build and release

### Image

The container image is built with `docker build .` from the `Dockerfile`. The build stage runs on Node 26 (`node:26-alpine`) and the runtime stage is `nginx:1.30-alpine` (the current stable nginx line). The tag is pinned to a minor version: it picks up patch releases when the image is rebuilt, and moving to a new minor version is a deliberate change in the `Dockerfile`. The production build of the app (`npm run build`) runs inside the image build.

- Dependencies are installed with `npm ci`, exactly as recorded in `package-lock.json`. The build fails if the lockfile doesn't match `package.json`. After changing dependencies, check `npm ci --dry-run` before you commit.
- Don't pass `CI` into the Docker build (neither as a build arg nor as an environment variable). With `CI=true`, `react-scripts build` treats compiler warnings as errors, and the current code has warnings.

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

---

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.<br>
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.<br>
You will also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.<br>
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.<br>
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.<br>
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can’t go back!**

If you aren’t satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (Webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you’re on your own.

You don’t have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn’t feel obligated to use this feature. However we understand that this tool wouldn’t be useful if you couldn’t customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: https://facebook.github.io/create-react-app/docs/code-splitting

### Analyzing the Bundle Size

This section has moved here: https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size

### Making a Progressive Web App

This section has moved here: https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app

### Advanced Configuration

This section has moved here: https://facebook.github.io/create-react-app/docs/advanced-configuration

### Deployment

This section has moved here: https://facebook.github.io/create-react-app/docs/deployment

### `npm run build` fails to minify

This section has moved here: https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify

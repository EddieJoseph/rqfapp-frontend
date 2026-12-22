# container-image-delivery Specification

## Purpose

Defines how the frontend container image is built, tagged and published to the GitHub Container Registry, and what each kind of build may change in the repository. This lets the cluster pin a released version, while ordinary commits never create one.

## Requirements

### Requirement: Pull requests are verified but not published
For every pull request, the pipeline SHALL build the image from the `Dockerfile`, including the production build of the app, and SHALL NOT push anything to any registry. The pipeline SHALL NOT use write access to packages or repository contents for these builds.

#### Scenario: Pull request that builds
- **WHEN** a pull request is opened or updated and the image build succeeds
- **THEN** the check is green and no image, tag or release is created

#### Scenario: Pull request that breaks the build
- **WHEN** a pull request contains code that fails to compile, or a dependency change that can't be installed from the lockfile
- **THEN** the check fails and nothing is published

### Requirement: Master builds publish a moving image
For every commit pushed to `master`, the pipeline SHALL build the image and, only if the build succeeds, push it to GHCR with the tags `latest` and `sha-<short-commit-sha>`.

#### Scenario: Commit to master
- **WHEN** a commit is pushed to `master` and the build succeeds
- **THEN** `ghcr.io/eddiejoseph/rqfapp-frontend:latest` and `...:sha-<short-sha>` both point to the image built from that commit

#### Scenario: Failing build on master
- **WHEN** the build fails for a commit on `master`
- **THEN** no tag is created or moved, and `latest` keeps pointing to the previous image

### Requirement: Master builds do not create releases
A build triggered by a pull request or a push SHALL NOT change the version in `package.json` or `package-lock.json`, SHALL NOT commit to the repository, SHALL NOT create a git tag and SHALL NOT create a GitHub Release.

#### Scenario: Ordinary commit
- **WHEN** a commit is pushed to `master`
- **THEN** the repository has no new tag, no new release and no commit made by the pipeline

### Requirement: Releases are started manually with an explicit version
A release SHALL only be started by a person, who gives the version to release. The version SHALL be a strict semantic version of the form `MAJOR.MINOR.PATCH` without a prefix. The release SHALL be refused, before anything is changed, if the version has another format or if a git tag of the same name already exists.

#### Scenario: Valid version
- **WHEN** a person starts the release with the version `1.2.3` and no tag `1.2.3` exists
- **THEN** the release proceeds

#### Scenario: Invalid format
- **WHEN** a person starts the release with `v1.2.3`, `1.2` or `1.2.3-rc1`
- **THEN** the run fails immediately and no commit, tag, image or release is created

#### Scenario: Version already released
- **WHEN** a person starts the release with a version for which a git tag already exists, such as `0.1.0`
- **THEN** the run fails immediately and no commit, tag, image or release is created

### Requirement: A release produces a version, a tag, an image and a release entry
When a release succeeds, the version in `package.json` and `package-lock.json` SHALL equal the released version and SHALL be committed on `master`. A git tag with the exact version SHALL point to that commit. The image built from that commit SHALL be available on GHCR with the tag of the exact version. A GitHub Release for that tag SHALL exist.

#### Scenario: Successful release
- **WHEN** the release `1.2.3` succeeds
- **THEN** `package.json` and `package-lock.json` on `master` have version `1.2.3`, the tag `1.2.3` points to the commit that has it, `ghcr.io/eddiejoseph/rqfapp-frontend:1.2.3` can be pulled, and a GitHub Release `1.2.3` exists

#### Scenario: Build fails during a release
- **WHEN** the image build fails during a release
- **THEN** no commit, tag, image or GitHub Release is created, and the person starting the release is told which step failed

### Requirement: Release images are not overwritten
Once a version tag has been published, the pipeline SHALL NOT push a different image under that tag. A release SHALL NOT move the `latest` tag.

#### Scenario: Release after master builds
- **WHEN** a release is made and `latest` pointed to the newest master build before
- **THEN** `latest` still points to the newest master build afterwards

### Requirement: Image is publicly pullable from GHCR
The image SHALL be published at `ghcr.io/eddiejoseph/rqfapp-frontend` and SHALL be pullable without credentials. The pipeline SHALL NOT publish to Docker Hub.

#### Scenario: Anonymous pull
- **WHEN** a client without credentials runs `docker pull ghcr.io/eddiejoseph/rqfapp-frontend:<version>` for a released version
- **THEN** the image is pulled

### Requirement: Builds use no stored credentials
The pipeline SHALL authenticate to GHCR and to the repository only with the credentials that GitHub provides to each run. It SHALL NOT require repository secrets, personal access tokens or Docker Hub credentials.

#### Scenario: Fresh repository settings
- **WHEN** the workflows run in the repository with no secrets configured
- **THEN** pull request, master and release runs all complete

### Requirement: Dependencies are installed exactly from the lockfile
The image build SHALL install the app's dependencies exactly as recorded in the committed `package-lock.json`. It SHALL fail instead of resolving different versions when the lockfile doesn't match `package.json`.

#### Scenario: Lockfile in sync
- **WHEN** the image is built twice from the same commit
- **THEN** both builds install the same dependency versions

#### Scenario: Lockfile out of sync
- **WHEN** `package.json` is changed without updating `package-lock.json`
- **THEN** the image build fails and nothing is published

### Requirement: Build context excludes local and sensitive files
Files that must not be part of the image build, such as `.git`, `node_modules`, `build`, `public/fotos`, IDE settings, key and certificate files and local env files, SHALL be excluded from the Docker build context.

#### Scenario: Local photos present in the working tree
- **WHEN** an image is built from a working tree that contains files under `public/fotos/`
- **THEN** those files are not part of the served app in the image

### Requirement: Runtime base image is a supported nginx release
The runtime stage of the image SHALL be based on an nginx release that nginx still supports (the current stable or mainline line), referenced by an explicit major.minor tag and not by `latest`, `stable` or `mainline`.

#### Scenario: Base image reference
- **WHEN** the `Dockerfile` is read
- **THEN** the runtime stage uses `nginx/nginx-unprivileged:<major>.<minor>-alpine` or a more specific tag of a supported release

#### Scenario: Image scan
- **WHEN** the built image is scanned with a container vulnerability scanner
- **THEN** it reports no critical findings in the base image that a newer patch release of the same nginx line would fix

### Requirement: Container runs as a non-root user
The image SHALL run the web server, including its master process, as a non-root user declared by a numeric user id in the image.

#### Scenario: Default user
- **WHEN** the image is started without a user override
- **THEN** all nginx processes run as UID 101

### Requirement: Container works with a read-only root filesystem
The container SHALL start and serve the app with a read-only root filesystem when `/tmp` is writable.

#### Scenario: Read-only start
- **WHEN** the image is started with a read-only root filesystem and a writable `/tmp`
- **THEN** it keeps running and serves the app on port 8080

### Requirement: The served app keeps its URL layout
The runtime image SHALL serve the app with nginx on port 8080, under the same URL layout and with the same server behavior for IPv4 and IPv6 requests. The repository documentation SHALL name the port, the user and the runtime settings a deployment needs.

#### Scenario: Deep link under the base path
- **WHEN** a client requests a client-side route such as `/person/1` on port 8080 with the host `rqfapp.ch`
- **THEN** the server answers with the app's `index.html`, and its script references point to `/app/static/...`

#### Scenario: Deployment settings
- **WHEN** a person reads `README.md` to deploy the image
- **THEN** it names port 8080, UID 101, the read-only root filesystem and the writable `/tmp`

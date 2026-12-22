# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Runtime base image is a supported nginx release
The runtime stage of the image SHALL be based on an nginx release that nginx still supports (the current stable or mainline line), referenced by an explicit major.minor tag and not by `latest`, `stable` or `mainline`.

#### Scenario: Base image reference
- **WHEN** the `Dockerfile` is read
- **THEN** the runtime stage uses `nginx/nginx-unprivileged:<major>.<minor>-alpine` or a more specific tag of a supported release

#### Scenario: Image scan
- **WHEN** the built image is scanned with a container vulnerability scanner
- **THEN** it reports no critical findings in the base image that a newer patch release of the same nginx line would fix

## REMOVED Requirements

### Requirement: The served app is unchanged by the move
**Reason**: It fixes the port and requires that a deployment only changes the image reference. It described the move to GHCR, which is complete.
**Migration**: Replaced by "The served app keeps its URL layout". Deployments change the container port from 80 to 8080.

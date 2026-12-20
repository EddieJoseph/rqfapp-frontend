# Spec Delta

## MODIFIED Requirements

### Requirement: The served app is unchanged by the move
The runtime image SHALL keep the same web server (nginx), server configuration, port and URL layout as before this change, so that the cluster only needs to change the image reference. Updating the nginx release of the runtime base image SHALL NOT change the server configuration, the port or the URL layout.

#### Scenario: Deep link under the base path
- **WHEN** the image from this pipeline is started and a client requests a client-side route such as `/person/1` with the host `rqfapp.ch`
- **THEN** the server answers with the app's `index.html`, and its script references point to `/app/static/...`

#### Scenario: Cutover
- **WHEN** the cluster switches from the Docker Hub image to the GHCR image of the same code
- **THEN** it needs no change to ports, environment variables, ingress paths or mounted volumes

#### Scenario: Newer nginx release
- **WHEN** the cluster switches from an image with the old nginx release to an image with a newer nginx release of the same code
- **THEN** it needs no change to ports, environment variables, ingress paths or mounted volumes, and the deep-link scenario above still holds

## ADDED Requirements

### Requirement: Runtime base image is a supported nginx release
The runtime stage of the image SHALL be based on an nginx release that nginx still supports (the current stable or mainline line), referenced by an explicit major.minor tag and not by `latest`, `stable` or `mainline`.

#### Scenario: Base image reference
- **WHEN** the `Dockerfile` is read
- **THEN** the runtime stage uses `nginx:<major>.<minor>-alpine` or a more specific tag of a supported release

#### Scenario: Image scan
- **WHEN** the built image is scanned with a container vulnerability scanner
- **THEN** it reports no critical findings in the base image that a newer patch release of the same nginx line would fix

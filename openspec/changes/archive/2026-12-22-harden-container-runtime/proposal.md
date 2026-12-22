# Proposal

## Why

The frontend container starts nginx as root and assumes a writable filesystem. Running it as a non-root user with a read-only root filesystem limits what an attacker who gets into the container can do, including changing the JavaScript that leaders load.

## What Changes

- The runtime stage of the image uses the unprivileged nginx image and runs as UID 101.
- **BREAKING**: the container listens on port 8080 instead of 80. The cluster has to change its port together with the image.
- The container runs with a read-only root filesystem, given a writable `/tmp`.
- `README.md` documents the port, the user and the runtime settings the cluster needs.

Out of scope: every other hardening measure, such as security headers, changes to login or logout, and CI changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `container-image-delivery`: the image runs as non-root and supports a read-only root filesystem, the port changes to 8080, and the runtime base image is the unprivileged nginx image.

## Impact

- `Dockerfile`, `nginx.conf`, `README.md`.
- Cluster configuration, which is not in this repository: container port, Service `targetPort`, `securityContext` and a volume at `/tmp`.
- The image alone does not make the filesystem read-only. That takes effect only through the cluster settings.

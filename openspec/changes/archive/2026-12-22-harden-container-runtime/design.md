# Design

## Context

See proposal.md for the motivation.

- The runtime stage is `nginx:1.30-alpine` without a `USER` instruction.
- `nginx.conf` is copied to `/etc/nginx/conf.d/nginx.conf`, next to the base image's `default.conf`. Its server block has no `listen` line, so it gets nginx's default, which is port 80 as root and port 8000 otherwise.
- There are no deployment manifests in this repository.

## Goals / Non-Goals

**Goals:**
- Non-root by default from the image itself.
- Start and serve with a read-only root filesystem and only `/tmp` writable.
- Same URL layout and responses as today.

**Non-Goals:**
- Response headers, TLS or any other nginx behavior.
- Writing cluster manifests.

## Decisions

### D1: `nginx/nginx-unprivileged:1.30-alpine` as the runtime base

It runs as numeric UID 101, listens on 8080 in its `default.conf`, and keeps the PID file and temp directories in `/tmp`. The numeric UID lets Kubernetes verify `runAsNonRoot`. Releases from 1.30.6 on are published under `nginx/`, not the old `nginxinc/` name.

Alternative: keep `nginx:1.30-alpine` and add `USER` with our own changes to the PID and temp paths. That means maintaining what the unprivileged image already does.

### D2: Port 8080, declared explicitly

`nginx.conf` gets `listen 8080;` and `listen [::]:8080;`, and the `Dockerfile` says `EXPOSE 8080`.

The IPv6 line is needed because the base image's startup script adds IPv6 listening to `default.conf` by editing the file, which it can't do on a read-only filesystem.

For the same reason the `Dockerfile` adds `listen [::]:8080;` to `default.conf` at build time. `default.conf` answers every host name other than `rqfapp.ch`. Without the line, IPv6 requests for those names would reach our server block and get the app, while IPv4 requests get 404 on deep links. The build fails if the line can't be added.

Alternative: replace `default.conf` with `nginx.conf`. Every host name would then get the app, which changes the behavior over IPv4.

Alternative: stay on port 80. Binding it as non-root depends on the container runtime's settings.

### D3: Only `/tmp` is writable

The cluster mounts an `emptyDir` at `/tmp` and sets `readOnlyRootFilesystem: true`. For a local check the equivalent is `docker run --read-only --tmpfs /tmp`.

Settings to document for the cluster:

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 101
  readOnlyRootFilesystem: true
volumeMounts:
  - name: tmp
    mountPath: /tmp
volumes:
  - name: tmp
    emptyDir: {}
```

## Risks / Trade-offs

- [Image deployed without the port change, the app is unreachable] → Deploy both together. Pin a release version in the cluster instead of `latest`, so a push to `master` does not switch the port unnoticed.
- [The startup script logs that it can't modify `default.conf`] → Expected, IPv6 is covered by D2 for both server blocks.

## Migration Plan

1. Before merging, check which tag the cluster uses. If it is `latest`, pin the current release first.
2. Merge and create a release.
3. In the cluster, change the image tag, container port, Service `targetPort`, `securityContext` and `/tmp` volume in one step.
4. Rollback: restore the previous manifest, which has the old tag and port 80.

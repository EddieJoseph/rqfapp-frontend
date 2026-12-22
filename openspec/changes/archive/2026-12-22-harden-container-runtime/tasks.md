# Tasks

## 1. Image

- [x] 1.1 In `Dockerfile`, change the runtime stage to `nginx/nginx-unprivileged:1.30-alpine` and `EXPOSE 8080`. Verify: `docker build -t qualitool-frontend:test .` succeeds.
- [x] 1.2 In `nginx.conf`, add `listen 8080;` and `listen [::]:8080;` to the server block. Verify: rebuild succeeds and task 1.3 passes.
- [x] 1.3 Run the image with `docker run --read-only --tmpfs /tmp -p 18080:8080` (needs approval). Verify: the container keeps running, `/person/1` with `Host: rqfapp.ch` returns `index.html` with `/app/static/` references over IPv4 and IPv6 (`[::1]` inside the container), and `docker top` shows only UID 101.
- [x] 1.4 In `Dockerfile`, add `listen [::]:8080;` to the base image's `default.conf` (design D2). Verify: on a read-only container, `/person/1` gives the same status over IPv4 and IPv6, both with `Host: rqfapp.ch` (200) and without it (404), and the container also starts without `--read-only`.

## 2. Documentation

- [x] 2.1 Update the "Image" section of `README.md` with the new base image, port 8080, UID 101 and the cluster settings from design D3. Verify: the section matches the `Dockerfile` and `nginx.conf`.

## Workflow follow-up

- Apply the design's migration plan: pin the cluster's image tag if it uses `latest`, then change tag, port, `securityContext` and `/tmp` volume together.
- After deployment, check `https://rqfapp.ch/app/` and a deep link.

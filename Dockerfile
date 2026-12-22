# build environment
FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# production environment
FROM nginx/nginx-unprivileged:1.30-alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/nginx.conf
# The base image adds this line at startup, which fails on a read-only filesystem.
RUN sed -i 's/listen  *8080;/&\n    listen [::]:8080;/' /etc/nginx/conf.d/default.conf \
    && grep -qF 'listen [::]:8080;' /etc/nginx/conf.d/default.conf
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]

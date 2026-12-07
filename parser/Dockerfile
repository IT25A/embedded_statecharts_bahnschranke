# ---- build stage ----
FROM node:26-alpine AS build
WORKDIR /app

# dependencies first, so this layer stays cached while only the source changes
COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .
RUN npm run build

# ---- runtime stage ----
# unprivileged nginx: runs as a normal user and needs no extra permissions
FROM nginxinc/nginx-unprivileged:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 3000

# the container is "healthy" as long as the start page answers
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3000/ || exit 1
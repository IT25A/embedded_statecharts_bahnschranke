# ---- build stage ----
FROM node:26-alpine AS build
WORKDIR /app

# dependencies first, so this layer stays cached while only the source changes
COPY package.json package-lock.json .npmrc ./
RUN npm ci

COPY . .
RUN npm run build

# ---- runtime stage ----
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 3000
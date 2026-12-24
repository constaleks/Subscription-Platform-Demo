FROM node:22-alpine AS build

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY frontend ./

# Empty values make the app call the API and Reverb on its own domain.
# The Reverb app key is public: every browser receives it.
ARG VITE_REVERB_APP_KEY
ARG VITE_API_BASE_URL=""
ARG VITE_REVERB_HOST=""
ARG VITE_REVERB_PORT=""
ARG VITE_REVERB_SCHEME=""

RUN test -n "$VITE_REVERB_APP_KEY" || { echo "Build arg VITE_REVERB_APP_KEY is required" >&2; exit 1; }
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.28-alpine

COPY _docker/frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

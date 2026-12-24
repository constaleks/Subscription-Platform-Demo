FROM nginxinc/nginx-unprivileged:1.28-alpine

COPY _docker/nginx/backend.conf /etc/nginx/conf.d/default.conf
COPY backend/public /var/www/backend/public

#!/bin/sh
set -e

# storage/ and bootstrap/cache may be empty volumes (read-only root filesystem)
mkdir -p storage/app/private storage/app/public storage/framework/cache/data \
    storage/framework/sessions storage/framework/views storage/logs bootstrap/cache

# Caches config, routes, events and views from this container's environment
php artisan optimize

exec "$@"

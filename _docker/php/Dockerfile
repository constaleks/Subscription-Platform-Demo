FROM php:8.4-fpm AS base

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq-dev \
    libzip-dev \
    libicu-dev \
    && docker-php-ext-install \
        pdo_pgsql \
        pgsql \
        bcmath \
        pcntl \
        intl \
        opcache \
        zip \
    && rm -rf /var/lib/apt/lists/*

RUN pecl install redis \
    && docker-php-ext-enable redis \
    && rm -rf /tmp/pear

WORKDIR /var/www/backend

# Local development (docker-compose.yml): the code is mounted, not copied
FROM base AS dev

RUN apt-get update && apt-get install -y --no-install-recommends git unzip \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Containers run as the host UID, which has no home directory in this image.
# A writable HOME lets tools like psysh (tinker) store their config/history.
ENV HOME=/tmp
ENV COMPOSER_HOME=/tmp/composer

COPY _docker/php/php.ini /usr/local/etc/php/conf.d/99-custom.ini

EXPOSE 9000

CMD ["php-fpm"]

# Build-only stage: production dependencies and an optimized autoloader
FROM base AS vendor

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
ENV COMPOSER_HOME=/tmp/composer

COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --no-interaction --no-progress --prefer-dist

COPY backend/artisan ./
COPY backend/app app
COPY backend/bootstrap bootstrap
COPY backend/config config
COPY backend/database database
COPY backend/public public
COPY backend/resources resources
COPY backend/routes routes

RUN mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs \
    && composer dump-autoload --no-dev --optimize --no-interaction

# php-fpm (backend pod, next to the nginx sidecar) and one-off commands such as migrations
FROM base AS prod

RUN cp /usr/local/etc/php/php.ini-production /usr/local/etc/php/php.ini
COPY _docker/php/php.prod.ini /usr/local/etc/php/conf.d/99-prod.ini
COPY _docker/php/fpm-pool.prod.conf /usr/local/etc/php-fpm.d/zzz-prod.conf
COPY --chmod=755 _docker/php/entrypoint.sh /usr/local/bin/entrypoint

# Code stays owned by root, so PHP can't modify it; only these two paths are writable
COPY --from=vendor /var/www/backend /var/www/backend
RUN chown -R 33:33 storage bootstrap/cache

# Numeric www-data, so Kubernetes' runAsNonRoot can verify it
USER 33:33

ENTRYPOINT ["entrypoint"]
CMD ["php-fpm"]

# Horizon, scheduler and Reverb: they only stop gracefully on SIGTERM
FROM prod AS prod-cli

STOPSIGNAL SIGTERM

CMD ["php", "artisan", "horizon"]

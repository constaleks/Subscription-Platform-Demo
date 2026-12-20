FROM php:8.4-fpm

RUN apt-get update && apt-get install -y --no-install-recommends \
    git \
    unzip \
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

COPY --from=composer:2.8 /usr/bin/composer /usr/bin/composer

# Containers run as the host UID, which has no home directory in this image.
# A writable HOME lets tools like psysh (tinker) store their config/history.
ENV HOME=/tmp
ENV COMPOSER_HOME=/tmp/composer

COPY _docker/php/php.ini /usr/local/etc/php/conf.d/99-custom.ini

WORKDIR /var/www/backend

EXPOSE 9000

CMD ["php-fpm"]

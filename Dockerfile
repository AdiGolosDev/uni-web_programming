# PokéPlanner app image: Apache + PHP, serving frontend/ and backend/.
# Secrets are never copied into the image. Config::get_env() reads them from environment variables.
FROM docker.io/library/php:8.4-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends unzip \
    && rm -rf /var/lib/apt/lists/* \
    && docker-php-ext-install pdo_mysql opcache \
    && a2enmod rewrite headers \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
    && echo "date.timezone=Europe/Sarajevo" > "$PHP_INI_DIR/conf.d/timezone.ini"

COPY --from=docker.io/library/composer:2 /usr/bin/composer /usr/bin/composer
COPY deploy/apache.conf /etc/apache2/sites-available/000-default.conf

WORKDIR /var/www/html

# Dependencies first: this slow step is only repeated when composer.json or composer.lock changes
COPY backend/composer.json backend/composer.lock backend/
RUN composer install --working-dir=backend --no-dev --no-interaction --optimize-autoloader

COPY backend/ backend/
COPY frontend/ frontend/
COPY database/pokemon_details.json /var/www/cache/

# The template reads environment variables, so it is the production configuration as well.
# Only the logs and the PokéAPI cache are writable for Apache.
RUN cp backend/config/config.example.php backend/config/config.php \
    && rm backend/rest/dao/test_dao.php \
    && mkdir -p backend/logs \
    && chown -R www-data:www-data backend/logs /var/www/cache

ENV POKEAPI_CACHE_FILE=/var/www/cache/pokemon_details.json
EXPOSE 80

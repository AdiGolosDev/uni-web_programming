<?php
// Example placeholder:
// JWT_SECRET=<SET_A_RANDOM_JWT_SECRET_AT_LEAST_32_CHARACTERS>

class Config
{
    public static function DB_HOST()     { return self::get_env('DB_HOST', '127.0.0.1'); }
    public static function DB_PORT()     { return self::get_env('DB_PORT', 3306); }
    public static function DB_NAME()     { return self::get_env('DB_NAME', 'pokeplanner'); }
    public static function DB_USER()     { return self::get_env('DB_USER', 'root'); }
    public static function DB_PASSWORD() { return self::get_env('DB_PASSWORD', ''); }

    public static function JWT_SECRET()
    {
        $secret = getenv('JWT_SECRET');
        if ($secret === false || trim($secret) === '' || str_starts_with($secret, '<SET_A_RANDOM')) {
            throw new RuntimeException('JWT_SECRET is missing or still using the placeholder. Set a random secret of at least 32 characters.');
        }
        if (strlen($secret) < 32) {
            throw new RuntimeException('JWT_SECRET must be at least 32 characters long.');
        }
        return $secret;
    }

    public static function JWT_EXPIRY() { return (int) self::get_env('JWT_EXPIRY', 86400); }

        /* ---------- External API: PokéAPI (https://pokeapi.co/docs/v2 – free, no API key) ---------- */
    public static function POKEAPI_BASE_URL()   { return self::get_env('POKEAPI_BASE_URL', 'https://pokeapi.co/api/v2'); }
    public static function POKEAPI_TIMEOUT()    { return self::get_env('POKEAPI_TIMEOUT', 5); }
    /** Local copy of every Pokémon's details, so each one is fetched from PokéAPI only once. */
    public static function POKEAPI_CACHE_FILE() { return self::get_env('POKEAPI_CACHE_FILE', __DIR__ . '/../../database/pokemon_details.json'); }

    public static function get_env($name, $default) {
        $value = getenv($name);
        return ($value !== false && trim($value) !== '') ? $value : $default;
    }
}
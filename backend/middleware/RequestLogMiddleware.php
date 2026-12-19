<?php
require_once __DIR__ . '/../utils/Logger.php';

class RequestLogMiddleware
{
    private static $started_at;
    private static $logged = false;

    public static function before()
    {
        self::$started_at = microtime(true);
        self::$logged = false;
    }

    public static function after()
    {
        self::log();
    }

    public static function log($status = null)
    {
        if (self::$logged) {
            return;
        }

        $request = Flight::request();
        $user = Flight::get('current_user');
        $path = parse_url($request->url, PHP_URL_PATH) ?: '/';
        $duration = (int) round((microtime(true) - self::$started_at) * 1000);

        Logger::info(sprintf(
            'Request %s %s status=%d user_id=%s role=%s duration_ms=%d',
            Logger::sanitize($request->method),
            Logger::sanitize($path),
            $status ?? Flight::response()->status(),
            $user['id'] ?? '-',
            $user['role'] ?? 'guest',
            $duration
        ));
        self::$logged = true;
    }
}

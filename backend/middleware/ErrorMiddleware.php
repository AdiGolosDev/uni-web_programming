<?php
require_once __DIR__ . '/../utils/Logger.php';
require_once __DIR__ . '/../utils/exceptions.php';
require_once __DIR__ . '/RequestLogMiddleware.php';
require_once __DIR__ . '/../config/config.php';

class ErrorMiddleware
{
    public static function handle(Throwable $exception)
    {
        if ($exception instanceof HttpException) {
            $status = $exception->get_status();
            $message = $exception->getMessage();
        } else {
            $status = 500;
            $message = 'Something went wrong on the server. Please try again later.';
        }

        if ($status === 401 || $status === 403 || $status >= 500) {
            $user = Flight::get('current_user');
            $entry = sprintf(
                'HTTP %d %s user=%s %s',
                $status,
                self::request_label(),
                $user['id'] ?? '-',
                get_class($exception)
            );
            if ($status >= 500) {
                $entry .= ': ' . self::safe_exception_message($exception->getMessage())
                    . ' (' . basename($exception->getFile()) . ':' . $exception->getLine() . ')';
            }
            Logger::error($entry);
        }

        Flight::response()
            ->clearBody()
            ->status($status)
            ->header('Content-Type', 'application/json');
        RequestLogMiddleware::log($status);
        Flight::response()
            ->write(json_encode(['error' => $message]))
            ->send();
    }

    public static function not_found()
    {
        Flight::response()
            ->clearBody()
            ->status(404)
            ->header('Content-Type', 'application/json');
        RequestLogMiddleware::log(404);
        Flight::response()
            ->write(json_encode(['error' => 'Endpoint not found.']))
            ->send();
    }

    private static function request_label()
    {
        $request = Flight::request();
        $path = parse_url($request->url, PHP_URL_PATH) ?: '/';
        return Logger::sanitize($request->method) . ' ' . Logger::sanitize($path);
    }

    private static function safe_exception_message($message)
    {
        foreach (self::request_secrets() as $secret) {
            if ($secret !== '') {
                $message = str_replace($secret, '[REDACTED]', $message);
            }
        }

        $message = preg_replace('/\bBearer\s+[^\s,;]+/i', 'Bearer [REDACTED]', $message);
        $message = preg_replace('/\b[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/', '[REDACTED_TOKEN]', $message);
        $message = preg_replace('/\b(password(?:_hash)?|token|authorization)\s*([=:])\s*("[^"]*"|\'[^\']*\'|[^\s,;]+)/i', '$1$2[REDACTED]', $message);
        $message = preg_replace('/\$2[ayb]\$[0-9]{2}\$[.\/A-Za-z0-9]{53}/', '[REDACTED_HASH]', $message);
        $message = preg_replace('/\$argon2(?:id|i|d)\$[^\s,;]+/', '[REDACTED_HASH]', $message);
        return Logger::sanitize($message);
    }

    private static function request_secrets()
    {
        $secrets = [];
        $request = Flight::request();
        $data = $request->data->getData();
        self::collect_request_secrets($data, $secrets);

        $secrets[] = Config::DB_PASSWORD();
        $jwtSecret = getenv('JWT_SECRET');
        if (is_string($jwtSecret)) {
            $secrets[] = $jwtSecret;
        }

        foreach (\flight\net\Request::getHeaders() as $name => $value) {
            if (strcasecmp($name, 'Authorization') === 0 && is_string($value)) {
                $secrets[] = trim(preg_replace('/^Bearer\s+/i', '', $value));
            }
        }

        usort($secrets, fn($left, $right) => strlen($right) <=> strlen($left));
        return array_unique($secrets);
    }

    private static function collect_request_secrets($data, &$secrets)
    {
        if (!is_array($data)) {
            return;
        }

        foreach ($data as $key => $value) {
            if (preg_match('/password|token|authorization|secret|hash/i', (string) $key)) {
                if (is_scalar($value)) {
                    $secrets[] = (string) $value;
                }
                continue;
            }
            if (is_array($value)) {
                self::collect_request_secrets($value, $secrets);
            }
        }
    }
}

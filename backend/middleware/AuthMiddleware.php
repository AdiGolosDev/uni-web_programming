<?php
require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../rest/dao/UserDao.php';
require_once __DIR__ . '/../utils/exceptions.php';

use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\ExpiredException;

class AuthMiddleware
{
    public function before($params)
    {
        $header = $this->authorization_header();
        if ($header === null) {
            throw new UnauthorizedException('Missing authentication token.');
        }

        $token = $this->bearer_token();
        if ($token === null) {
            throw new UnauthorizedException('Invalid authentication token.');
        }

        try {
            $decoded = JWT::decode($token, new Key(Config::JWT_SECRET(), 'HS256'));
        } catch (ExpiredException $e) {
            throw new UnauthorizedException('Your session has expired. Please log in again.');
        } catch (Throwable $e) {
            throw new UnauthorizedException('Invalid authentication token.');
        }

        $user_id = (int) ($decoded->sub ?? 0);
        if ($user_id < 1) {
            throw new UnauthorizedException('Invalid authentication token.');
        }

        $user = (new UserDao())->get_by_id($user_id);
        if (!$user) {
            throw new UnauthorizedException('Invalid authentication token.');
        }

        unset($user['password_hash']);
        Flight::set('current_user', $user);
        return true;
    }

    protected function authorization_header()
    {
        $header = null;
        if (function_exists('getallheaders')) {
            foreach (getallheaders() as $name => $value) {
                if (strcasecmp($name, 'Authorization') === 0) {
                    $header = $value;
                    break;
                }
            }
        }
        $header = $header
            ?? ($_SERVER['HTTP_AUTHORIZATION'] ?? null)
            ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? null);

        if (!is_string($header)) {
            return null;
        }
        return trim($header);
    }

    protected function bearer_token()
    {
        $header = $this->authorization_header();
        if ($header === null || !preg_match('/^Bearer\s+(.+)$/i', $header, $match)) {
            return null;
        }
        return trim($match[1]);
    }
}

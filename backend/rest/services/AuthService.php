<?php
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/UserService.php';
require_once __DIR__ . '/../../config/config.php';
require_once __DIR__ . '/../../utils/Validator.php';
require_once __DIR__ . '/../../utils/exceptions.php';
require_once __DIR__ . '/../../utils/Logger.php';

use Firebase\JWT\JWT;

class AuthService
{
    private $dao;
    private $user_service;

    public function __construct()
    {
        $this->dao = new UserDao();
        $this->user_service = new UserService();
    }

    public function register($entity)
    {
        if (!is_array($entity)) {
            throw new ValidationException('Invalid registration data.');
        }
        $user = $this->user_service->register($entity);
        Logger::info('Successful registration user_id=' . (int) $user['id'] . ' role=' . $user['role']);
        return $this->authenticated_response($user);
    }

    public function login($entity)
    {
        if (!is_array($entity)) {
            throw new ValidationException('Invalid login data.');
        }

        Validator::required($entity, ['email', 'password']);
        Validator::email($entity['email']);

        $user = $this->dao->get_by_email(trim((string) $entity['email']));
        if (!$user || !password_verify((string) $entity['password'], (string) $user['password_hash'])) {
            Logger::error('Failed login email=' . Logger::sanitize($entity['email']));
            throw new UnauthorizedException('Invalid email or password.');
        }

        unset($user['password_hash']);
        Logger::info('Successful login user_id=' . (int) $user['id'] . ' role=' . $user['role']);
        return $this->authenticated_response($user);
    }

    private function authenticated_response($user)
    {
        unset($user['password_hash']);

        $now = time();
        $payload = [
            'sub' => (int) $user['id'],
            'role' => $user['role'],
            'iat' => $now,
            'nbf' => $now,
            'exp' => $now + Config::JWT_EXPIRY()
        ];

        return [
            'user' => $user,
            'token' => JWT::encode($payload, Config::JWT_SECRET(), 'HS256')
        ];
    }
}

<?php
require_once __DIR__ . '/../utils/exceptions.php';

class RoleMiddleware
{
    private $allowed_roles;

    public function __construct($allowed_roles)
    {
        $this->allowed_roles = $allowed_roles;
    }

    public function before($params)
    {
        $user = Flight::get('current_user');
        if (!$user) {
            throw new UnauthorizedException('Missing authentication token.');
        }
        if (!in_array($user['role'], $this->allowed_roles, true)) {
            throw new ForbiddenException('You do not have permission to perform this action.');
        }
        return true;
    }
}

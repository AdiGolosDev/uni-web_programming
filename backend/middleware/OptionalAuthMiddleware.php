<?php
require_once __DIR__ . '/AuthMiddleware.php';

class OptionalAuthMiddleware extends AuthMiddleware
{
    public function before($params)
    {
        if ($this->authorization_header() === null) {
            Flight::set('current_user', null);
            return true;
        }
        return parent::before($params);
    }
}

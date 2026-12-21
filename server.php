<?php

$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

if ($path === '/') {
    header('Location: /frontend/', true, 302);
    return true;
}

if ($path === '/frontend') {
    header('Location: /frontend/', true, 301);
    return true;
}

if (str_starts_with($path, '/frontend/')) {
    $frontend_root = realpath(__DIR__ . '/frontend');
    $requested_file = realpath(__DIR__ . $path);
    if ($requested_file !== false
        && $requested_file !== $frontend_root
        && !str_starts_with($requested_file, $frontend_root . DIRECTORY_SEPARATOR)) {
        http_response_code(404);
        return true;
    }
    return false;
}

if ($path === '/backend' || $path === '/backend/') {
    $_SERVER['SCRIPT_NAME'] = '/backend/index.php';
    require __DIR__ . '/backend/index.php';
    return true;
}

if (str_starts_with($path, '/backend/')) {
    $docs_root = '/backend/public/v1/docs';
    if ($path === $docs_root || $path === $docs_root . '/') {
        return false;
    }

    if ($path === $docs_root . '/index.html' || $path === $docs_root . '/swagger.php') {
        return false;
    }

    $backend_root = realpath(__DIR__ . '/backend');
    $requested_file = realpath(__DIR__ . $path);
    if ($requested_file !== false
        && str_starts_with($requested_file, $backend_root . DIRECTORY_SEPARATOR)) {
        http_response_code(404);
        return true;
    }

    $_SERVER['SCRIPT_NAME'] = '/backend/index.php';
    require __DIR__ . '/backend/index.php';
    return true;
}

return false;

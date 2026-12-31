<?php
/**
 * Creates an admin account from the command line:  php backend/bin/create_admin.php
 *
 * database/pokeplanner.sql is public on GitHub, so it contains no admin. The details are typed in here
 * instead and are saved only in the database, with the password as a hash.
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require_once __DIR__ . '/../config/config.php';
require_once __DIR__ . '/../rest/services/UserService.php';

function ask($question, $hidden = false)
{
    $hide_input = $hidden && stream_isatty(STDIN);
    fwrite(STDERR, $question);
    if ($hide_input) {
        shell_exec('stty -echo < /dev/tty');
    }
    $answer = rtrim((string) fgets(STDIN), "\r\n");
    if ($hide_input) {
        shell_exec('stty echo < /dev/tty');
        fwrite(STDERR, "\n");
    }
    return $answer;
}

try {
    // the service checks the same rules as the API and hashes the password
    $user = (new UserService())->add([
        'username' => ask('Username: '),
        'email' => ask('Email: '),
        'password' => ask('Password (not shown): ', true),
        'role' => Roles::ADMIN,
    ]);
} catch (ValidationException $e) {
    fwrite(STDERR, $e->getMessage() . "\n");
    exit(1);
}
echo "Admin account created (id {$user['id']}).\n";

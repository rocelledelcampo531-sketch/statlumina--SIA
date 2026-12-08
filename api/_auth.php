
<?php

require_once __DIR__ . '/db.php';

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function require_login(): array
{
    $user = $_SESSION['user'] ?? null;

    if (
        !is_array($user) ||
        !isset($user['id'], $user['username'], $user['role']) ||
        !is_numeric($user['id']) ||
        (int) $user['id'] <= 0 ||
        !in_array(
            $user['role'],
            ['admin', 'scorer', 'viewer'],
            true
        )
    ) {
        json_out(['error' => 'Please log in first'], 401);
    }

    return $user;
}

function require_role(array $roles): array
{
    $user = require_login();

    if (!in_array($user['role'], $roles, true)) {
        json_out(['error' => 'Access denied'], 403);
    }

    return $user;
}

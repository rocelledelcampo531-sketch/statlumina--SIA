
<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    json_out(['error' => 'Method not allowed'], 405);
}

$data = json_in();

$username = trim($data['username'] ?? '');
$password = $data['password'] ?? '';

if (
    $username === '' ||
    $password === '' ||
    strlen($username) > 50
) {
    json_out([
        'error' => 'Invalid username or password'
    ], 422);
}

$stmt = db()->prepare(
    "SELECT id, username, password, role
     FROM users
     WHERE username = ?
     LIMIT 1"
);

$stmt->execute([$username]);

$user = $stmt->fetch();

if (
    !$user ||
    !password_verify($password, $user['password']) ||
    !in_array($user['role'], ['admin', 'scorer', 'viewer'], true)
) {
    json_out([
        'error' => 'Invalid username or password'
    ], 401);
}

session_regenerate_id(true);

$_SESSION['user'] = [
    'id' => (int) $user['id'],
    'username' => $user['username'],
    'role' => $user['role']
];

json_out([
    'message' => 'Login successful',
    'user' => $_SESSION['user']
]);

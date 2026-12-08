
<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_auth.php';

// Only the League Admin can view the scorer list.
require_role(['admin']);

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_out(['error' => 'Method not allowed'], 405);
}

// Return only scorer IDs and usernames.
// Never return password information.
$stmt = db()->prepare(
    "SELECT id, username
     FROM users
     WHERE role = 'scorer'
     ORDER BY username ASC"
);

$stmt->execute();

json_out([
    'scorers' => $stmt->fetchAll()
]);

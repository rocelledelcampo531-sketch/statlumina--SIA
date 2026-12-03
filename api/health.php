
<?php

require __DIR__ . '/_db.php';

try {

    db()->query('SELECT 1');

    json_out([
        'api' => 'ok',
        'db' => 'ok',
        'message' => 'StatLumina database connected!'
    ]);

} catch (Throwable $e) {

    json_out([
        'api' => 'ok',
        'db' => 'error',
        'message' => 'Database connection failed'
    ], 500);
}

// Activity 4: REST API endpoints verified

// Activity 4: ACTIVITY #4 – THE API (api/ folder)

// ACTIVITY #4 - THE API

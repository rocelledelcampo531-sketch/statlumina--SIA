<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET: View, search, and filter games
    case 'GET':

        $search = trim($_GET['search'] ?? '');
        $status = trim($_GET['status'] ?? '');

        $page = max(1, (int) ($_GET['page'] ?? 1));
        $perPage = 20;
        $offset = ($page - 1) * $perPage;

        if (
            $status !== '' &&
            !in_array($status, ['scheduled', 'ongoing', 'completed'], true)
        ) {
            json_out(['error' => 'Invalid game status'], 422);
        }

        $where = [];
        $params = [];

        if ($search !== '') {
            $where[] = "(
        home.team_name LIKE ?
        OR away.team_name LIKE ?
        OR users.username LIKE ?
    )";

            $term = '%' . $search . '%';

            array_push($params, $term, $term, $term);
        }

        if ($status !== '') {
            $where[] = "games.status = ?";
            $params[] = $status;
        }

        $whereSQL = $where
            ? 'WHERE ' . implode(' AND ', $where)
            : '';

        // Count matching games
        $countStmt = db()->prepare(
            "SELECT COUNT(*)
             FROM games
             JOIN teams home ON games.home_team_id = home.id
             JOIN teams away ON games.away_team_id = away.id
             JOIN users ON games.assigned_scorer_id = users.id
             $whereSQL"
        );

        $countStmt->execute($params);

        $totalRecords = (int) $countStmt->fetchColumn();

        $totalPages = (int) ceil($totalRecords / $perPage);

        // Get games
        $stmt = db()->prepare(
            "SELECT games.*,
                    home.team_name AS home_team,
                    away.team_name AS away_team,
                    users.username AS scorer_username
             FROM games
             JOIN teams home ON games.home_team_id = home.id
             JOIN teams away ON games.away_team_id = away.id
             JOIN users ON games.assigned_scorer_id = users.id
             $whereSQL
             ORDER BY games.game_date DESC, games.id DESC
             LIMIT ? OFFSET ?"
        );

        // Bind search/filter parameters.
foreach ($params as $index => $value) {
    $stmt->bindValue($index + 1, $value);
}

// Bind LIMIT and OFFSET as integers.
$limitPosition = count($params) + 1;
$offsetPosition = count($params) + 2;

$stmt->bindValue($limitPosition, $perPage, PDO::PARAM_INT);
$stmt->bindValue($offsetPosition, $offset, PDO::PARAM_INT);

$stmt->execute();

        json_out([
            'games' => $stmt->fetchAll(),
            'pagination' => [
                'current_page' => $page,
                'per_page' => $perPage,
                'total_records' => $totalRecords,
                'total_pages' => $totalPages
            ]
        ]);

    // POST: Schedule a game
    case 'POST':

        require_role(['admin']);

        $data = json_in();

        $home = (int) ($data['home_team_id'] ?? 0);
        $away = (int) ($data['away_team_id'] ?? 0);
        $date = trim($data['game_date'] ?? '');
        $scorer = (int) ($data['assigned_scorer_id'] ?? 0);

        if (
            $home <= 0 ||
            $away <= 0 ||
            $home === $away ||
            $scorer <= 0 ||
            $date === ''
        ) {
            json_out(['error' => 'Invalid game information'], 422);
        }

        require_existing_team($home);
        require_existing_team($away);

        $stmt = db()->prepare(
            "SELECT id FROM users
             WHERE id = ? AND role = 'scorer'"
        );

        $stmt->execute([$scorer]);

        if (!$stmt->fetch()) {
            json_out(['error' => 'Invalid assigned scorer'], 422);
        }

        $dateObject = DateTime::createFromFormat('!Y-m-d H:i:s', $date);

        if (
            !$dateObject ||
            $dateObject->format('Y-m-d H:i:s') !== $date
        ) {
            json_out([
                'error' => 'Date must use YYYY-MM-DD HH:MM:SS'
            ], 422);
        }

        $stmt = db()->prepare(
            "INSERT INTO games
             (home_team_id, away_team_id, game_date,
              assigned_scorer_id, status)
             VALUES (?, ?, ?, ?, 'scheduled')"
        );

        $stmt->execute([$home, $away, $date, $scorer]);

        json_out([
            'message' => 'Game scheduled',
            'id' => (int) db()->lastInsertId()
        ], 201);

    // PUT: Update a game
    case 'PUT':

        require_role(['admin']);

        $id = (int) ($_GET['id'] ?? 0);
        $data = json_in();

        $home = (int) ($data['home_team_id'] ?? 0);
        $away = (int) ($data['away_team_id'] ?? 0);
        $date = trim($data['game_date'] ?? '');
        $scorer = (int) ($data['assigned_scorer_id'] ?? 0);
        $status = $data['status'] ?? '';

        if (
            $id <= 0 ||
            $home <= 0 ||
            $away <= 0 ||
            $home === $away ||
            $scorer <= 0 ||
            $date === '' ||
            !in_array($status, ['scheduled', 'ongoing', 'completed'], true)
        ) {
            json_out(['error' => 'Invalid game information'], 422);
        }

        require_existing_game($id);
        require_existing_team($home);
        require_existing_team($away);

        $stmt = db()->prepare(
            "SELECT id FROM users
             WHERE id = ? AND role = 'scorer'"
        );

        $stmt->execute([$scorer]);

        if (!$stmt->fetch()) {
            json_out(['error' => 'Invalid assigned scorer'], 422);
        }

        $dateObject = DateTime::createFromFormat('!Y-m-d H:i:s', $date);

        if (
            !$dateObject ||
            $dateObject->format('Y-m-d H:i:s') !== $date
        ) {
            json_out(['error' => 'Invalid game date'], 422);
        }

        $stmt = db()->prepare(
            "UPDATE games
             SET home_team_id = ?,
                 away_team_id = ?,
                 game_date = ?,
                 assigned_scorer_id = ?,
                 status = ?
             WHERE id = ?"
        );

        $stmt->execute([
            $home,
            $away,
            $date,
            $scorer,
            $status,
            $id
        ]);

        json_out(['message' => 'Game updated']);

    // DELETE: Delete a game
    case 'DELETE':

        require_role(['admin']);

        $id = (int) ($_GET['id'] ?? 0);

        if ($id <= 0) {
            json_out(['error' => 'Valid game ID is required'], 422);
        }

        require_existing_game($id);

        try {
            $stmt = db()->prepare(
                "DELETE FROM games WHERE id = ?"
            );

            $stmt->execute([$id]);

            json_out(['message' => 'Game deleted']);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Cannot delete game because box scores exist'
                ], 409);
            }

            json_out(['error' => 'Database error'], 500);
        }

    default:

        json_out(['error' => 'Method not allowed'], 405);
}

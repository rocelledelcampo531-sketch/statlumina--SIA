<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    /*
    |--------------------------------------------------------------------------
    | GET - View players
    |--------------------------------------------------------------------------
    */

    case 'GET':

        $page = filter_var(
            $_GET['page'] ?? 1,
            FILTER_VALIDATE_INT
        );

        if ($page === false || $page === null || $page < 1) {
            $page = 1;
        }

        $limit = 20;
        $offset = ($page - 1) * $limit;

        $search = trim($_GET['search'] ?? '');
        $term = "%{$search}%";

        $countStmt = db()->prepare(
            "SELECT COUNT(*)
             FROM players
             JOIN teams ON players.team_id = teams.id
             WHERE players.player_name LIKE ?
                OR teams.team_name LIKE ?"
        );

        $countStmt->execute([$term, $term]);

        $totalRecords = (int) $countStmt->fetchColumn();

        $stmt = db()->prepare(
            "SELECT players.*, teams.team_name
             FROM players
             JOIN teams ON players.team_id = teams.id
             WHERE players.player_name LIKE ?
                OR teams.team_name LIKE ?
             ORDER BY players.id DESC
             LIMIT ? OFFSET ?"
        );

        $stmt->bindValue(1, $term, PDO::PARAM_STR);
        $stmt->bindValue(2, $term, PDO::PARAM_STR);
        $stmt->bindValue(3, $limit, PDO::PARAM_INT);
        $stmt->bindValue(4, $offset, PDO::PARAM_INT);

        $stmt->execute();

        json_out([
            'players' => $stmt->fetchAll(),
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total_records' => $totalRecords,
                'total_pages' => (int) ceil($totalRecords / $limit)
            ]
        ]);

    /*
    |--------------------------------------------------------------------------
    | POST - Create player
    |--------------------------------------------------------------------------
    */

    case 'POST':

        require_role(['admin']);

        $data = json_in();

        $teamId = filter_var(
            $data['team_id'] ?? null,
            FILTER_VALIDATE_INT
        );

        $name = trim($data['player_name'] ?? '');

        $jersey = filter_var(
            $data['jersey_number'] ?? null,
            FILTER_VALIDATE_INT
        );

        $position = $data['position'] ?? '';

        if (
            $teamId === false || $teamId === null || $teamId <= 0 ||
            $name === '' ||
            mb_strlen($name) > 100 ||
            $jersey === false || $jersey === null ||
            $jersey <= 0 ||
            !in_array($position, ['PG', 'SG', 'SF', 'PF', 'C'], true)
        ) {
            json_out(['error' => 'Invalid player information'], 422);
        }

        require_existing_team($teamId);

        try {

            $stmt = db()->prepare(
                "INSERT INTO players
                 (team_id, player_name, jersey_number, position)
                 VALUES (?, ?, ?, ?)"
            );

            $stmt->execute([
                $teamId,
                $name,
                $jersey,
                $position
            ]);

            json_out([
                'message' => 'Player created',
                'id' => (int) db()->lastInsertId()
            ], 201);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Jersey number already exists in this team'
                ], 409);
            }

            json_out(['error' => 'Database error'], 500);
        }

    /*
    |--------------------------------------------------------------------------
    | PUT - Update player
    |--------------------------------------------------------------------------
    */

    case 'PUT':

        require_role(['admin']);

        $id = filter_var(
            $_GET['id'] ?? null,
            FILTER_VALIDATE_INT
        );

        if ($id === false || $id === null || $id <= 0) {
            json_out(['error' => 'Valid player ID is required'], 422);
        }

        $data = json_in();

        $teamId = filter_var(
            $data['team_id'] ?? null,
            FILTER_VALIDATE_INT
        );

        $name = trim($data['player_name'] ?? '');

        $jersey = filter_var(
            $data['jersey_number'] ?? null,
            FILTER_VALIDATE_INT
        );

        $position = $data['position'] ?? '';

        if (
            $teamId === false || $teamId === null || $teamId <= 0 ||
            $name === '' ||
            mb_strlen($name) > 100 ||
            $jersey === false || $jersey === null ||
            $jersey <= 0 ||
            !in_array($position, ['PG', 'SG', 'SF', 'PF', 'C'], true)
        ) {
            json_out(['error' => 'Invalid player information'], 422);
        }

        require_existing_player($id);
        require_existing_team($teamId);

        try {

            $stmt = db()->prepare(
                "UPDATE players
                 SET team_id = ?,
                     player_name = ?,
                     jersey_number = ?,
                     position = ?
                 WHERE id = ?"
            );

            $stmt->execute([
                $teamId,
                $name,
                $jersey,
                $position,
                $id
            ]);

            json_out([
                'message' => 'Player updated'
            ]);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Jersey number already exists in this team'
                ], 409);
            }

            json_out(['error' => 'Database error'], 500);
        }

    /*
    |--------------------------------------------------------------------------
    | DELETE - Delete player
    |--------------------------------------------------------------------------
    */

    case 'DELETE':

        require_role(['admin']);

        $id = filter_var(
            $_GET['id'] ?? null,
            FILTER_VALIDATE_INT
        );

        if ($id === false || $id === null || $id <= 0) {
            json_out(['error' => 'Valid player ID is required'], 422);
        }

        require_existing_player($id);

        try {

            $stmt = db()->prepare(
                "DELETE FROM players WHERE id = ?"
            );

            $stmt->execute([$id]);

            json_out([
                'message' => 'Player deleted'
            ]);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Cannot delete player because box scores exist'
                ], 409);
            }

            json_out(['error' => 'Database error'], 500);
        }

    /*
    |--------------------------------------------------------------------------
    | Unsupported method
    |--------------------------------------------------------------------------
    */

    default:

        json_out([
            'error' => 'Method not allowed'
        ], 405);
}

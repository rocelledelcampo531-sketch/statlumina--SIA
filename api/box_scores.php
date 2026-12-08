<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

/*
|--------------------------------------------------------------------------
| Validate box score numbers
|--------------------------------------------------------------------------
*/

function validate_box_score_numbers(array $data): array
{
    $points = filter_var($data['points'] ?? null, FILTER_VALIDATE_INT);
    $rebounds = filter_var($data['rebounds'] ?? null, FILTER_VALIDATE_INT);
    $assists = filter_var($data['assists'] ?? null, FILTER_VALIDATE_INT);

    if (
        $points === false || $points === null || $points < 0 ||
        $rebounds === false || $rebounds === null || $rebounds < 0 ||
        $assists === false || $assists === null || $assists < 0
    ) {
        json_out(['error' => 'Points, rebounds, and assists must be valid non-negative integers'], 422);
    }

    return [$points, $rebounds, $assists];
}

/*
|--------------------------------------------------------------------------
| Validate POST data
|--------------------------------------------------------------------------
*/

function validate_box_score(array $data): array
{
    $gameId = filter_var($data['game_id'] ?? null, FILTER_VALIDATE_INT);
    $playerId = filter_var($data['player_id'] ?? null, FILTER_VALIDATE_INT);

    if (
        $gameId === false || $gameId === null || $gameId <= 0 ||
        $playerId === false || $playerId === null || $playerId <= 0
    ) {
        json_out(['error' => 'Valid game ID and player ID are required'], 422);
    }

    [$points, $rebounds, $assists] =
        validate_box_score_numbers($data);

    return [$gameId, $playerId, $points, $rebounds, $assists];
}

/*
|--------------------------------------------------------------------------
| Validate game and player
|--------------------------------------------------------------------------
*/

function validate_game_player(int $gameId, int $playerId): void
{
    $stmt = db()->prepare(
        "SELECT id
         FROM games
         WHERE id = ?"
    );

    $stmt->execute([$gameId]);

    $game = $stmt->fetch();

    if (!$game) {
        json_out(['error' => 'Game not found'], 404);
    }

    $stmt = db()->prepare(
        "SELECT id
         FROM games
         WHERE id = ?
         AND status != 'completed'"
    );

    $stmt->execute([$gameId]);

    if (!$stmt->fetch()) {
        json_out(['error' => 'Cannot modify a completed game'], 409);
    }

    $stmt = db()->prepare(
        "SELECT id
         FROM players
         WHERE id = ?
         AND team_id IN (
             SELECT home_team_id FROM games WHERE id = ?
             UNION
             SELECT away_team_id FROM games WHERE id = ?
         )"
    );

    $stmt->execute([$playerId, $gameId, $gameId]);

    if (!$stmt->fetch()) {
        json_out([
            'error' => 'Player does not belong to either team in this game'
        ], 422);
    }
}

/*
|--------------------------------------------------------------------------
| GET - View box scores
|--------------------------------------------------------------------------
*/

switch ($method) {
    case 'GET':

        // Only Admin and Scorer can view box scores.
        $user = require_role(['admin', 'scorer']);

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
        $keyword = '%' . $search . '%';

        // Base search condition.
        $where = "(players.player_name LIKE ? OR teams.team_name LIKE ?)";
        $params = [$keyword, $keyword];

        // Scorers can only view their assigned games.
        if ($user['role'] === 'scorer') {
            $where .= " AND games.assigned_scorer_id = ?";
            $params[] = (int) $user['id'];
        }

        // Count records.
        $countStmt = db()->prepare(
            "SELECT COUNT(*)
             FROM box_scores
             JOIN players ON box_scores.player_id = players.id
             JOIN teams ON players.team_id = teams.id
             JOIN games ON box_scores.game_id = games.id
             WHERE $where"
        );

        $countStmt->execute($params);

        $totalRecords = (int) $countStmt->fetchColumn();

        // Get box score records.
        $stmt = db()->prepare(
            "SELECT box_scores.*,
            players.player_name,
            players.jersey_number,
            teams.team_name,
            games.game_date
     FROM box_scores
     JOIN players ON box_scores.player_id = players.id
     JOIN teams ON players.team_id = teams.id
     JOIN games ON box_scores.game_id = games.id
     WHERE $where
     ORDER BY box_scores.id DESC
     LIMIT ? OFFSET ?"

        );

        foreach ($params as $index => $value) {
            $stmt->bindValue(
                $index + 1,
                $value,
                is_int($value) ? PDO::PARAM_INT : PDO::PARAM_STR
            );
        }

        $stmt->bindValue(count($params) + 1, $limit, PDO::PARAM_INT);
        $stmt->bindValue(count($params) + 2, $offset, PDO::PARAM_INT);

        $stmt->execute();

        json_out([
            'box_scores' => $stmt->fetchAll(),
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total_records' => $totalRecords,
                'total_pages' => (int) ceil($totalRecords / $limit)
            ]
        ]);

    /*
    |--------------------------------------------------------------------------
    | POST - Create box score
    |--------------------------------------------------------------------------
    */

    case 'POST':

        $user = require_role(['scorer']);

        [$gameId, $playerId, $points, $rebounds, $assists] =
            validate_box_score(json_in());

        require_assigned_game($gameId, (int) $user['id']);

        validate_game_player($gameId, $playerId);

        try {

            $stmt = db()->prepare(
                "INSERT INTO box_scores
                 (player_id, game_id, points, rebounds, assists)
                 VALUES (?, ?, ?, ?, ?)"
            );

            $stmt->execute([
                $playerId,
                $gameId,
                $points,
                $rebounds,
                $assists
            ]);

            json_out([
                'message' => 'Box score saved',
                'id' => (int) db()->lastInsertId()
            ], 201);

        } catch (PDOException $e) {

            if (
                isset($e->errorInfo[1]) &&
                (int) $e->errorInfo[1] === 1062
            ) {
                json_out([
                    'error' => 'Player already has a box score for this game'
                ], 409);
            }

            json_out(['error' => 'Database error'], 500);
        }

    /*
    |--------------------------------------------------------------------------
    | PUT - Update box score
    |--------------------------------------------------------------------------
    */

    case 'PUT':

        $user = require_role(['scorer']);

        $id = filter_var(
            $_GET['id'] ?? null,
            FILTER_VALIDATE_INT
        );

        if ($id === false || $id === null || $id <= 0) {
            json_out(['error' => 'Valid box score ID is required'], 422);
        }

        $data = json_in();

        [$points, $rebounds, $assists] =
            validate_box_score_numbers($data);

        // Find the existing box score and its original game.

        $stmt = db()->prepare(
            "SELECT box_scores.game_id,
                    box_scores.player_id,
                    games.status
             FROM box_scores
             JOIN games ON box_scores.game_id = games.id
             WHERE box_scores.id = ?"
        );

        $stmt->execute([$id]);

        $score = $stmt->fetch();

        if (!$score) {
            json_out(['error' => 'Box score not found'], 404);
        }

        $gameId = (int) $score['game_id'];
        $playerId = (int) $score['player_id'];

        // The scorer must be assigned to the ORIGINAL game.

        require_assigned_game($gameId, (int) $user['id']);

        validate_game_player($gameId, $playerId);

        try {

            // Only statistics can be changed.
            // Player ID and game ID remain unchanged.

            $stmt = db()->prepare(
                "UPDATE box_scores
                 SET points = ?,
                     rebounds = ?,
                     assists = ?
                 WHERE id = ?"
            );

            $stmt->execute([
                $points,
                $rebounds,
                $assists,
                $id
            ]);

            json_out([
                'message' => 'Box score updated'
            ]);

        } catch (PDOException $e) {

            json_out(['error' => 'Database error'], 500);
        }

    /*
    |--------------------------------------------------------------------------
    | DELETE - Delete box score
    |--------------------------------------------------------------------------
    */

    case 'DELETE':

        $user = require_role(['scorer']);

        $id = filter_var(
            $_GET['id'] ?? null,
            FILTER_VALIDATE_INT
        );

        if ($id === false || $id === null || $id <= 0) {
            json_out(['error' => 'Valid box score ID is required'], 422);
        }

        $stmt = db()->prepare(
            "SELECT box_scores.game_id,
                    games.status
             FROM box_scores
             JOIN games ON box_scores.game_id = games.id
             WHERE box_scores.id = ?"
        );

        $stmt->execute([$id]);

        $score = $stmt->fetch();

        if (!$score) {
            json_out(['error' => 'Box score not found'], 404);
        }

        $gameId = (int) $score['game_id'];

        require_assigned_game($gameId, (int) $user['id']);

        if ($score['status'] === 'completed') {
            json_out([
                'error' => 'Cannot delete a box score from a completed game'
            ], 409);
        }

        $stmt = db()->prepare(
            "DELETE FROM box_scores
             WHERE id = ?"
        );

        $stmt->execute([$id]);

        json_out([
            'message' => 'Box score deleted'
        ]);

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

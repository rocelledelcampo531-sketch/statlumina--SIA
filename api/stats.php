<?php

require_once __DIR__ . '/_db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_out(['error' => 'Method not allowed'], 405);
}

// Pagination
$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = 20;
$offset = ($page - 1) * $limit;

// Search
$search = trim($_GET['search'] ?? '');
$term = '%' . $search . '%';

// Count matching players
$countStmt = db()->prepare(
    "SELECT COUNT(*)
     FROM players
     JOIN teams ON players.team_id = teams.id
     WHERE players.player_name LIKE ?
        OR teams.team_name LIKE ?"
);

$countStmt->execute([$term, $term]);

$totalRecords = (int) $countStmt->fetchColumn();
$totalPages = (int) ceil($totalRecords / $limit);

// Player averages
$stmt = db()->prepare(
    "SELECT
        players.id,
        players.player_name,
        players.jersey_number,
        players.position,
        teams.team_name,

        COUNT(games.id) AS games_played,

        ROUND(COALESCE(AVG(
            CASE
                WHEN games.id IS NOT NULL
                THEN box_scores.points
            END
        ), 0), 2) AS average_points,

        ROUND(COALESCE(AVG(
            CASE
                WHEN games.id IS NOT NULL
                THEN box_scores.rebounds
            END
        ), 0), 2) AS average_rebounds,

        ROUND(COALESCE(AVG(
            CASE
                WHEN games.id IS NOT NULL
                THEN box_scores.assists
            END
        ), 0), 2) AS average_assists

     FROM players

     JOIN teams ON players.team_id = teams.id

     LEFT JOIN box_scores
        ON players.id = box_scores.player_id

     LEFT JOIN games
        ON box_scores.game_id = games.id
        AND games.status = 'completed'

     WHERE players.player_name LIKE ?
        OR teams.team_name LIKE ?

     GROUP BY
        players.id,
        players.player_name,
        players.jersey_number,
        players.position,
        teams.team_name

     ORDER BY average_points DESC, players.player_name ASC

     LIMIT ? OFFSET ?"
);

$stmt->bindValue(1, $term);
$stmt->bindValue(2, $term);
$stmt->bindValue(3, $limit, PDO::PARAM_INT);
$stmt->bindValue(4, $offset, PDO::PARAM_INT);

$stmt->execute();

$players = $stmt->fetchAll();

// League leaders
function get_leaders(string $column): array
{
    $allowed = [
        'points',
        'rebounds',
        'assists'
    ];

    if (!in_array($column, $allowed, true)) {
        json_out(['error' => 'Invalid statistic'], 400);
    }

    $sql = "
        SELECT
            players.id,
            players.player_name,
            teams.team_name,

            COUNT(box_scores.id) AS games_played,

            ROUND(AVG(box_scores.{$column}), 2) AS average

        FROM players

        JOIN teams ON players.team_id = teams.id

        JOIN box_scores
            ON players.id = box_scores.player_id

        JOIN games
            ON box_scores.game_id = games.id

        WHERE games.status = 'completed'

        GROUP BY
            players.id,
            players.player_name,
            teams.team_name

        ORDER BY average DESC, games_played DESC

        LIMIT 5
    ";

    return db()->query($sql)->fetchAll();
}

// Final response
json_out([
    'pagination' => [
        'current_page' => $page,
        'per_page' => $limit,
        'total_records' => $totalRecords,
        'total_pages' => $totalPages
    ],

    'players' => $players,

    'league_leaders' => [
        'points' => get_leaders('points'),
        'rebounds' => get_leaders('rebounds'),
        'assists' => get_leaders('assists')
    ]
]);

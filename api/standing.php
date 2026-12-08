
<?php

require __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    json_out(['error' => 'Method not allowed'], 405);
}

$sql = "
    SELECT
        t.id,
        t.team_name,
        COUNT(s.game_id) AS games_played,

        COALESCE(SUM(
            CASE WHEN s.points_for > s.points_against
            THEN 1 ELSE 0 END
        ), 0) AS wins,

        COALESCE(SUM(
            CASE WHEN s.points_for < s.points_against
            THEN 1 ELSE 0 END
        ), 0) AS losses,

        COALESCE(SUM(s.points_for), 0) AS points_for,
        COALESCE(SUM(s.points_against), 0) AS points_against,

        COALESCE(
            SUM(s.points_for) - SUM(s.points_against),
            0
        ) AS point_difference

    FROM teams t

    LEFT JOIN (
        SELECT
            scores.game_id,
            scores.home_team_id AS team_id,
            scores.home_points AS points_for,
            scores.away_points AS points_against
        FROM (
            SELECT
                g.id AS game_id,
                g.home_team_id,
                g.away_team_id,

                SUM(CASE
                    WHEN p.team_id = g.home_team_id
                    THEN bs.points ELSE 0
                END) AS home_points,

                SUM(CASE
                    WHEN p.team_id = g.away_team_id
                    THEN bs.points ELSE 0
                END) AS away_points,

                SUM(CASE
                    WHEN p.team_id = g.home_team_id
                    THEN 1 ELSE 0
                END) AS home_entries,

                SUM(CASE
                    WHEN p.team_id = g.away_team_id
                    THEN 1 ELSE 0
                END) AS away_entries

            FROM games g
            INNER JOIN box_scores bs ON bs.game_id = g.id
            INNER JOIN players p ON p.id = bs.player_id

            WHERE g.status = 'completed'

            GROUP BY g.id, g.home_team_id, g.away_team_id

            HAVING home_entries > 0 AND away_entries > 0
        ) scores

        UNION ALL

        SELECT
            scores.game_id,
            scores.away_team_id AS team_id,
            scores.away_points AS points_for,
            scores.home_points AS points_against
        FROM (
            SELECT
                g.id AS game_id,
                g.home_team_id,
                g.away_team_id,

                SUM(CASE
                    WHEN p.team_id = g.home_team_id
                    THEN bs.points ELSE 0
                END) AS home_points,

                SUM(CASE
                    WHEN p.team_id = g.away_team_id
                    THEN bs.points ELSE 0
                END) AS away_points,

                SUM(CASE
                    WHEN p.team_id = g.home_team_id
                    THEN 1 ELSE 0
                END) AS home_entries,

                SUM(CASE
                    WHEN p.team_id = g.away_team_id
                    THEN 1 ELSE 0
                END) AS away_entries

            FROM games g
            INNER JOIN box_scores bs ON bs.game_id = g.id
            INNER JOIN players p ON p.id = bs.player_id

            WHERE g.status = 'completed'

            GROUP BY g.id, g.home_team_id, g.away_team_id

            HAVING home_entries > 0 AND away_entries > 0
        ) scores
    ) s ON s.team_id = t.id

    GROUP BY t.id, t.team_name

    ORDER BY
        wins DESC,
        point_difference DESC,
        points_for DESC,
        t.team_name ASC
";

$stmt = db()->query($sql);

json_out([
    'standings' => $stmt->fetchAll()
]);

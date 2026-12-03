<?php

require_once __DIR__ . '/_auth.php';

function require_assigned_game(int $gameId, int $scorerId): void
{
    $stmt = db()->prepare(
        "SELECT id
         FROM games
         WHERE id = ?
         AND assigned_scorer_id = ?"
    );

    $stmt->execute([$gameId, $scorerId]);

    if (!$stmt->fetch()) {  
        json_out([
            'error' => 'You are not assigned to this game'
        ], 403);
    }
}

function require_existing_team(int $teamId): void
{
    $stmt = db()->prepare(
        "SELECT id FROM teams WHERE id = ?"
    );

    $stmt->execute([$teamId]);

    if (!$stmt->fetch()) {
        json_out(['error' => 'Team does not exist'], 404);
    }
}

function require_existing_player(int $playerId): void
{
    $stmt = db()->prepare(
        "SELECT id FROM players WHERE id = ?"
    );

    $stmt->execute([$playerId]);

    if (!$stmt->fetch()) {
        json_out(['error' => 'Player does not exist'], 404);
    }
}

function require_existing_game(int $gameId): void
{
    $stmt = db()->prepare(
        "SELECT id FROM games WHERE id = ?"
    );

    $stmt->execute([$gameId]);

    if (!$stmt->fetch()) {  
        json_out(['error' => 'Game does not exist'], 404);
    }
}

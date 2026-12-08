<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    /*
    |--------------------------------------------------------------------------
    | GET - View teams
    |--------------------------------------------------------------------------
    */

    case 'GET':

        // Only logged-in users can view teams.
        require_login();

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
             FROM teams
             WHERE team_name LIKE ?
                OR barangay LIKE ?
                OR coach LIKE ?"
        );

        $countStmt->execute([$term, $term, $term]);

        $totalRecords = (int) $countStmt->fetchColumn();

        $stmt = db()->prepare(
            "SELECT *
             FROM teams
             WHERE team_name LIKE ?
                OR barangay LIKE ?
                OR coach LIKE ?
             ORDER BY id DESC
             LIMIT ? OFFSET ?"
        );

        $stmt->bindValue(1, $term, PDO::PARAM_STR);
        $stmt->bindValue(2, $term, PDO::PARAM_STR);
        $stmt->bindValue(3, $term, PDO::PARAM_STR);
        $stmt->bindValue(4, $limit, PDO::PARAM_INT);
        $stmt->bindValue(5, $offset, PDO::PARAM_INT);

        $stmt->execute();

        json_out([
            'teams' => $stmt->fetchAll(),
            'pagination' => [
                'current_page' => $page,
                'per_page' => $limit,
                'total_records' => $totalRecords,
                'total_pages' => (int) ceil($totalRecords / $limit)
            ]
        ]);

        break;

    /*
    |--------------------------------------------------------------------------
    | POST - Create team
    |--------------------------------------------------------------------------
    */

    case 'POST':

        require_role(['admin']);

        $data = json_in();

        $name = trim($data['team_name'] ?? '');
        $barangay = trim($data['barangay'] ?? '');
        $coach = trim($data['coach'] ?? '');

        if ($name === '' || $barangay === '' || $coach === '') {
            json_out(['error' => 'All fields are required'], 422);
        }

        if (
            mb_strlen($name) > 100 ||
            mb_strlen($barangay) > 100 ||
            mb_strlen($coach) > 100
        ) {
            json_out([
                'error' => 'Each field must not exceed 100 characters'
            ], 422);
        }

        try {

            $stmt = db()->prepare(
                "INSERT INTO teams (team_name, barangay, coach)
                 VALUES (?, ?, ?)"
            );

            $stmt->execute([$name, $barangay, $coach]);

            json_out([
                'message' => 'Team created',
                'id' => (int) db()->lastInsertId()
            ], 201);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Team name already exists'
                ], 409);
            }

            json_out(['error' => 'Database error'], 500);
        }

        break;

    /*
    |--------------------------------------------------------------------------
    | PUT - Update team
    |--------------------------------------------------------------------------
    */

    case 'PUT':

        require_role(['admin']);

        $id = filter_var(
            $_GET['id'] ?? null,
            FILTER_VALIDATE_INT
        );

        if ($id === false || $id === null || $id <= 0) {
            json_out([
                'error' => 'Valid team ID is required'
            ], 422);
        }

        $data = json_in();

        $name = trim($data['team_name'] ?? '');
        $barangay = trim($data['barangay'] ?? '');
        $coach = trim($data['coach'] ?? '');

        if ($name === '' || $barangay === '' || $coach === '') {
            json_out(['error' => 'All fields are required'], 422);
        }

        if (
            mb_strlen($name) > 100 ||
            mb_strlen($barangay) > 100 ||
            mb_strlen($coach) > 100
        ) {
            json_out([
                'error' => 'Each field must not exceed 100 characters'
            ], 422);
        }

        require_existing_team($id);

        try {

            $stmt = db()->prepare(
                "UPDATE teams
                 SET team_name = ?,
                     barangay = ?,
                     coach = ?
                 WHERE id = ?"
            );

            $stmt->execute([
                $name,
                $barangay,
                $coach,
                $id
            ]);

            json_out([
                'message' => 'Team updated'
            ]);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Team name already exists'
                ], 409);
            }

            json_out(['error' => 'Database error'], 500);
        }

        break;

    /*
    |--------------------------------------------------------------------------
    | DELETE - Delete team
    |--------------------------------------------------------------------------
    */

    case 'DELETE':

        require_role(['admin']);

        $id = filter_var(
            $_GET['id'] ?? null,
            FILTER_VALIDATE_INT
        );

        if ($id === false || $id === null || $id <= 0) {
            json_out([
                'error' => 'Valid team ID is required'
            ], 422);
        }

        require_existing_team($id);

        try {

            $stmt = db()->prepare(
                "DELETE FROM teams WHERE id = ?"
            );

            $stmt->execute([$id]);

            json_out([
                'message' => 'Team deleted'
            ]);

        } catch (PDOException $e) {

            if ($e->getCode() === '23000') {
                json_out([
                    'error' => 'Cannot delete team because it is used by players or games'
                ], 409);
            }

            json_out(['error' => 'Database error'], 500);
        }

        break;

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

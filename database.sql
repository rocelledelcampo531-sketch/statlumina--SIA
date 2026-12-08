
-- ==========================================
-- STATLUMINA DATABASE
-- Basketball League Stats
-- ==========================================
-- The server selects the database.
-- Do NOT add CREATE DATABASE or USE statements.

-- ==========================================
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS box_scores;
DROP TABLE IF EXISTS games;
DROP TABLE IF EXISTS players;
DROP TABLE IF EXISTS teams;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- USERS TABLE
-- ==========================================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin','scorer') NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- TEAMS TABLE
-- ==========================================

CREATE TABLE teams (
    id INT AUTO_INCREMENT PRIMARY KEY,
    team_name VARCHAR(100) NOT NULL UNIQUE,
    barangay VARCHAR(100) NOT NULL,
    coach VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- PLAYERS TABLE
-- ==========================================

CREATE TABLE players (
    id INT AUTO_INCREMENT PRIMARY KEY,
    team_id INT NOT NULL,
    player_name VARCHAR(100) NOT NULL,
    jersey_number INT NOT NULL,
    position ENUM('PG','SG','SF','PF','C') NOT NULL,

    UNIQUE(team_id, jersey_number),

    CHECK (jersey_number > 0),

    FOREIGN KEY (team_id)
        REFERENCES teams(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- GAMES TABLE
-- ==========================================

CREATE TABLE games (
    id INT AUTO_INCREMENT PRIMARY KEY,
    home_team_id INT NOT NULL,
    away_team_id INT NOT NULL,
    game_date DATETIME NOT NULL,
    assigned_scorer_id INT NOT NULL,

    status ENUM('scheduled','ongoing','completed')
        DEFAULT 'scheduled',

    CHECK (home_team_id <> away_team_id),

    FOREIGN KEY (home_team_id)
        REFERENCES teams(id),

    FOREIGN KEY (away_team_id)
        REFERENCES teams(id),

    FOREIGN KEY (assigned_scorer_id)
        REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- BOX SCORES TABLE
-- ==========================================

CREATE TABLE box_scores (
    id INT AUTO_INCREMENT PRIMARY KEY,
    player_id INT NOT NULL,
    game_id INT NOT NULL,
    points INT NOT NULL DEFAULT 0,
    rebounds INT NOT NULL DEFAULT 0,
    assists INT NOT NULL DEFAULT 0,

    UNIQUE(player_id, game_id),

    CHECK (points >= 0),
    CHECK (rebounds >= 0),
    CHECK (assists >= 0),

    FOREIGN KEY (player_id)
        REFERENCES players(id),

    FOREIGN KEY (game_id)
        REFERENCES games(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ==========================================
-- SAMPLE USERS
-- ==========================================

INSERT INTO users (username, password, role) VALUES
('admin', '$2y$10$TPk7evx51RuuKVLqmpur3u49cnykoa9378JtPr4ZiXjrrjBUQeiRq', 'admin'),
('scorer', '$2y$10$gPf1Dj1zSt6Q6OjRf1bV2uMRq53KXGLNOIBzmXSje/s4.D4gAL8hm', 'scorer');

-- DEMO LOGIN CREDENTIALS FOR INSTRUCTOR
-- Admin username: admin | Password: admin123
-- Scorer username: scorer | Password: scorer123

-- ==========================================
-- SAMPLE TEAMS
-- ==========================================

INSERT INTO teams (team_name, barangay, coach) VALUES
('Eagles', 'Poblacion', 'Coach Mark'),
('Tigers', 'San Isidro', 'Coach John'),
('Warriors', 'Lumbia', 'Coach Peter');

-- ==========================================
-- SAMPLE PLAYERS
-- ==========================================

INSERT INTO players
(team_id, player_name, jersey_number, position) VALUES
(1, 'Player One', 10, 'PG'),
(1, 'Player Two', 11, 'SG'),
(2, 'Player Three', 15, 'SF'),
(2, 'Player Four', 20, 'PF'),
(3, 'Player Five', 25, 'C');

-- ==========================================
-- SAMPLE GAMES
-- ==========================================

INSERT INTO games
(home_team_id, away_team_id, game_date, assigned_scorer_id, status)
VALUES
(1, 2, '2026-11-20 15:00:00', 2, 'completed'),
(2, 3, '2026-11-21 15:00:00', 2, 'completed'),
(1, 3, '2026-12-10 15:00:00', 2, 'scheduled');

-- ==========================================
-- SAMPLE BOX SCORES
-- ==========================================

INSERT INTO box_scores
(player_id, game_id, points, rebounds, assists)
VALUES
(1, 1, 15, 6, 4),
(2, 1, 10, 5, 3),
(3, 1, 18, 8, 2),
(4, 1, 12, 7, 5),
(3, 2, 20, 9, 4),
(4, 2, 14, 6, 3),
(5, 2, 16, 10, 2);

-- ==========================================
-- STATLUMINA RULE TEST CASES
-- ==========================================


-- PASS CASES:
-- 1. Player One belongs to Eagles (team_id = 1).
-- 2. Scorer (user_id = 2) is assigned to Game 1.
-- 3. Player One can receive a score in Game 1.
-- 4. Eagles and Tigers are different teams.

-- FAIL CASES:
-- 1. A player who does not belong to either team cannot receive a score.
-- 2. Another scorer cannot modify Game 1 because it is assigned to a different scorer.
-- 3. A scorer cannot manage teams, players, or game schedules.

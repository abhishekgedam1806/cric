<?php
$host = "localhost";
$username = "root";
$password = "";
$dbname = "cricketdep_db";

try {
    // First, connect to MySQL server without database to check/create db
    $pdo = new PDO("mysql:host=$host", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Create database if not exists
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `$dbname` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    
    // Connect to the specific database
    $pdo = new PDO("mysql:host=$host;dbname=$dbname", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Create matches table if not exists
    $tableSql = "CREATE TABLE IF NOT EXISTS `matches` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `title` VARCHAR(255) NOT NULL,
        `team1` VARCHAR(100) NOT NULL,
        `team2` VARCHAR(100) NOT NULL,
        `venue` VARCHAR(255) NOT NULL,
        `start_time` VARCHAR(50) NOT NULL,
        `status` VARCHAR(20) DEFAULT 'running',
        `winner` VARCHAR(100) DEFAULT NULL,
        `match_data` LONGTEXT NOT NULL,
        `match_uuid` VARCHAR(100) UNIQUE DEFAULT NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    
    $pdo->exec($tableSql);
    
    // Create users table if not exists
    $usersTableSql = "CREATE TABLE IF NOT EXISTS `users` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `name` VARCHAR(100) NOT NULL,
        `mobile` VARCHAR(20) UNIQUE NOT NULL,
        `email` VARCHAR(100) DEFAULT NULL,
        `profile_image` VARCHAR(255) DEFAULT NULL,
        `role` VARCHAR(20) DEFAULT 'user',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    
    $pdo->exec($usersTableSql);

    // Add role and player details columns to existing users table if they were created earlier without them
    $columns = [
        "role" => "VARCHAR(20) DEFAULT 'user'",
        "status" => "VARCHAR(20) DEFAULT 'active'",
        "batting_style" => "VARCHAR(50) DEFAULT 'Right Hand Batsman'",
        "bowling_style" => "VARCHAR(50) DEFAULT 'Right Arm Medium'",
        "cricket_role" => "VARCHAR(50) DEFAULT 'All Rounder'",
        "jersey_number" => "VARCHAR(10) DEFAULT '7'",
        "favorite_shot" => "VARCHAR(100) DEFAULT 'Cover Drive'",
        "city" => "VARCHAR(100) DEFAULT 'Nagpur'",
        "state" => "VARCHAR(100) DEFAULT 'Maharashtra'",
        "dob" => "VARCHAR(20) DEFAULT '1998-05-15'",
        "cover_image" => "VARCHAR(255) DEFAULT 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=600&q=80'",
        "privacy_profile" => "VARCHAR(20) DEFAULT 'public'",
        "privacy_stats" => "VARCHAR(20) DEFAULT 'public'",
        
        // Batting stats
        "bat_matches" => "INT DEFAULT 0",
        "bat_innings" => "INT DEFAULT 0",
        "bat_runs" => "INT DEFAULT 0",
        "bat_balls" => "INT DEFAULT 0",
        "bat_notouts" => "INT DEFAULT 0",
        "bat_highest" => "INT DEFAULT 0",
        "bat_hundreds" => "INT DEFAULT 0",
        "bat_fifties" => "INT DEFAULT 0",
        "bat_fours" => "INT DEFAULT 0",
        "bat_sixes" => "INT DEFAULT 0",
        
        // Bowling stats
        "bowl_wickets" => "INT DEFAULT 0",
        "bowl_balls" => "INT DEFAULT 0",
        "bowl_runs" => "INT DEFAULT 0",
        "bowl_maidens" => "INT DEFAULT 0",
        "bowl_best_w" => "INT DEFAULT 0",
        "bowl_best_r" => "INT DEFAULT 0"
    ];

    foreach ($columns as $col => $type) {
        try {
            $pdo->exec("ALTER TABLE `users` ADD COLUMN `$col` $type");
        } catch (PDOException $e) {
            // Ignore if column already exists
        }
    }

    // Seed users with full stats and details
    try {
        $pdo->exec("INSERT INTO `users` (id, name, mobile, email, profile_image, role, status, batting_style, bowling_style, cricket_role, jersey_number, favorite_shot, city, state, dob, bat_matches, bat_innings, bat_runs, bat_balls, bat_notouts, bat_highest, bat_hundreds, bat_fifties, bat_fours, bat_sixes, bowl_wickets, bowl_balls, bowl_runs, bowl_maidens, bowl_best_w, bowl_best_r)
            VALUES (
                1, 'Alex Mercer', '9999999999', 'alex.mercer@noobscricboard.com', 
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80', 'admin', 'active',
                'Right Hand Batsman', 'Right Arm Medium', 'All Rounder', '10', 'Pull Shot', 'Mumbai', 'Maharashtra', '1995-10-12',
                54, 48, 1320, 925, 8, 112, 2, 8, 112, 42,
                24, 540, 480, 2, 4, 20
            ) ON DUPLICATE KEY UPDATE 
                name = VALUES(name), role = VALUES(role), batting_style = VALUES(batting_style), bowling_style = VALUES(bowling_style),
                cricket_role = VALUES(cricket_role), jersey_number = VALUES(jersey_number), favorite_shot = VALUES(favorite_shot),
                city = VALUES(city), state = VALUES(state), dob = VALUES(dob), bat_matches = VALUES(bat_matches), bat_innings = VALUES(bat_innings),
                bat_runs = VALUES(bat_runs), bat_balls = VALUES(bat_balls), bat_notouts = VALUES(bat_notouts), bat_highest = VALUES(bat_highest),
                bat_hundreds = VALUES(bat_hundreds), bat_fifties = VALUES(bat_fifties), bat_fours = VALUES(bat_fours), bat_sixes = VALUES(bat_sixes),
                bowl_wickets = VALUES(bowl_wickets), bowl_balls = VALUES(bowl_balls), bowl_runs = VALUES(bowl_runs), bowl_maidens = VALUES(bowl_maidens),
                bowl_best_w = VALUES(bowl_best_w), bowl_best_r = VALUES(bowl_best_r)");

        $pdo->exec("INSERT INTO `users` (id, name, mobile, email, profile_image, role, status, batting_style, bowling_style, cricket_role, jersey_number, favorite_shot, city, state, dob, bat_matches, bat_innings, bat_runs, bat_balls, bat_notouts, bat_highest, bat_hundreds, bat_fifties, bat_fours, bat_sixes, bowl_wickets, bowl_balls, bowl_runs, bowl_maidens, bowl_best_w, bowl_best_r)
            VALUES (
                2, 'Rahul Sharma', '8888888888', 'rahul.sharma@noobscricboard.com', 
                'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=100&h=100&q=80', 'super_admin', 'active',
                'Right Hand Batsman', 'Right Arm Off Break', 'All Rounder', '7', 'Cover Drive', 'Nagpur', 'Maharashtra', '1998-05-15',
                154, 142, 4230, 2965, 39, 145, 8, 24, 382, 124,
                87, 1980, 2112, 15, 5, 18
            ) ON DUPLICATE KEY UPDATE 
                name = VALUES(name), role = VALUES(role), batting_style = VALUES(batting_style), bowling_style = VALUES(bowling_style),
                cricket_role = VALUES(cricket_role), jersey_number = VALUES(jersey_number), favorite_shot = VALUES(favorite_shot),
                city = VALUES(city), state = VALUES(state), dob = VALUES(dob), bat_matches = VALUES(bat_matches), bat_innings = VALUES(bat_innings),
                bat_runs = VALUES(bat_runs), bat_balls = VALUES(bat_balls), bat_notouts = VALUES(bat_notouts), bat_highest = VALUES(bat_highest),
                bat_hundreds = VALUES(bat_hundreds), bat_fifties = VALUES(bat_fifties), bat_fours = VALUES(bat_fours), bat_sixes = VALUES(bat_sixes),
                bowl_wickets = VALUES(bowl_wickets), bowl_balls = VALUES(bowl_balls), bowl_runs = VALUES(bowl_runs), bowl_maidens = VALUES(bowl_maidens),
                bowl_best_w = VALUES(bowl_best_w), bowl_best_r = VALUES(bowl_best_r)");

        $pdo->exec("INSERT INTO `users` (id, name, mobile, email, profile_image, role, status, batting_style, bowling_style, cricket_role, jersey_number, favorite_shot, city, state, dob, bat_matches, bat_innings, bat_runs, bat_balls, bat_notouts, bat_highest, bat_hundreds, bat_fifties, bat_fours, bat_sixes, bowl_wickets, bowl_balls, bowl_runs, bowl_maidens, bowl_best_w, bowl_best_r)
            VALUES (
                3, 'Amit Mishra', '7777777777', 'amit.mishra@noobscricboard.com', 
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&h=100&q=80', 'admin', 'active',
                'Right Hand Batsman', 'Leg Break', 'Bowler', '99', 'Sweep Shot', 'Delhi', 'Delhi', '1992-11-24',
                84, 56, 450, 380, 14, 38, 0, 0, 24, 8,
                112, 1680, 1848, 24, 6, 22
            ) ON DUPLICATE KEY UPDATE 
                name = VALUES(name), role = VALUES(role), batting_style = VALUES(batting_style), bowling_style = VALUES(bowling_style),
                cricket_role = VALUES(cricket_role), jersey_number = VALUES(jersey_number), favorite_shot = VALUES(favorite_shot),
                city = VALUES(city), state = VALUES(state), dob = VALUES(dob), bat_matches = VALUES(bat_matches), bat_innings = VALUES(bat_innings),
                bat_runs = VALUES(bat_runs), bat_balls = VALUES(bat_balls), bat_notouts = VALUES(bat_notouts), bat_highest = VALUES(bat_highest),
                bat_hundreds = VALUES(bat_hundreds), bat_fifties = VALUES(bat_fifties), bat_fours = VALUES(bat_fours), bat_sixes = VALUES(bat_sixes),
                bowl_wickets = VALUES(bowl_wickets), bowl_balls = VALUES(bowl_balls), bowl_runs = VALUES(bowl_runs), bowl_maidens = VALUES(bowl_maidens),
                bowl_best_w = VALUES(bowl_best_w), bowl_best_r = VALUES(bowl_best_r)");
    } catch (PDOException $e) {
        // Ignore seed errors
    }

    // Create teams table if not exists
    $teamsTableSql = "CREATE TABLE IF NOT EXISTS `teams` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `name` VARCHAR(100) NOT NULL UNIQUE,
        `abbreviation` VARCHAR(50) DEFAULT NULL,
        `home_ground` VARCHAR(255) DEFAULT NULL,
        `color` VARCHAR(50) DEFAULT '#dc2626',
        `captain` VARCHAR(100) DEFAULT NULL,
        `logo` VARCHAR(255) DEFAULT NULL,
        `matches_played` INT DEFAULT 0,
        `wins` INT DEFAULT 0,
        `win_percentage` DECIMAL(5,2) DEFAULT 0.00,
        `is_verified` TINYINT(1) DEFAULT 0,
        `status` VARCHAR(20) DEFAULT 'pending_approval',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($teamsTableSql);

    // Add extra columns to existing teams table if they were created earlier without them
    $teamExtraCols = [
        "abbreviation" => "VARCHAR(50) DEFAULT NULL",
        "home_ground" => "VARCHAR(255) DEFAULT NULL",
        "color" => "VARCHAR(50) DEFAULT '#dc2626'"
    ];
    foreach ($teamExtraCols as $col => $type) {
        try {
            $pdo->exec("ALTER TABLE `teams` ADD COLUMN `$col` $type");
        } catch (PDOException $e) {
            // Ignore if column already exists
        }
    }

    // Create team_players table if not exists
    $teamPlayersTableSql = "CREATE TABLE IF NOT EXISTS `team_players` (
        `team_id` INT NOT NULL,
        `player_id` INT NOT NULL,
        `is_captain` TINYINT(1) DEFAULT 0,
        `is_bench` TINYINT(1) DEFAULT 0,
        PRIMARY KEY (`team_id`, `player_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($teamPlayersTableSql);

    // Add status column to existing teams table if it was created earlier without it
    try {
        $pdo->exec("ALTER TABLE `teams` ADD COLUMN `status` VARCHAR(20) DEFAULT 'pending_approval'");
    } catch (PDOException $e) {
        // Ignore if column already exists
    }

    // Create tournaments table if not exists with extended columns
    $tournamentsTableSql = "CREATE TABLE IF NOT EXISTS `tournaments` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `name` VARCHAR(150) NOT NULL UNIQUE,
        `teams_count` INT DEFAULT 0,
        `matches_count` INT DEFAULT 0,
        `status` VARCHAR(20) DEFAULT 'upcoming',
        `banner_url` VARCHAR(255) DEFAULT NULL,
        `type` VARCHAR(50) DEFAULT 'T20',
        `start_date` VARCHAR(50) DEFAULT NULL,
        `end_date` VARCHAR(50) DEFAULT NULL,
        `venue` VARCHAR(255) DEFAULT NULL,
        `description` TEXT DEFAULT NULL,
        `format` VARCHAR(50) DEFAULT 'League',
        `win_points` INT DEFAULT 2,
        `tie_points` INT DEFAULT 1,
        `nr_points` INT DEFAULT 1,
        `loss_points` INT DEFAULT 0,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($tournamentsTableSql);

    // Apply column additions for tournaments table
    $tournCols = [
        "type" => "VARCHAR(50) DEFAULT 'T20'",
        "start_date" => "VARCHAR(50) DEFAULT NULL",
        "end_date" => "VARCHAR(50) DEFAULT NULL",
        "venue" => "VARCHAR(255) DEFAULT NULL",
        "description" => "TEXT DEFAULT NULL",
        "format" => "VARCHAR(50) DEFAULT 'League'",
        "win_points" => "INT DEFAULT 2",
        "tie_points" => "INT DEFAULT 1",
        "nr_points" => "INT DEFAULT 1",
        "loss_points" => "INT DEFAULT 0"
    ];
    foreach ($tournCols as $col => $type) {
        try {
            $pdo->exec("ALTER TABLE `tournaments` ADD COLUMN `$col` $type");
        } catch (PDOException $e) {
            // Ignore if column already exists
        }
    }

    // Create tournament_teams table
    $tournTeamsTableSql = "CREATE TABLE IF NOT EXISTS `tournament_teams` (
        `tournament_id` INT NOT NULL,
        `team_id` INT NOT NULL,
        PRIMARY KEY (`tournament_id`, `team_id`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($tournTeamsTableSql);

    // Add tournament_id to matches table
    try {
        $pdo->exec("ALTER TABLE `matches` ADD COLUMN `tournament_id` INT DEFAULT NULL");
    } catch (PDOException $e) {
        // Ignore if column already exists
    }

    // Create venues table if not exists
    $venuesTableSql = "CREATE TABLE IF NOT EXISTS `venues` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `name` VARCHAR(150) NOT NULL UNIQUE,
        `location` VARCHAR(255) DEFAULT NULL,
        `status` VARCHAR(20) DEFAULT 'active',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($venuesTableSql);

    // Create announcements table if not exists
    $announcementsTableSql = "CREATE TABLE IF NOT EXISTS `announcements` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `title` VARCHAR(255) NOT NULL,
        `content` TEXT NOT NULL,
        `status` VARCHAR(20) DEFAULT 'active',
        `target_role` VARCHAR(50) DEFAULT 'all',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($announcementsTableSql);

    // Create banners table if not exists
    $bannersTableSql = "CREATE TABLE IF NOT EXISTS `banners` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `image_url` VARCHAR(255) NOT NULL,
        `link` VARCHAR(255) DEFAULT NULL,
        `status` VARCHAR(20) DEFAULT 'active',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($bannersTableSql);

    // Create reports table if not exists
    $reportsTableSql = "CREATE TABLE IF NOT EXISTS `reports` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `type` VARCHAR(50) NOT NULL,
        `item_id` INT DEFAULT NULL,
        `description` TEXT NOT NULL,
        `reported_by` VARCHAR(100) DEFAULT NULL,
        `status` VARCHAR(20) DEFAULT 'pending',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($reportsTableSql);

    // Create activity_logs table if not exists
    $activityLogsTableSql = "CREATE TABLE IF NOT EXISTS `activity_logs` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `user_id` INT DEFAULT NULL,
        `action` VARCHAR(255) NOT NULL,
        `ip_address` VARCHAR(50) DEFAULT NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($activityLogsTableSql);

    // Create system_settings table if not exists
    $settingsTableSql = "CREATE TABLE IF NOT EXISTS `system_settings` (
        `setting_key` VARCHAR(100) PRIMARY KEY,
        `setting_value` TEXT NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($settingsTableSql);

    // Create errors table if not exists
    $errorsTableSql = "CREATE TABLE IF NOT EXISTS `errors` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `user_id` INT DEFAULT NULL,
        `message` TEXT NOT NULL,
        `source` VARCHAR(255) DEFAULT NULL,
        `lineno` INT DEFAULT NULL,
        `colno` INT DEFAULT NULL,
        `stack_trace` TEXT DEFAULT NULL,
        `status` VARCHAR(20) DEFAULT 'pending',
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;";
    $pdo->exec($errorsTableSql);

    // Populate seed data
    try {
        // Seed Teams
        $pdo->exec("INSERT IGNORE INTO `teams` (name, captain, logo, matches_played, wins, win_percentage, is_verified, status) VALUES 
            ('Sky Riders', 'Rohit Sharma', 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80', 28, 22, 78.50, 1, 'active'),
            ('Blue Tigers', 'Virat Kohli', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=80&h=80&q=80', 26, 18, 69.23, 1, 'active'),
            ('Royal Strikers', 'MS Dhoni', 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=80&h=80&q=80', 24, 16, 66.67, 0, 'active'),
            ('LSC Nagpur', 'KL Rahul', 'https://images.unsplash.com/photo-1530541930197-ff16ac917b0e?auto=format&fit=crop&w=80&h=80&q=80', 22, 14, 63.64, 1, 'active'),
            ('Thunder Titans', 'Hardik Pandya', 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=80&h=80&q=80', 20, 12, 60.00, 0, 'active'),
            ('Warriors', 'Shreyas Iyer', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=80&h=80&q=80', 10, 6, 60.00, 0, 'active'),
            ('Avengers', 'Rishabh Pant', 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80', 12, 5, 41.67, 0, 'active'),
            ('Delhi Daredevils', 'Rishabh Pant', 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80', 0, 0, 0.00, 0, 'pending_approval'),
            ('Kolkata Knight Riders', 'Shreyas Iyer', 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=80&h=80&q=80', 0, 0, 0.00, 0, 'pending_approval')
        ");

        // Seed Tournaments
        // Seed Tournaments with extended properties
        $pdo->exec("INSERT INTO `tournaments` (id, name, teams_count, matches_count, status, type, start_date, end_date, venue, description, format, win_points, tie_points, nr_points, loss_points) VALUES 
            (1, 'Summer Cup 2024', 32, 48, 'live', 'T20', '2024-05-12', '2024-05-25', 'Greenfield Cricket Ground', 'Annual summer cricket tournament.', 'League', 2, 1, 1, 0),
            (2, 'Corporate Premier League', 24, 36, 'live', 'T20', '2024-06-01', '2024-06-15', 'Nagpur Turf Arena', 'Corporate premier championship.', 'League', 2, 1, 1, 0),
            (3, 'Weekend Warriors Cup', 16, 24, 'upcoming', 'T10', '2024-07-05', '2024-07-12', 'Greenfield Cricket Ground', 'Weekend local cup.', 'Knockout', 2, 1, 1, 0),
            (4, 'Box Cricket League', 20, 30, 'upcoming', 'T10', '2024-08-10', '2024-08-20', 'Wankhede Stadium', 'Box cricket clash.', 'Group + Knockout', 2, 1, 1, 0),
            (5, 'Winter Trophy 2026', 16, 24, 'pending_approval', 'T20', '2026-11-01', '2026-11-15', 'Nagpur Turf Arena', 'Winter trophy.', 'League', 2, 1, 1, 0)
        ON DUPLICATE KEY UPDATE 
            name = VALUES(name), teams_count = VALUES(teams_count), matches_count = VALUES(matches_count), status = VALUES(status),
            type = VALUES(type), start_date = VALUES(start_date), end_date = VALUES(end_date), venue = VALUES(venue),
            description = VALUES(description), format = VALUES(format), win_points = VALUES(win_points), tie_points = VALUES(tie_points),
            nr_points = VALUES(nr_points), loss_points = VALUES(loss_points)");

        // Seed tournament_teams lookup table (associating teams with Summer Cup 2024)
        // Team IDs in database: 1: Sky Riders (represented as Skywalkers in mockup), 2: Blue Tigers, 3: Royal Strikers, 4: LSC Nagpur (represented as Challengers / Skywalkers etc)
        // Let's seed tournament teams mappings
        $pdo->exec("DELETE FROM `tournament_teams` WHERE `tournament_id` = 1");
        $pdo->exec("INSERT INTO `tournament_teams` (tournament_id, team_id) VALUES 
            (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7)
        ");

        // Seed tournament match fixtures
        $pdo->exec("INSERT IGNORE INTO `matches` (id, title, team1, team2, venue, start_time, status, winner, match_data, tournament_id) VALUES 
            (101, 'League Match #1', 'Skywalkers', 'Warriors', 'Greenfield Cricket Ground', '2024-05-12 09:00', 'completed', 'Skywalkers', '{\"title\":\"League Match #1\",\"teams\":[\"Skywalkers\",\"Warriors\"],\"venue\":\"Greenfield Cricket Ground\",\"startTime\":\"2024-05-12 09:00\",\"status\":\"completed\",\"winner\":\"Skywalkers\",\"verdict\":\"Skywalkers won by 23 runs\",\"teamScoreboard\":[{\"ballsPlayed\":120,\"totalRunScored\":167,\"wicketFall\":4},{\"ballsPlayed\":120,\"totalRunScored\":144,\"wicketFall\":8}]}', 1),
            (102, 'League Match #2', 'Titans', 'Avengers', 'Greenfield Cricket Ground', '2024-05-12 13:00', 'completed', 'Titans', '{\"title\":\"League Match #2\",\"teams\":[\"Titans\",\"Avengers\"],\"venue\":\"Greenfield Cricket Ground\",\"startTime\":\"2024-05-12 13:00\",\"status\":\"completed\",\"winner\":\"Titans\",\"verdict\":\"Titans won by 5 wickets\",\"teamScoreboard\":[{\"ballsPlayed\":120,\"totalRunScored\":132,\"wicketFall\":9},{\"ballsPlayed\":114,\"totalRunScored\":135,\"wicketFall\":5}]}', 1),
            (103, 'League Match #3', 'Strikers', 'Super Kings', 'Greenfield Cricket Ground', '2024-05-13 09:00', 'completed', 'Strikers', '{\"title\":\"League Match #3\",\"teams\":[\"Strikers\",\"Super Kings\"],\"venue\":\"Greenfield Cricket Ground\",\"startTime\":\"2024-05-13 09:00\",\"status\":\"completed\",\"winner\":\"Strikers\",\"verdict\":\"Strikers won by 15 runs\",\"teamScoreboard\":[{\"ballsPlayed\":120,\"totalRunScored\":158,\"wicketFall\":6},{\"ballsPlayed\":120,\"totalRunScored\":143,\"wicketFall\":7}]}', 1),
            (104, 'League Match #4', 'Challengers', 'Skywalkers', 'Greenfield Cricket Ground', '2024-05-13 13:00', 'completed', 'Skywalkers', '{\"title\":\"League Match #4\",\"teams\":[\"Challengers\",\"Skywalkers\"],\"venue\":\"Greenfield Cricket Ground\",\"startTime\":\"2024-05-13 13:00\",\"status\":\"completed\",\"winner\":\"Skywalkers\",\"verdict\":\"Skywalkers won by 8 wickets\",\"teamScoreboard\":[{\"ballsPlayed\":96,\"totalRunScored\":105,\"wicketFall\":10},{\"ballsPlayed\":84,\"totalRunScored\":108,\"wicketFall\":2}]}', 1)
        ");

        // Seed Venues
        $pdo->exec("INSERT IGNORE INTO `venues` (name, location, status) VALUES 
            ('Wankhede Stadium', 'Mumbai, India', 'active'),
            ('Eden Gardens', 'Kolkata, India', 'active'),
            ('M. Chinnaswamy Stadium', 'Bengaluru, India', 'active'),
            ('Melbourne Cricket Ground', 'Melbourne, Australia', 'active')
        ");

        // Seed Reports
        $pdo->exec("INSERT IGNORE INTO `reports` (type, item_id, description, reported_by, status) VALUES 
            ('abuse', 1, 'Inappropriate team logo for Royal Strikers', 'John Doe', 'pending'),
            ('fake', 3, 'Fake statistics entered for KL Rahul', 'Jane Doe', 'pending'),
            ('score_error', 12, 'Scorer logged 6 runs instead of a wide ball in Match #12', 'System Auditor', 'resolved')
        ");

        // Seed Errors
        $pdo->exec("INSERT IGNORE INTO `errors` (user_id, message, source, lineno, colno, stack_trace, status) VALUES 
            (3, 'TypeError: Cannot read properties of undefined (reading ''name'')', 'app/scoreboard.js', 152, 24, 'TypeError: Cannot read properties of undefined (reading ''name'')\\n  at loadScore (app/scoreboard.js:152:24)\\n  at showScorerPanel (app/route.js:345:12)', 'pending'),
            (3, 'ReferenceError: showRegisterDirect is not defined', 'login.html', 57, 1, 'ReferenceError: showRegisterDirect is not defined\\n  at HTMLAnchorElement.onclick (login.html:57:1)', 'pending')
        ");

        // Seed Settings
        $pdo->exec("INSERT IGNORE INTO `system_settings` (setting_key, setting_value) VALUES 
            ('wide_ball_runs', '1'),
            ('no_ball_runs', '1'),
            ('free_hit_enabled', 'true'),
            ('powerplay_overs', '6'),
            ('super_over_enabled', 'true'),
            ('sms_gateway_active', 'false'),
            ('email_broadcast_sender', 'admin@noobscricboard.com')
        ");

        // Seed Activity Logs
        $pdo->exec("INSERT IGNORE INTO `activity_logs` (user_id, action, ip_address) VALUES 
            (2, 'Super Admin initialized the operating panel', '127.0.0.1'),
            (2, 'Seeded initial cricket database statistics', '127.0.0.1')
        ");
    } catch (PDOException $e) {
        // Ignore seed fail
    }

    // Add match_uuid column to existing table if it was created earlier without it
    try {
        $pdo->exec("ALTER TABLE `matches` ADD COLUMN `match_uuid` VARCHAR(100) UNIQUE DEFAULT NULL");
    } catch (PDOException $e) {
        // Ignore if column already exists
    }

    // Seed mockup completed matches
    try {
        $stmt = $pdo->prepare("SELECT COUNT(*) FROM `matches` WHERE `title` = ? AND `start_time` = ?");
        
        $stmt->execute(['World Cup Final', '2026-05-26 00:54:29']);
        if ($stmt->fetchColumn() == 0) {
            $md = [
                "title" => "World Cup Final",
                "teams" => ["Bangladesh", "Australia"],
                "batting" => "Australia",
                "runningInnings" => 1,
                "noOfOvers" => 50,
                "status" => "completed",
                "verdict" => "Australia won by 5 wickets",
                "teamScoreboard" => [
                    [
                        "totalRunScored" => 282,
                        "wicketFall" => 8,
                        "ballsPlayed" => 300,
                        "runsFromBat" => 268
                    ],
                    [
                        "totalRunScored" => 286,
                        "wicketFall" => 5,
                        "ballsPlayed" => 294,
                        "runsFromBat" => 275
                    ]
                ],
                "dbMatchId" => 0
            ];
            $stmtInsert = $pdo->prepare("INSERT INTO `matches` (title, team1, team2, venue, start_time, status, winner, match_data, match_uuid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmtInsert->execute([
                'World Cup Final', 'Bangladesh', 'Australia', 'The Melbourne Cricket Ground', '2026-05-26 00:54:29', 'completed', 'Australia', json_encode($md), 'uuid_world_cup_final_mock'
            ]);
            $newId = $pdo->lastInsertId();
            $md['dbMatchId'] = (int)$newId;
            $pdo->prepare("UPDATE `matches` SET `match_data` = ? WHERE id = ?")->execute([json_encode($md), $newId]);
        }

        $stmt->execute(['League Match #1', '2026-05-24 21:59:15']);
        if ($stmt->fetchColumn() == 0) {
            $md1 = [
                "title" => "League Match #1",
                "teams" => ["Skywalkers", "Warriors"],
                "batting" => "Warriors",
                "runningInnings" => 1,
                "noOfOvers" => 20,
                "status" => "completed",
                "verdict" => "Warriors won by 4 runs",
                "teamScoreboard" => [
                    [
                        "totalRunScored" => 152,
                        "wicketFall" => 6,
                        "ballsPlayed" => 120,
                        "runsFromBat" => 144
                    ],
                    [
                        "totalRunScored" => 156,
                        "wicketFall" => 4,
                        "ballsPlayed" => 120,
                        "runsFromBat" => 150
                    ]
                ],
                "dbMatchId" => 0
            ];
            $stmtInsert = $pdo->prepare("INSERT INTO `matches` (title, team1, team2, venue, start_time, status, winner, match_data, match_uuid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmtInsert->execute([
                'League Match #1', 'Skywalkers', 'Warriors', 'Greenfield Cricket Ground', '2026-05-24 21:59:15', 'completed', 'Warriors', json_encode($md1), 'uuid_league_1_1_mock'
            ]);
            $newId = $pdo->lastInsertId();
            $md1['dbMatchId'] = (int)$newId;
            $pdo->prepare("UPDATE `matches` SET `match_data` = ? WHERE id = ?")->execute([json_encode($md1), $newId]);
        }

        $stmt->execute(['League Match #1', '2026-05-24 00:58:03']);
        if ($stmt->fetchColumn() == 0) {
            $md2 = [
                "title" => "League Match #1",
                "teams" => ["Skywalkers", "Warriors"],
                "batting" => "Skywalkers",
                "runningInnings" => 1,
                "noOfOvers" => 20,
                "status" => "completed",
                "verdict" => "Skywalkers won by 12 runs",
                "teamScoreboard" => [
                    [
                        "totalRunScored" => 174,
                        "wicketFall" => 5,
                        "ballsPlayed" => 120,
                        "runsFromBat" => 165
                    ],
                    [
                        "totalRunScored" => 162,
                        "wicketFall" => 8,
                        "ballsPlayed" => 120,
                        "runsFromBat" => 152
                    ]
                ],
                "dbMatchId" => 0
            ];
            $stmtInsert = $pdo->prepare("INSERT INTO `matches` (title, team1, team2, venue, start_time, status, winner, match_data, match_uuid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmtInsert->execute([
                'League Match #1', 'Skywalkers', 'Warriors', 'Greenfield Cricket Ground', '2026-05-24 00:58:03', 'completed', 'Skywalkers', json_encode($md2), 'uuid_league_1_2_mock'
            ]);
            $newId = $pdo->lastInsertId();
            $md2['dbMatchId'] = (int)$newId;
            $pdo->prepare("UPDATE `matches` SET `match_data` = ? WHERE id = ?")->execute([json_encode($md2), $newId]);
        }

        $stmt->execute(['League Match #2', '2026-05-23 18:30:00']);
        if ($stmt->fetchColumn() == 0) {
            $md3 = [
                "title" => "League Match #2",
                "teams" => ["Titans", "Avengers"],
                "batting" => "Avengers",
                "runningInnings" => 1,
                "noOfOvers" => 20,
                "status" => "completed",
                "verdict" => "Titans won by 7 wickets",
                "teamScoreboard" => [
                    [
                        "totalRunScored" => 134,
                        "wicketFall" => 9,
                        "ballsPlayed" => 120,
                        "runsFromBat" => 125
                    ],
                    [
                        "totalRunScored" => 138,
                        "wicketFall" => 3,
                        "ballsPlayed" => 108,
                        "runsFromBat" => 132
                    ]
                ],
                "dbMatchId" => 0
            ];
            $stmtInsert = $pdo->prepare("INSERT INTO `matches` (title, team1, team2, venue, start_time, status, winner, match_data, match_uuid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
            $stmtInsert->execute([
                'League Match #2', 'Titans', 'Avengers', 'Greenfield Cricket Ground', '2026-05-23 18:30:00', 'completed', 'Titans', json_encode($md3), 'uuid_league_2_mock'
            ]);
            $newId = $pdo->lastInsertId();
            $md3['dbMatchId'] = (int)$newId;
            $pdo->prepare("UPDATE `matches` SET `match_data` = ? WHERE id = ?")->execute([json_encode($md3), $newId]);
        }
    } catch (PDOException $e) {
        // Ignore seed fail
    }
    
} catch (PDOException $e) {
    header("Content-Type: application/json");
    echo json_encode(["status" => "error", "message" => "Database connection failed: " . $e->getMessage()]);
    exit();
}
?>

<?php
header("Content-Type: application/json");
require_once "db.php"; // Connect to DB and auto-initialize tables

$action = isset($_GET['action']) ? $_GET['action'] : '';

switch ($action) {
    case 'send_otp':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $mobile = isset($data['mobile']) ? trim($data['mobile']) : '';
            if (empty($mobile)) {
                echo json_encode(["status" => "error", "message" => "Mobile number is required"]);
                exit();
            }
            // Mock OTP send success
            echo json_encode(["status" => "success", "message" => "OTP sent successfully to " . $mobile]);
        } catch (Exception $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'verify_otp':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $mobile = isset($data['mobile']) ? trim($data['mobile']) : '';
            $otp = isset($data['otp']) ? trim($data['otp']) : '';
            if (empty($mobile) || empty($otp)) {
                echo json_encode(["status" => "error", "message" => "Mobile number and OTP are required"]);
                exit();
            }
            
            // Check if user exists in database
            $stmt = $pdo->prepare("SELECT * FROM users WHERE mobile = ?");
            $stmt->execute([$mobile]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($user) {
                echo json_encode([
                    "status" => "success",
                    "isNewUser" => false,
                    "user" => $user
                ]);
            } else {
                echo json_encode([
                    "status" => "success",
                    "isNewUser" => true
                ]);
            }
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'register':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $mobile = isset($data['mobile']) ? trim($data['mobile']) : '';
            $name = isset($data['name']) ? trim($data['name']) : '';
            $email = isset($data['email']) ? trim($data['email']) : null;
            $profile_image = isset($data['profile_image']) ? trim($data['profile_image']) : null;
            
            if (empty($mobile) || empty($name)) {
                echo json_encode(["status" => "error", "message" => "Mobile and Name are required"]);
                exit();
            }
            
            // Register or update user
            $stmt = $pdo->prepare("SELECT id FROM users WHERE mobile = ?");
            $stmt->execute([$mobile]);
            $existing = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($existing) {
                $stmt = $pdo->prepare("UPDATE users SET name = ?, email = ?, profile_image = ? WHERE mobile = ?");
                $stmt->execute([$name, $email, $profile_image, $mobile]);
                $userId = (int)$existing['id'];
            } else {
                $stmt = $pdo->prepare("INSERT INTO users (mobile, name, email, profile_image) VALUES (?, ?, ?, ?)");
                $stmt->execute([$mobile, $name, $email, $profile_image]);
                $userId = (int)$pdo->lastInsertId();
            }
            
            // Fetch newly updated/created user record
            $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$userId]);
            $user = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode([
                "status" => "success",
                "user" => $user
            ]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list':
        try {
            $stmt = $pdo->query("SELECT id, title, team1, team2, venue, start_time, status, winner, updated_at FROM matches ORDER BY updated_at DESC");
            $matches = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $matches]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'save':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            
            if (!$data) {
                echo json_encode(["status" => "error", "message" => "Invalid JSON payload"]);
                exit();
            }

            $title = isset($data['title']) ? $data['title'] : 'Match';
            $team1 = isset($data['teams'][0]) ? $data['teams'][0] : 'Team 1';
            $team2 = isset($data['teams'][1]) ? $data['teams'][1] : 'Team 2';
            $venue = isset($data['venue']) ? $data['venue'] : 'Venue';
            $startTime = isset($data['startTime']) ? $data['startTime'] : date('Y-m-d H:i:s');
            $matchUuid = isset($data['matchUuid']) ? $data['matchUuid'] : '';
            
            // Determine status and winner
            $status = 'running';
            $winner = null;
            $verdictFlag = isset($data['verdictFlag']) ? (int)$data['verdictFlag'] : 1;
            $verdict = isset($data['verdict']) ? $data['verdict'] : '';

            if ($verdictFlag == 4) {
                $status = 'completed';
                if (stripos($verdict, 'tied') !== false) {
                    $winner = 'tied';
                } else {
                    // Extract winner name from verdict string (e.g., "Bangladesh won by 2 runs")
                    $winPos = stripos($verdict, ' won');
                    if ($winPos !== false) {
                        $winner = trim(substr($verdict, 0, $winPos));
                    }
                }
            }

            // Check if match already exists by matchUuid
            $dbMatchId = 0;
            if (!empty($matchUuid)) {
                $stmt = $pdo->prepare("SELECT id FROM matches WHERE match_uuid = ?");
                $stmt->execute([$matchUuid]);
                $existing = $stmt->fetch(PDO::FETCH_ASSOC);
                if ($existing) {
                    $dbMatchId = (int)$existing['id'];
                }
            }

            if ($dbMatchId > 0) {
                // Update existing match
                $stmt = $pdo->prepare("UPDATE matches SET title = ?, team1 = ?, team2 = ?, venue = ?, start_time = ?, status = ?, winner = ?, match_data = ? WHERE id = ?");
                $stmt->execute([$title, $team1, $team2, $venue, $startTime, $status, $winner, $json, $dbMatchId]);
                
                echo json_encode(["status" => "success", "dbMatchId" => $dbMatchId, "message" => "Match updated successfully"]);
            } else {
                // Insert new match
                $stmt = $pdo->prepare("INSERT INTO matches (title, team1, team2, venue, start_time, status, winner, match_data, match_uuid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
                $stmt->execute([$title, $team1, $team2, $venue, $startTime, $status, $winner, $json, $matchUuid]);
                $newId = (int)$pdo->lastInsertId();
                
                // Update the match_data JSON to include this new ID
                $data['dbMatchId'] = $newId;
                $updatedJson = json_encode($data);
                $updateStmt = $pdo->prepare("UPDATE matches SET match_data = ? WHERE id = ?");
                $updateStmt->execute([$updatedJson, $newId]);

                echo json_encode(["status" => "success", "dbMatchId" => $newId, "message" => "Match created successfully", "updatedJson" => $updatedJson]);
            }
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'load':
        try {
            $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
            $stmt = $pdo->prepare("SELECT match_data FROM matches WHERE id = ?");
            $stmt->execute([$id]);
            $match = $stmt->fetch(PDO::FETCH_ASSOC);

            if ($match) {
                echo json_encode(["status" => "success", "data" => json_decode($match['match_data'], true)]);
            } else {
                echo json_encode(["status" => "error", "message" => "Match not found"]);
            }
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'delete':
        try {
            $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
            $stmt = $pdo->prepare("DELETE FROM matches WHERE id = ?");
            $stmt->execute([$id]);
            echo json_encode(["status" => "success", "message" => "Match deleted successfully"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'log_client_error':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            
            $user_id = isset($data['user_id']) && !empty($data['user_id']) ? (int)$data['user_id'] : null;
            $message = isset($data['message']) ? trim($data['message']) : 'Unknown JS Error';
            $source = isset($data['source']) ? trim($data['source']) : null;
            $lineno = isset($data['lineno']) ? (int)$data['lineno'] : null;
            $colno = isset($data['colno']) ? (int)$data['colno'] : null;
            $stack_trace = isset($data['stack_trace']) ? trim($data['stack_trace']) : null;
            
            $stmt = $pdo->prepare("INSERT INTO `errors` (user_id, message, source, lineno, colno, stack_trace, status) VALUES (?, ?, ?, ?, ?, ?, 'pending')");
            $stmt->execute([$user_id, $message, $source, $lineno, $colno, $stack_trace]);
            
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'get_player_profile':
        try {
            $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
            if ($id === 0) {
                $id = 1;
            }
            
            $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$id]);
            $player = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$player) {
                echo json_encode(["status" => "error", "message" => "Player not found"]);
                exit();
            }
            
            echo json_encode(["status" => "success", "player" => $player]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_player_profile':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = (int)$data['id'];
            $name = trim($data['name']);
            $mobile = trim($data['mobile']);
            $email = trim($data['email']);
            $dob = trim($data['dob']);
            $city = trim($data['city']);
            $state = trim($data['state']);
            
            $stmt = $pdo->prepare("UPDATE users SET name = ?, mobile = ?, email = ?, dob = ?, city = ?, state = ? WHERE id = ?");
            $stmt->execute([$name, $mobile, $email, $dob, $city, $state, $id]);
            
            $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$id]);
            $updated = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode(["status" => "success", "player" => $updated]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_player_cricket':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = (int)$data['id'];
            $batting_style = trim($data['batting_style']);
            $bowling_style = trim($data['bowling_style']);
            $cricket_role = trim($data['cricket_role']);
            $jersey_number = trim($data['jersey_number']);
            $favorite_shot = trim($data['favorite_shot']);
            
            $stmt = $pdo->prepare("UPDATE users SET batting_style = ?, bowling_style = ?, cricket_role = ?, jersey_number = ?, favorite_shot = ? WHERE id = ?");
            $stmt->execute([$batting_style, $bowling_style, $cricket_role, $jersey_number, $favorite_shot, $id]);
            
            $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$id]);
            $updated = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode(["status" => "success", "player" => $updated]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_player_media':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = (int)$data['id'];
            
            if (isset($data['profile_image'])) {
                $stmt = $pdo->prepare("UPDATE users SET profile_image = ? WHERE id = ?");
                $stmt->execute([trim($data['profile_image']), $id]);
            }
            if (isset($data['cover_image'])) {
                $stmt = $pdo->prepare("UPDATE users SET cover_image = ? WHERE id = ?");
                $stmt->execute([trim($data['cover_image']), $id]);
            }
            
            $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$id]);
            $updated = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode(["status" => "success", "player" => $updated]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_player_privacy':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = (int)$data['id'];
            $privacy_profile = trim($data['privacy_profile']);
            $privacy_stats = trim($data['privacy_stats']);
            
            $stmt = $pdo->prepare("UPDATE users SET privacy_profile = ?, privacy_stats = ? WHERE id = ?");
            $stmt->execute([$privacy_profile, $privacy_stats, $id]);
            
            $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
            $stmt->execute([$id]);
            $updated = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode(["status" => "success", "player" => $updated]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_leaderboard':
        try {
            $type = isset($_GET['type']) ? trim($_GET['type']) : 'runs';
            
            if ($type === 'runs') {
                $stmt = $pdo->query("SELECT id, name, profile_image, city, bat_runs AS value, (bat_runs/NULLIF(bat_innings - bat_notouts, 0)) AS avg FROM users WHERE status='active' ORDER BY bat_runs DESC LIMIT 10");
            } else if ($type === 'wickets') {
                $stmt = $pdo->query("SELECT id, name, profile_image, city, bowl_wickets AS value, (bowl_runs/NULLIF(bowl_wickets, 0)) AS avg FROM users WHERE status='active' ORDER BY bowl_wickets DESC LIMIT 10");
            } else if ($type === 'mvp') {
                $stmt = $pdo->query("SELECT id, name, profile_image, city, (bat_runs + bowl_wickets*25 + bat_notouts*10) AS value FROM users WHERE status='active' ORDER BY value DESC LIMIT 10");
            } else if ($type === 'sr') {
                $stmt = $pdo->query("SELECT id, name, profile_image, city, (bat_runs*100/NULLIF(bat_balls, 0)) AS value FROM users WHERE status='active' AND bat_runs > 100 ORDER BY value DESC LIMIT 10");
            } else if ($type === 'economy') {
                $stmt = $pdo->query("SELECT id, name, profile_image, city, (bowl_runs/NULLIF(bowl_balls/6, 0)) AS value FROM users WHERE status='active' AND bowl_balls > 60 ORDER BY value ASC LIMIT 10");
            } else {
                echo json_encode(["status" => "error", "message" => "Invalid leaderboard type"]);
                exit();
            }
            
            $leaderboard = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $leaderboard]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_all_players':
        try {
            $query = isset($_GET['q']) ? trim($_GET['q']) : '';
            if (empty($query)) {
                $stmt = $pdo->query("SELECT id, name, mobile, role, cricket_role, profile_image FROM users LIMIT 30");
            } else {
                $stmt = $pdo->prepare("SELECT id, name, mobile, role, cricket_role, profile_image FROM users WHERE name LIKE ? OR mobile LIKE ? OR id = ? LIMIT 30");
                $stmt->execute(["%$query%", "%$query%", (int)$query]);
            }
            $players = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $players]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'create_player_team':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $name = trim($data['name']);
            $captain = trim($data['captain']);
            $logo = !empty($data['logo']) ? trim($data['logo']) : 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80';
            
            $abbreviation = isset($data['abbreviation']) ? trim($data['abbreviation']) : '';
            $home_ground = isset($data['home_ground']) ? trim($data['home_ground']) : '';
            $color = isset($data['color']) ? trim($data['color']) : '#dc2626';
            
            $stmt = $pdo->prepare("INSERT INTO teams (name, abbreviation, home_ground, color, captain, logo, status) VALUES (?, ?, ?, ?, ?, ?, 'active')");
            $stmt->execute([$name, $abbreviation, $home_ground, $color, $captain, $logo]);
            
            echo json_encode(["status" => "success", "message" => "Team created successfully"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'add_player_manual':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $team_id = (int)$data['team_id'];
            $name = trim($data['name']);
            $role = trim($data['role']);
            
            $mockMobile = "MOCK" . rand(100000, 999999);
            
            $stmt = $pdo->prepare("INSERT INTO users (name, mobile, cricket_role, role, status) VALUES (?, ?, ?, 'user', 'active')");
            $stmt->execute([$name, $mockMobile, $role]);
            $player_id = (int)$pdo->lastInsertId();
            
            $stmt = $pdo->prepare("INSERT INTO team_players (team_id, player_id) VALUES (?, ?)");
            $stmt->execute([$team_id, $player_id]);
            
            echo json_encode(["status" => "success", "message" => "Manual player added successfully"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'get_team_squad':
        try {
            $team_id = isset($_GET['team_id']) ? (int)$_GET['team_id'] : 0;
            $stmt = $pdo->prepare("SELECT u.id, u.name, u.mobile, u.profile_image, tp.is_captain, tp.is_bench FROM team_players tp JOIN users u ON tp.player_id = u.id WHERE tp.team_id = ?");
            $stmt->execute([$team_id]);
            $squad = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $squad]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'add_team_player':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $team_id = (int)$data['team_id'];
            $player_id = (int)$data['player_id'];
            
            $stmt = $pdo->prepare("INSERT IGNORE INTO team_players (team_id, player_id) VALUES (?, ?)");
            $stmt->execute([$team_id, $player_id]);
            
            echo json_encode(["status" => "success", "message" => "Player added to squad"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'remove_team_player':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $team_id = (int)$data['team_id'];
            $player_id = (int)$data['player_id'];
            
            $stmt = $pdo->prepare("DELETE FROM team_players WHERE team_id = ? AND player_id = ?");
            $stmt->execute([$team_id, $player_id]);
            
            echo json_encode(["status" => "success", "message" => "Player removed from squad"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'toggle_team_captain':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $team_id = (int)$data['team_id'];
            $player_id = (int)$data['player_id'];
            $is_captain = (int)$data['is_captain'];
            
            if ($is_captain === 1) {
                $stmt = $pdo->prepare("UPDATE team_players SET is_captain = 0 WHERE team_id = ?");
                $stmt->execute([$team_id]);
            }
            
            $stmt = $pdo->prepare("UPDATE team_players SET is_captain = ? WHERE team_id = ? AND player_id = ?");
            $stmt->execute([$is_captain, $team_id, $player_id]);
            
            if ($is_captain === 1) {
                $stmt = $pdo->prepare("SELECT name FROM users WHERE id = ?");
                $stmt->execute([$player_id]);
                $playerName = $stmt->fetchColumn();
                if ($playerName) {
                    $stmt = $pdo->prepare("UPDATE teams SET captain = ? WHERE id = ?");
                    $stmt->execute([$playerName, $team_id]);
                }
            }
            
            echo json_encode(["status" => "success", "message" => "Captain status updated"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'toggle_team_bench':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $team_id = (int)$data['team_id'];
            $player_id = (int)$data['player_id'];
            $is_bench = (int)$data['is_bench'];
            
            $stmt = $pdo->prepare("UPDATE team_players SET is_bench = ? WHERE team_id = ? AND player_id = ?");
            $stmt->execute([$is_bench, $team_id, $player_id]);
            
            echo json_encode(["status" => "success", "message" => "Bench status updated"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_tournaments':
        try {
            $user_id = isset($_GET['user_id']) ? (int)$_GET['user_id'] : 0;
            $filter = isset($_GET['filter']) ? trim($_GET['filter']) : 'explore';
            
            if ($filter === 'my' && $user_id > 0) {
                $stmt = $pdo->prepare("SELECT DISTINCT t.* FROM tournaments t 
                    JOIN tournament_teams tt ON t.id = tt.tournament_id 
                    JOIN team_players tp ON tt.team_id = tp.team_id 
                    WHERE tp.player_id = ? AND t.status != 'pending_approval' 
                    ORDER BY t.start_date DESC");
                $stmt->execute([$user_id]);
            } else {
                $stmt = $pdo->query("SELECT * FROM tournaments WHERE status != 'pending_approval' ORDER BY start_date DESC");
            }
            
            $tournaments = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $tournaments]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'get_tournament_details':
        try {
            $id = isset($_GET['id']) ? (int)$_GET['id'] : 0;
            
            $stmt = $pdo->prepare("SELECT * FROM tournaments WHERE id = ?");
            $stmt->execute([$id]);
            $tournament = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$tournament) {
                echo json_encode(["status" => "error", "message" => "Tournament not found"]);
                exit();
            }
            
            $stmt = $pdo->prepare("SELECT t.* FROM teams t JOIN tournament_teams tt ON t.id = tt.team_id WHERE tt.tournament_id = ?");
            $stmt->execute([$id]);
            $teams = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $stmt = $pdo->prepare("SELECT * FROM matches WHERE tournament_id = ? ORDER BY start_time ASC");
            $stmt->execute([$id]);
            $fixtures = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $pointsTable = [];
            foreach ($teams as $team) {
                $pointsTable[$team['name']] = [
                    "team" => $team['name'],
                    "logo" => $team['logo'] ?: 'https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80',
                    "played" => 0,
                    "won" => 0,
                    "lost" => 0,
                    "tied" => 0,
                    "points" => 0,
                    "nrr" => 0.00
                ];
            }
            
            foreach ($fixtures as $match) {
                if ($match['status'] === 'completed') {
                    $t1 = $match['team1'];
                    $t2 = $match['team2'];
                    
                    if (!isset($pointsTable[$t1])) {
                        $pointsTable[$t1] = ["team" => $t1, "logo" => "https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80", "played" => 0, "won" => 0, "lost" => 0, "tied" => 0, "points" => 0, "nrr" => 0.00];
                    }
                    if (!isset($pointsTable[$t2])) {
                        $pointsTable[$t2] = ["team" => $t2, "logo" => "https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=80&h=80&q=80", "played" => 0, "won" => 0, "lost" => 0, "tied" => 0, "points" => 0, "nrr" => 0.00];
                    }
                    
                    $pointsTable[$t1]['played']++;
                    $pointsTable[$t2]['played']++;
                    
                    if ($match['winner'] === 'tied' || empty($match['winner'])) {
                        $pointsTable[$t1]['tied']++;
                        $pointsTable[$t2]['tied']++;
                        $pointsTable[$t1]['points'] += $tournament['tie_points'];
                        $pointsTable[$t2]['points'] += $tournament['tie_points'];
                    } else {
                        $winner = $match['winner'];
                        $loser = ($winner === $t1) ? $t2 : $t1;
                        
                        $pointsTable[$winner]['won']++;
                        $pointsTable[$winner]['points'] += $tournament['win_points'];
                        
                        $pointsTable[$loser]['lost']++;
                        $pointsTable[$loser]['points'] += $tournament['loss_points'];
                        
                        $pointsTable[$winner]['nrr'] += 0.35;
                        $pointsTable[$loser]['nrr'] -= 0.35;
                    }
                }
            }
            
            usort($pointsTable, function($a, $b) {
                if ($a['points'] != $b['points']) {
                    return $b['points'] - $a['points'];
                }
                return ($b['nrr'] > $a['nrr']) ? 1 : -1;
            });
            
            echo json_encode([
                "status" => "success",
                "tournament" => $tournament,
                "teams" => $teams,
                "fixtures" => $fixtures,
                "points_table" => $pointsTable
            ]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'create_tournament_client':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            
            $name = trim($data['name']);
            $type = trim($data['type']);
            $start_date = trim($data['start_date']);
            $end_date = trim($data['end_date']);
            $venue = trim($data['venue']);
            $description = isset($data['description']) ? trim($data['description']) : '';
            $format = trim($data['format']);
            $win_points = (int)$data['win_points'];
            $tie_points = (int)$data['tie_points'];
            $nr_points = (int)$data['nr_points'];
            $loss_points = (int)$data['loss_points'];
            $teams = $data['teams'];
            
            $stmt = $pdo->prepare("INSERT INTO tournaments (name, type, start_date, end_date, venue, description, format, win_points, tie_points, nr_points, loss_points, teams_count, status) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'live')");
            $stmt->execute([$name, $type, $start_date, $end_date, $venue, $description, $format, $win_points, $tie_points, $nr_points, $loss_points, count($teams)]);
            $tournament_id = (int)$pdo->lastInsertId();
            
            $stmtTeams = $pdo->prepare("INSERT INTO tournament_teams (tournament_id, team_id) VALUES (?, ?)");
            foreach ($teams as $team_id) {
                $stmtTeams->execute([$tournament_id, (int)$team_id]);
            }
            
            echo json_encode(["status" => "success", "message" => "Tournament created successfully!", "id" => $tournament_id]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'get_team_details':
        try {
            $team_id = isset($_GET['team_id']) ? (int)$_GET['team_id'] : 0;
            
            $stmt = $pdo->prepare("SELECT * FROM teams WHERE id = ?");
            $stmt->execute([$team_id]);
            $team = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$team) {
                echo json_encode(["status" => "error", "message" => "Team not found"]);
                exit();
            }
            
            $stmt = $pdo->prepare("SELECT COUNT(*) FROM team_players WHERE team_id = ?");
            $stmt->execute([$team_id]);
            $players_count = $stmt->fetchColumn();
            
            $team['players_count'] = $players_count;
            
            $stmt = $pdo->prepare("SELECT u.id, u.name, u.mobile, u.profile_image, u.cricket_role, u.batting_style, tp.is_captain, tp.is_bench FROM team_players tp JOIN users u ON tp.player_id = u.id WHERE tp.team_id = ?");
            $stmt->execute([$team_id]);
            $members = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode(["status" => "success", "team" => $team, "members" => $members]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    default:
        echo json_encode(["status" => "error", "message" => "Invalid action"]);
        break;
}
?>

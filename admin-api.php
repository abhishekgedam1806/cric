<?php
header("Content-Type: application/json");
require_once "db.php";

$action = isset($_GET['action']) ? $_GET['action'] : '';

// Helper to log administrative actions
function logAdminAction($pdo, $actionText) {
    try {
        $ip = $_SERVER['REMOTE_ADDR'];
        $stmt = $pdo->prepare("INSERT INTO `activity_logs` (user_id, action, ip_address) VALUES (?, ?, ?)");
        $stmt->execute([2, $actionText, $ip]);
    } catch (Exception $e) {
        // Ignore log errors to avoid blocking API
    }
}

switch ($action) {
    case 'dashboard_stats':
        try {
            // Count queries
            $usersCount = $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
            $teamsCount = $pdo->query("SELECT COUNT(*) FROM teams WHERE status='active'")->fetchColumn();
            $liveMatchesCount = $pdo->query("SELECT COUNT(*) FROM matches WHERE status='running'")->fetchColumn();
            $tournCount = $pdo->query("SELECT COUNT(*) FROM tournaments WHERE status!='pending_approval'")->fetchColumn();
            $matchesCount = $pdo->query("SELECT COUNT(*) FROM matches")->fetchColumn();
            $reportsCount = $pdo->query("SELECT COUNT(*) FROM reports WHERE status='pending'")->fetchColumn();

            // Fetch live matches
            $stmt = $pdo->query("SELECT id, title, team1, team2, status, match_data FROM matches WHERE status='running' LIMIT 4");
            $liveMatches = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Fetch recent activity logs
            $stmt = $pdo->query("SELECT action, created_at FROM activity_logs ORDER BY id DESC LIMIT 5");
            $activities = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Fetch tournaments list
            $stmt = $pdo->query("SELECT name, teams_count, matches_count, status FROM tournaments WHERE status!='pending_approval' ORDER BY id DESC LIMIT 4");
            $tournamentsList = $stmt->fetchAll(PDO::FETCH_ASSOC);

            // Fetch teams list
            $stmt = $pdo->query("SELECT name, matches_played, win_percentage FROM teams WHERE status='active' ORDER BY win_percentage DESC LIMIT 5");
            $teamsList = $stmt->fetchAll(PDO::FETCH_ASSOC);

            echo json_encode([
                "status" => "success",
                "stats" => [
                    "total_users" => $usersCount,
                    "total_teams" => $teamsCount,
                    "live_matches" => $liveMatchesCount,
                    "tournaments" => $tournCount,
                    "total_matches" => $matchesCount,
                    "reports" => $reportsCount
                ],
                "live_matches" => $liveMatches,
                "activities" => $activities,
                "tournaments_list" => $tournamentsList,
                "teams_list" => $teamsList
            ]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_users':
        try {
            $stmt = $pdo->query("SELECT id, name, mobile, email, profile_image, role, status FROM users ORDER BY id DESC");
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $users]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_user':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            
            if (isset($data['role'])) {
                $role = $data['role'];
                $stmt = $pdo->prepare("UPDATE users SET role = ? WHERE id = ?");
                $stmt->execute([$role, $id]);
                logAdminAction($pdo, "Updated role of User #$id to '$role'");
            }
            if (isset($data['status'])) {
                $status = $data['status'];
                $stmt = $pdo->prepare("UPDATE users SET status = ? WHERE id = ?");
                $stmt->execute([$status, $id]);
                logAdminAction($pdo, "Changed status of User #$id to '$status'");
            }
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_teams':
        try {
            $stmt = $pdo->query("SELECT id, name, captain, logo, matches_played, wins, win_percentage, is_verified FROM teams WHERE status='active' ORDER BY name ASC");
            $teams = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $teams]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_team':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            if (isset($data['is_verified'])) {
                $verified = (int)$data['is_verified'];
                $stmt = $pdo->prepare("UPDATE teams SET is_verified = ? WHERE id = ?");
                $stmt->execute([$verified, $id]);
                logAdminAction($pdo, ($verified == 1 ? "Verified" : "Unverified") . " Team #$id");
            }
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'delete_team':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $stmt = $pdo->prepare("DELETE FROM teams WHERE id = ?");
            $stmt->execute([$id]);
            logAdminAction($pdo, "Deleted Team #$id");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_matches':
        try {
            $stmt = $pdo->query("SELECT id, title, team1, team2, venue, status, winner, start_time FROM matches ORDER BY id DESC");
            $matches = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $matches]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_match':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            if (isset($data['status'])) {
                $status = $data['status'];
                $stmt = $pdo->prepare("UPDATE matches SET status = ? WHERE id = ?");
                $stmt->execute([$status, $id]);
                logAdminAction($pdo, "Force cancelled Match #$id");
            }
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_tournaments':
        try {
            $stmt = $pdo->query("SELECT id, name, teams_count, matches_count, status FROM tournaments WHERE status!='pending_approval' ORDER BY id DESC");
            $tournaments = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $tournaments]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'create_tournament':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $name = $data['name'];
            $teams_count = isset($data['teams_count']) ? (int)$data['teams_count'] : 8;
            $matches_count = $teams_count * 2 - 2; // Mock fixtures count
            
            $stmt = $pdo->prepare("INSERT INTO tournaments (name, teams_count, matches_count, status) VALUES (?, ?, ?, 'pending_approval')");
            $stmt->execute([$name, $teams_count, $matches_count]);
            logAdminAction($pdo, "Created new tournament '$name' (pending approval)");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_tournament':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $status = $data['status'];
            
            $stmt = $pdo->prepare("UPDATE tournaments SET status = ? WHERE id = ?");
            $stmt->execute([$status, $id]);
            logAdminAction($pdo, "Changed status of Tournament #$id to '$status'");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_venues':
        try {
            $stmt = $pdo->query("SELECT id, name, location, status FROM venues ORDER BY name ASC");
            $venues = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $venues]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'create_venue':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $name = $data['name'];
            $location = isset($data['location']) ? $data['location'] : '';
            
            $stmt = $pdo->prepare("INSERT INTO venues (name, location, status) VALUES (?, ?, 'active')");
            $stmt->execute([$name, $location]);
            logAdminAction($pdo, "Created new Venue '$name'");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'delete_venue':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            
            $stmt = $pdo->prepare("DELETE FROM venues WHERE id = ?");
            $stmt->execute([$id]);
            logAdminAction($pdo, "Deleted Venue #$id");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_announcements':
        try {
            $stmt = $pdo->query("SELECT id, title, content, target_role, status FROM announcements ORDER BY id DESC");
            $ann = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $ann]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'create_announcement':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $title = $data['title'];
            $content = $data['content'];
            $role = isset($data['target_role']) ? $data['target_role'] : 'all';
            
            $stmt = $pdo->prepare("INSERT INTO announcements (title, content, target_role, status) VALUES (?, ?, ?, 'active')");
            $stmt->execute([$title, $content, $role]);
            logAdminAction($pdo, "Created announcement: '$title'");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_banners':
        try {
            // Seed a default banner if empty
            $count = $pdo->query("SELECT COUNT(*) FROM banners")->fetchColumn();
            if ($count == 0) {
                $pdo->exec("INSERT INTO banners (image_url, link, status) VALUES 
                    ('https://images.unsplash.com/photo-1540747737956-37872404f802?auto=format&fit=crop&w=1200&h=300&q=80', '#', 'active')");
            }
            $stmt = $pdo->query("SELECT id, image_url, link, status FROM banners ORDER BY id DESC");
            $banners = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $banners]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'create_banner':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $image_url = $data['image_url'];
            $link = isset($data['link']) ? $data['link'] : '';
            
            $stmt = $pdo->prepare("INSERT INTO banners (image_url, link, status) VALUES (?, ?, 'active')");
            $stmt->execute([$image_url, $link]);
            logAdminAction($pdo, "Created marketing banner image URL: '" . substr($image_url, 0, 30) . "...'");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'delete_banner':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            
            $stmt = $pdo->prepare("DELETE FROM banners WHERE id = ?");
            $stmt->execute([$id]);
            logAdminAction($pdo, "Deleted marketing banner #$id");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_reports':
        try {
            $stmt = $pdo->query("SELECT id, type, item_id, description, reported_by, status, created_at FROM reports ORDER BY id DESC");
            $reports = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Enrich reports with details about the reported target item
            foreach ($reports as &$r) {
                $r['target_name'] = null;
                $r['target_details'] = null;
                if ($r['item_id']) {
                    if ($r['type'] === 'abuse') {
                        // Team report
                        $tStmt = $pdo->prepare("SELECT id, name, captain, logo, matches_played, wins, win_percentage, is_verified, status FROM teams WHERE id = ?");
                        $tStmt->execute([$r['item_id']]);
                        $team = $tStmt->fetch(PDO::FETCH_ASSOC);
                        if ($team) {
                            $r['target_name'] = $team['name'];
                            $r['target_details'] = $team;
                        }
                    } else if ($r['type'] === 'fake') {
                        // User report
                        $uStmt = $pdo->prepare("SELECT id, name, mobile, email, profile_image, role, status FROM users WHERE id = ?");
                        $uStmt->execute([$r['item_id']]);
                        $user = $uStmt->fetch(PDO::FETCH_ASSOC);
                        if ($user) {
                            $r['target_name'] = $user['name'];
                            $r['target_details'] = $user;
                        }
                    } else if ($r['type'] === 'score_error') {
                        // Match report
                        $mStmt = $pdo->prepare("SELECT id, title, team1, team2, venue, status, winner, start_time FROM matches WHERE id = ?");
                        $mStmt->execute([$r['item_id']]);
                        $match = $mStmt->fetch(PDO::FETCH_ASSOC);
                        if ($match) {
                            $r['target_name'] = $match['title'] . " (" . $match['team1'] . " vs " . $match['team2'] . ")";
                            $r['target_details'] = $match;
                        }
                    }
                }
            }
            echo json_encode(["status" => "success", "data" => $reports]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'update_report':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $status = $data['status'];
            
            $stmt = $pdo->prepare("UPDATE reports SET status = ? WHERE id = ?");
            $stmt->execute([$status, $id]);
            logAdminAction($pdo, "Moderated Report #$id to '$status'");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_settings':
        try {
            $stmt = $pdo->query("SELECT setting_key, setting_value FROM system_settings");
            $settings = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $settings]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'save_settings':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            foreach ($data['settings'] as $item) {
                $stmt = $pdo->prepare("INSERT INTO system_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?");
                $stmt->execute([$item['key'], $item['val'], $item['val']]);
            }
            logAdminAction($pdo, "Updated platform operating cricket parameters");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_logs':
        try {
            $stmt = $pdo->query("SELECT id, created_at, action, ip_address FROM activity_logs ORDER BY id DESC LIMIT 50");
            $logs = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $logs]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'broadcast':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $type = $data['type']; // 'sms' or 'email'
            $msg = $data['message'];
            logAdminAction($pdo, "Broadcasted $type alert: '" . substr($msg, 0, 30) . "...'");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_pending_approvals':
        try {
            $teams = $pdo->query("SELECT * FROM teams WHERE status='pending_approval' ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
            $tournaments = $pdo->query("SELECT * FROM tournaments WHERE status='pending_approval' ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode([
                "status" => "success",
                "teams" => $teams,
                "tournaments" => $tournaments
            ]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'approve_item':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $type = isset($data['type']) ? $data['type'] : ''; // 'team' or 'tournament'
            
            if ($type === 'team') {
                $stmt = $pdo->prepare("UPDATE teams SET status = 'active' WHERE id = ?");
                $stmt->execute([$id]);
                logAdminAction($pdo, "Approved Team #$id");
            } else if ($type === 'tournament') {
                $stmt = $pdo->prepare("UPDATE tournaments SET status = 'upcoming' WHERE id = ?");
                $stmt->execute([$id]);
                logAdminAction($pdo, "Approved Tournament #$id");
            } else {
                echo json_encode(["status" => "error", "message" => "Invalid approval type"]);
                exit();
            }
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'reject_item':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $type = isset($data['type']) ? $data['type'] : ''; // 'team' or 'tournament'
            
            if ($type === 'team') {
                $stmt = $pdo->prepare("DELETE FROM teams WHERE id = ?");
                $stmt->execute([$id]);
                logAdminAction($pdo, "Rejected and deleted Team #$id");
            } else if ($type === 'tournament') {
                $stmt = $pdo->prepare("DELETE FROM tournaments WHERE id = ?");
                $stmt->execute([$id]);
                logAdminAction($pdo, "Rejected and deleted Tournament #$id");
            } else {
                echo json_encode(["status" => "error", "message" => "Invalid rejection type"]);
                exit();
            }
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'list_errors':
        try {
            $stmt = $pdo->query("SELECT * FROM errors WHERE status='pending' ORDER BY id DESC");
            $errors = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo json_encode(["status" => "success", "data" => $errors]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'resolve_error':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            
            $stmt = $pdo->prepare("UPDATE errors SET status = 'resolved' WHERE id = ?");
            $stmt->execute([$id]);
            logAdminAction($pdo, "Resolved error log #$id");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'edit_user_full':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $name = trim($data['name']);
            $mobile = trim($data['mobile']);
            $email = !empty($data['email']) ? trim($data['email']) : null;
            $role = trim($data['role']);
            $status = trim($data['status']);
            
            $stmt = $pdo->prepare("UPDATE users SET name = ?, mobile = ?, email = ?, role = ?, status = ? WHERE id = ?");
            $stmt->execute([$name, $mobile, $email, $role, $status, $id]);
            logAdminAction($pdo, "Edited details of User #$id ($name)");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'delete_user':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            
            $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
            $stmt->execute([$id]);
            logAdminAction($pdo, "Deleted User #$id");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'edit_team':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $name = trim($data['name']);
            $captain = trim($data['captain']);
            $logo = !empty($data['logo']) ? trim($data['logo']) : null;
            $matches_played = (int)$data['matches_played'];
            $wins = (int)$data['wins'];
            $win_percentage = (float)$data['win_percentage'];
            
            $stmt = $pdo->prepare("UPDATE teams SET name = ?, captain = ?, logo = ?, matches_played = ?, wins = ?, win_percentage = ? WHERE id = ?");
            $stmt->execute([$name, $captain, $logo, $matches_played, $wins, $win_percentage, $id]);
            logAdminAction($pdo, "Edited details of Team #$id ($name)");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'edit_match_full':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $title = trim($data['title']);
            $team1 = trim($data['team1']);
            $team2 = trim($data['team2']);
            $venue = trim($data['venue']);
            $status = trim($data['status']);
            $winner = !empty($data['winner']) ? trim($data['winner']) : null;
            $start_time = trim($data['start_time']);
            
            // Fetch existing match data and update its fields too to avoid inconsistencies
            $stmt = $pdo->prepare("SELECT match_data FROM matches WHERE id = ?");
            $stmt->execute([$id]);
            $existing = $stmt->fetch(PDO::FETCH_ASSOC);
            $matchDataJson = $existing ? $existing['match_data'] : '';
            
            if (!empty($matchDataJson)) {
                $matchData = json_decode($matchDataJson, true);
                $matchData['title'] = $title;
                $matchData['teams'] = [$team1, $team2];
                $matchData['venue'] = $venue;
                $matchData['startTime'] = $start_time;
                $matchData['verdict'] = $winner ? "$winner won" : "";
                $matchDataJson = json_encode($matchData);
            }
            
            $stmt = $pdo->prepare("UPDATE matches SET title = ?, team1 = ?, team2 = ?, venue = ?, status = ?, winner = ?, start_time = ?, match_data = ? WHERE id = ?");
            $stmt->execute([$title, $team1, $team2, $venue, $status, $winner, $start_time, $matchDataJson, $id]);
            
            logAdminAction($pdo, "Edited details of Match #$id ($title)");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'delete_match':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            
            $stmt = $pdo->prepare("DELETE FROM matches WHERE id = ?");
            $stmt->execute([$id]);
            logAdminAction($pdo, "Deleted Match #$id");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'edit_tournament':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $name = trim($data['name']);
            $teams_count = (int)$data['teams_count'];
            $matches_count = (int)$data['matches_count'];
            $status = trim($data['status']);
            
            $stmt = $pdo->prepare("UPDATE tournaments SET name = ?, teams_count = ?, matches_count = ?, status = ? WHERE id = ?");
            $stmt->execute([$name, $teams_count, $matches_count, $status, $id]);
            logAdminAction($pdo, "Edited details of Tournament #$id ($name)");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'delete_tournament':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            
            $stmt = $pdo->prepare("DELETE FROM tournaments WHERE id = ?");
            $stmt->execute([$id]);
            logAdminAction($pdo, "Deleted Tournament #$id");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    case 'edit_venue':
        try {
            $json = file_get_contents("php://input");
            $data = json_decode($json, true);
            $id = isset($data['id']) ? (int)$data['id'] : 0;
            $name = trim($data['name']);
            $location = trim($data['location']);
            $status = trim($data['status']);
            
            $stmt = $pdo->prepare("UPDATE venues SET name = ?, location = ?, status = ? WHERE id = ?");
            $stmt->execute([$name, $location, $status, $id]);
            logAdminAction($pdo, "Edited details of Venue #$id ($name)");
            echo json_encode(["status" => "success"]);
        } catch (PDOException $e) {
            echo json_encode(["status" => "error", "message" => $e->getMessage()]);
        }
        break;

    default:
        echo json_encode(["status" => "error", "message" => "Invalid admin API action"]);
        break;
}
?>

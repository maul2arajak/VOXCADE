<?php
require_once '../config/db.php';
header('Content-Type: application/json; charset=utf-8');

function fetch_game_leaderboard(PDO $pdo, int $gameId): array {
    $stmt = $pdo->prepare("
        SELECT
            s.player_name AS username,
            MAX(u.avatar_path) AS avatar_path,
            MAX(s.high_score) AS score,
            DATE_FORMAT(MAX(s.achieved_at), '%d/%m %H:%i') AS played_at
        FROM arcade_scores s
        LEFT JOIN users u ON (s.user_id = u.user_id OR s.player_name = u.username)
        WHERE s.game_id = ?
        GROUP BY s.player_name
        ORDER BY score DESC, MAX(s.achieved_at) ASC
        LIMIT 10
    ");
    $stmt->execute([$gameId]);
    $rows = $stmt->fetchAll();

    foreach ($rows as &$r) {
        $r['avatar'] = resolve_user_avatar($r['avatar_path'] ?? null, (string)$r['username']);
        unset($r['avatar_path']);
    }
    return $rows;
}

$actor = current_actor($pdo);
session_write_close();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input');
    $payload = json_decode($raw, true);
    if (!is_array($payload)) {
        http_response_code(400);
        echo json_encode(['ok' => false]);
        exit;
    }

    $gameId = max(1, (int)($payload['game_id'] ?? 1));
    $score  = max(0, (int)($payload['score'] ?? 0));
    $device = trim((string)($payload['input_mode'] ?? 'Voxcade Controller')) ?: 'Voxcade Controller';

    $userId = null;
    $playerName = trim((string)($payload['username'] ?? 'Tamu'));
    if ($actor && $actor['role'] === 'player') {
        $userId = (int)$actor['id'];
        $playerName = $actor['name'];
    } elseif ($playerName === '') {
        $playerName = 'Tamu';
    }

    if ($score > 0) {
        $ins = $pdo->prepare("
            INSERT INTO arcade_scores (user_id, game_id, player_name, high_score, input_device)
            VALUES (?, ?, ?, ?, ?)
        ");
        $ins->execute([$userId, $gameId, substr($playerName, 0, 50), $score, substr($device, 0, 40)]);
    }

    echo json_encode([
        'ok' => true,
        'leaderboard' => fetch_game_leaderboard($pdo, $gameId),
    ]);
    exit;
}

$gameId = max(1, (int)($_GET['game_id'] ?? 1));
if (isset($_GET['title']) && trim($_GET['title']) !== '' && !isset($_GET['game_id'])) {
    $fStmt = $pdo->prepare("SELECT game_id FROM games WHERE title = ? LIMIT 1");
    $fStmt->execute([trim($_GET['title'])]);
    $foundId = (int)$fStmt->fetchColumn();
    if ($foundId > 0) $gameId = $foundId;
}

echo json_encode([
    'ok' => true,
    'leaderboard' => fetch_game_leaderboard($pdo, $gameId),
]);

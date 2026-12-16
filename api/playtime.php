<?php
require_once '../config/db.php';
header('Content-Type: application/json');

$actor = current_actor($pdo);
if (!$actor || $actor['role'] !== 'player') {
    http_response_code(401);
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$payload = json_decode(file_get_contents('php://input'), true);
if (!is_array($payload) || !verify_csrf($payload['csrf_token'] ?? '')) {
    session_write_close();
    http_response_code(403);
    echo json_encode(['success' => false, 'message' => 'CSRF token tidak valid']);
    exit;
}
session_write_close();

$gameId = (int)($payload['game_id'] ?? 0);
$minutes = max(1, min(60, (int)($payload['minutes'] ?? 1)));

$upd = $pdo->prepare("
    UPDATE libraries
    SET total_playtime_mins = total_playtime_mins + ?
    WHERE user_id = ? AND game_id = ?
");
$upd->execute([$minutes, $actor['id'], $gameId]);

$sel = $pdo->prepare("SELECT total_playtime_mins FROM libraries WHERE user_id = ? AND game_id = ?");
$sel->execute([$actor['id'], $gameId]);
$total = (int)$sel->fetchColumn();

echo json_encode(['success' => true, 'total_playtime_mins' => $total]);

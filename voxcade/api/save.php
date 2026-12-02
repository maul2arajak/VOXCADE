<?php
require_once '../config/db.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['success' => false, 'message' => 'Unauthorized']);
    exit;
}

$user = check_user_active($pdo);
$data = json_decode(file_get_contents('php://input'), true);

if (isset($data['game_id'], $data['state'])) {
    $user_id = (int)$_SESSION['user_id'];
    $game_id = (int)$data['game_id'];
    $score   = isset($data['state']['score']) ? (int)$data['state']['score'] : 0;
    $save_data = json_encode($data['state']);

    try {
        $stmt = $pdo->prepare("
            INSERT INTO saves (user_id, game_id, high_score, save_data, updated_at) 
            VALUES (?, ?, ?, ?, NOW())
            ON DUPLICATE KEY UPDATE 
                high_score = GREATEST(high_score, VALUES(high_score)),
                save_data = VALUES(save_data), 
                updated_at = NOW()
        ");
        $stmt->execute([$user_id, $game_id, $score, $save_data]);

        // Tambah playtime 1 menit setiap auto-save
        $pt = $pdo->prepare("UPDATE library SET playtime_minutes = playtime_minutes + 1 WHERE user_id = ? AND game_id = ?");
        $pt->execute([$user_id, $game_id]);

        echo json_encode(['success' => true, 'high_score' => $score]);
    } catch (PDOException $e) {
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
} else {
    echo json_encode(['success' => false, 'message' => 'Payload tidak lengkap']);
}
?>

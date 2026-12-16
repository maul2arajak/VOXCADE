<?php
/**
 * Router Pintar Arcade VOXCADE
 * - Belum login  : wajib masuk sebagai Player terlebih dahulu.
 * - Sudah login  : otomatis melanjutkan game terakhir yang dimainkan di Arcade (play.php?id=...),
 *                  atau diarahkan ke Koleksi (library.php) jika belum pernah memilih game.
 */
require_once 'config/db.php';

$player = require_role($pdo, 'player');
$lastGameId = (int)($_SESSION['last_played_game_id'] ?? ($player['last_played_game_id'] ?? 0));

if ($lastGameId > 0) {
    header("Location: play.php?id={$lastGameId}");
    exit;
}

set_flash('info', 'Pilih game di Koleksi terlebih dahulu untuk mulai bermain di Arcade.');
header('Location: library.php');
exit;

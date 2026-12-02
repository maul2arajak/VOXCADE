<?php
require_once '../config/db.php';

if (!isset($_SESSION['user_id'])) {
    header("Location: index.php");
    exit;
}

$currentUser = check_user_active($pdo);
$user_id = (int)$_SESSION['user_id'];
$flash = "";

// Top-Up Simulasi Koin Arcade Gratis
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['topup_coin'])) {
    if (verify_csrf($_POST['csrf_token'] ?? '')) {
        $pdo->prepare("UPDATE users SET saldo = saldo + 1000 WHERE id = ?")->execute([$user_id]);
        $pdo->prepare("INSERT INTO transactions (user_id, type, amount, description) VALUES (?, 'topup', 1000, 'Top-Up Arcade Coin Gratis')")->execute([$user_id]);
        $currentUser = check_user_active($pdo);
        $flash = "Berhasil Top-Up +1.000 Arcade Coin ke akunmu!";
    }
}

// Beli / Klaim Game ke Library
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['buy_game_id'])) {
    if (verify_csrf($_POST['csrf_token'] ?? '')) {
        $gid = (int)$_POST['buy_game_id'];
        $gStmt = $pdo->prepare("SELECT * FROM games WHERE id = ?");
        $gStmt->execute([$gid]);
        $gameItem = $gStmt->fetch();

        if ($gameItem) {
            $chk = $pdo->prepare("SELECT id FROM library WHERE user_id = ? AND game_id = ?");
            $chk->execute([$user_id, $gid]);
            if (!$chk->fetch()) {
                if ($currentUser['saldo'] >= $gameItem['price']) {
                    $pdo->prepare("UPDATE users SET saldo = saldo - ? WHERE id = ?")->execute([$gameItem['price'], $user_id]);
                    $pdo->prepare("INSERT INTO library (user_id, game_id) VALUES (?, ?)")->execute([$user_id, $gid]);
                    $pdo->prepare("INSERT INTO transactions (user_id, game_id, type, amount, description) VALUES (?, ?, 'purchase', ?, ?)")
                        ->execute([$user_id, $gid, $gameItem['price'], 'Klaim/Beli Game: ' . $gameItem['title']]);
                    $currentUser = check_user_active($pdo);
                    $flash = "Game '" . $gameItem['title'] . "' berhasil ditambahkan ke Library!";
                } else {
                    $flash = "Saldo Arcade Coin tidak cukup! Klik tombol + Top Up Koin terlebih dahulu.";
                }
            }
        }
    }
}

// Pencarian & Filter Genre
$search = trim($_GET['q'] ?? '');
$genreFilter = trim($_GET['genre'] ?? '');

$sql = "SELECT g.*, COALESCE(AVG(r.rating), 5.0) as avg_rating, COUNT(r.id) as review_count 
        FROM games g LEFT JOIN reviews r ON r.game_id = g.id WHERE 1=1";
$params = [];
if ($search !== '') {
    $sql .= " AND (g.title LIKE ? OR g.description LIKE ?)";
    $params[] = "%$search%";
    $params[] = "%$search%";
}
if ($genreFilter !== '') {
    $sql .= " AND g.genre = ?";
    $params[] = $genreFilter;
}
$sql .= " GROUP BY g.id ORDER BY g.id ASC";
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$games = $stmt->fetchAll();

// Game yang sudah dimiliki
$libStmt = $pdo->prepare("SELECT game_id, playtime_minutes FROM library WHERE user_id = ?");
$libStmt->execute([$user_id]);
$ownedMap = [];
foreach ($libStmt->fetchAll() as $row) {
    $ownedMap[$row['game_id']] = $row['playtime_minutes'];
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VOXCADE Store & Library</title>
    <link rel="icon" type="image/png" href="../assets/img/favicon.png">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="../assets/css/voxcade.css" rel="stylesheet">
</head>
<body>
    <!-- Navbar -->
    <nav class="navbar navbar-expand-lg navbar-dark navbar-vox px-4 py-3 sticky-top">
        <a class="navbar-brand" href="dashboard.php">
            <img src="../assets/img/logo.png" alt="VOXCADE" height="48">
        </a>
        <div class="ms-auto d-flex flex-wrap align-items-center gap-2">
            <div class="px-3 py-1 rounded fw-bold" style="background:#17152B; border:2px solid var(--gold); color:var(--gold);">
                🪙 <?= number_format($currentUser['saldo']) ?> COIN
            </div>
            <form method="POST" class="d-inline">
                <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                <button type="submit" name="topup_coin" class="btn btn-sm btn-cyan">+ Top Up 1000 Coin</button>
            </form>
            <span class="px-3 py-1 rounded text-white" style="background: var(--arcade-purple);">
                👾 <?= htmlspecialchars($currentUser['username']) ?>
            </span>
            <?php if($currentUser['role'] === 'admin'): ?>
                <a href="../admin/users.php" class="btn btn-sm btn-pink">⚙️ Admin Panel</a>
            <?php endif; ?>
            <a href="logout.php" class="btn btn-sm btn-outline-info">Logout</a>
        </div>
    </nav>

    <div class="container py-4">
        <?php if($flash): ?>
            <div class="alert alert-info border-0 shadow-sm fw-bold"><?= htmlspecialchars($flash) ?></div>
        <?php endif; ?>

        <!-- Hero Banner -->
        <div class="mb-4 rounded-4 overflow-hidden shadow-lg" style="border: 3px solid var(--arcade-purple);">
            <img src="../assets/img/hero-banner.png" alt="VOXCADE Banner" class="img-fluid w-100">
        </div>

        <!-- Search & Filter Bar -->
        <form method="GET" class="row g-2 mb-4 align-items-center">
            <div class="col-md-6">
                <input type="text" name="q" value="<?= htmlspecialchars($search) ?>" class="form-control form-control-vox" placeholder="🔍 Cari judul game pixel atau deskripsi...">
            </div>
            <div class="col-md-3">
                <select name="genre" class="form-select form-control-vox">
                    <option value="">Semua Genre</option>
                    <option value="Platformer" <?= $genreFilter==='Platformer'?'selected':'' ?>>Platformer</option>
                    <option value="Arcade" <?= $genreFilter==='Arcade'?'selected':'' ?>>Arcade</option>
                    <option value="Shooter" <?= $genreFilter==='Shooter'?'selected':'' ?>>Shooter</option>
                </select>
            </div>
            <div class="col-md-3 d-flex gap-2">
                <button type="submit" class="btn btn-purple w-100">Filter Katalog</button>
                <a href="dashboard.php" class="btn btn-outline-secondary text-light">Reset</a>
            </div>
        </form>

        <!-- Katalog Game -->
        <div class="d-flex justify-content-between align-items-center mb-3">
            <h4 class="pixel-font mb-0" style="color: var(--crt-cyan); font-size: 16px;">ARCADE STORE & LIBRARY</h4>
            <span class="badge bg-success px-3 py-2">🎮 ESP32 4-Button BLE & USB Ready</span>
        </div>

        <div class="row g-4 mb-5">
            <?php foreach($games as $g): ?>
            <?php $owned = isset($ownedMap[$g['id']]); ?>
            <div class="col-md-4">
                <div class="card-vox h-100 d-flex flex-column">
                    <img src="<?= htmlspecialchars($g['cover']) ?>" alt="<?= htmlspecialchars($g['title']) ?>" class="img-fluid w-100" style="height: 205px; object-fit: cover; border-bottom: 2px solid var(--arcade-purple);">
                    <div class="p-4 d-flex flex-column flex-grow-1">
                        <div class="d-flex justify-content-between align-items-start mb-2">
                            <h5 class="fw-bold text-white mb-0"><?= htmlspecialchars($g['title']) ?></h5>
                            <span class="badge" style="background: var(--arcade-purple);"><?= htmlspecialchars($g['genre']) ?></span>
                        </div>
                        <div class="small mb-2" style="color: var(--gold);">
                            ★ <?= number_format($g['avg_rating'], 1) ?>/5.0 (<?= $g['review_count'] ?> Ulasan)
                            <?php if($owned): ?>
                                • <span style="color: var(--crt-cyan);">⏱️ <?= $ownedMap[$g['id']] ?> mnt dimainkan</span>
                            <?php endif; ?>
                        </div>
                        <p class="text-secondary small mb-4"><?= htmlspecialchars($g['description']) ?></p>

                        <div class="mt-auto">
                            <?php if($owned): ?>
                                <a href="play.php?id=<?= $g['id'] ?>" class="btn btn-cyan w-100 py-2 pixel-font" style="font-size: 11px;">▶ MAIN SEKARANG</a>
                            <?php else: ?>
                                <form method="POST">
                                    <input type="hidden" name="csrf_token" value="<?= csrf_token() ?>">
                                    <input type="hidden" name="buy_game_id" value="<?= $g['id'] ?>">
                                    <button type="submit" class="btn btn-pink w-100 py-2 pixel-font" style="font-size: 11px;">
                                        <?= $g['price'] == 0 ? '+ KLAIM GRATIS' : '🪙 BELI (' . $g['price'] . ' COIN)' ?>
                                    </button>
                                </form>
                            <?php endif; ?>
                        </div>
                    </div>
                </div>
            </div>
            <?php endforeach; ?>
        </div>

        <!-- Identitas Visual & Filosofi VOXCADE (Sesuai Konsep Brand User) -->
        <div class="card-vox p-4 mb-4">
            <div class="row align-items-center mb-4">
                <div class="col-lg-8">
                    <h5 class="pixel-font mb-2" style="color: var(--crt-cyan); font-size: 14px;">VOXCADE — WHERE RETRO LIVES FOREVER</h5>
                    <p class="text-secondary mb-2 small">
                        VOXCADE lahir dari semangat era 1990-an, ketika mesin arcade, konsol klasik, dan permainan pixel menjadi bagian dari budaya gaming. Kami percaya bahwa game bukan hanya tentang grafik yang realistis, tetapi juga tentang kreativitas, pengalaman, dan kenangan.
                    </p>
                </div>
                <div class="col-lg-4 text-lg-end">
                    <span class="badge px-3 py-2" style="background:#17152B; border:1px solid var(--neon-pink); color:var(--neon-pink);">
                        Midnight #17152B • Purple #7652D6 • Cyan #36D6D0 • Pink #FF5C9A
                    </span>
                </div>
            </div>
            <div class="row g-3">
                <div class="col-md-3 col-6 d-flex align-items-center gap-3">
                    <img src="../assets/img/icon-crt.png" width="64" height="64" class="rounded" alt="CRT">
                    <div>
                        <div class="fw-bold" style="color: var(--neon-pink);">CRT Monitor</div>
                        <div class="small text-secondary">Simbol era layar tabung klasik.</div>
                    </div>
                </div>
                <div class="col-md-3 col-6 d-flex align-items-center gap-3">
                    <img src="../assets/img/icon-joystick.png" width="64" height="64" class="rounded" alt="Joystick">
                    <div>
                        <div class="fw-bold" style="color: var(--crt-cyan);">Arcade Joystick</div>
                        <div class="small text-secondary">Kebebasan bermain & ESP32.</div>
                    </div>
                </div>
                <div class="col-md-3 col-6 d-flex align-items-center gap-3">
                    <img src="../assets/img/icon-cartridge.png" width="64" height="64" class="rounded" alt="Cartridge">
                    <div>
                        <div class="fw-bold" style="color: var(--gold);">Game Cartridge</div>
                        <div class="small text-secondary">Koleksi game pixel klasik.</div>
                    </div>
                </div>
                <div class="col-md-3 col-6 d-flex align-items-center gap-3">
                    <img src="../assets/img/icon-coin.png" width="64" height="64" class="rounded" alt="Coin">
                    <div>
                        <div class="fw-bold" style="color: var(--neon-pink);">Arcade Coin</div>
                        <div class="small text-secondary">Pengalaman mesin arcade.</div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</body>
</html>

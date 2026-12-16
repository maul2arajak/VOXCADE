<?php
require_once 'config/db.php';
$player = require_role($pdo, 'player');

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        set_flash('error', 'Sesi tidak valid, coba lagi.');
        header('Location: profile.php');
        exit;
    }

    $act = $_POST['action'];

    if ($act === 'topup') {
        $amount = (int)($_POST['amount'] ?? 0);
        if ($amount < 100 || $amount > 100000) {
            set_flash('error', 'Nominal isi ulang antara 100 hingga 100.000 Dingdong.');
            header('Location: profile.php');
            exit;
        }

        $newBalance = (int)$player['coin_balance'] + $amount;
        $newTier = calculate_vip_tier($newBalance);

        $pdo->beginTransaction();
        try {
            $pdo->prepare("
                UPDATE user_wallets
                SET coin_balance = ?, vip_tier = ?, last_topup_at = NOW()
                WHERE user_id = ?
            ")->execute([$newBalance, $newTier, $player['id']]);

            if (!empty($player['wallet_id'])) {
                $pdo->prepare("
                    INSERT INTO wallet_topups (wallet_id, user_id, dingdong_amount, payment_channel)
                    VALUES (?, ?, ?, 'Terminal Dingdong')
                ")->execute([(int)$player['wallet_id'], (int)$player['id'], $amount]);
            }
            $pdo->commit();
        } catch (Throwable $txErr) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $txErr;
        }

        set_flash('success', "+{$amount} Dingdong berhasil ditambahkan.");
        header('Location: profile.php');
        exit;
    }

    if ($act === 'select_preset_avatar') {
        $idx = max(1, min(6, (int)($_POST['preset_id'] ?? 1)));
        $presetPath = "assets/img/avatars/avatar-{$idx}.svg";
        $pdo->prepare("UPDATE users SET avatar_path = ? WHERE user_id = ?")
            ->execute([$presetPath, $player['id']]);
        set_flash('success', 'Foto profil diperbarui.');
        header('Location: profile.php');
        exit;
    }

    if ($act === 'upload_avatar') {
        if (empty($_FILES['avatar_file']['tmp_name']) || $_FILES['avatar_file']['error'] !== UPLOAD_ERR_OK) {
            set_flash('error', 'Pilih file gambar terlebih dahulu.');
            header('Location: profile.php');
            exit;
        }

        $tmp = $_FILES['avatar_file']['tmp_name'];
        $size = (int)($_FILES['avatar_file']['size'] ?? 0);
        if ($size <= 0 || $size > 3 * 1024 * 1024) {
            set_flash('error', 'Ukuran foto maksimal 3 MB.');
            header('Location: profile.php');
            exit;
        }

        $info = @getimagesize($tmp);
        $allowedMimes = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
            'image/gif'  => 'gif',
        ];
        $mime = $info['mime'] ?? '';
        if (!isset($allowedMimes[$mime])) {
            set_flash('error', 'Gunakan format JPG, PNG, WEBP, atau GIF.');
            header('Location: profile.php');
            exit;
        }

        $uploadDir = __DIR__ . '/assets/uploads/avatars';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0775, true);
        }

        $ext = $allowedMimes[$mime];
        $fileName = 'user_' . (int)$player['id'] . '_' . time() . '.' . $ext;
        $destFull = $uploadDir . '/' . $fileName;
        $relPath  = 'assets/uploads/avatars/' . $fileName;

        if (move_uploaded_file($tmp, $destFull)) {
            $pdo->prepare("UPDATE users SET avatar_path = ? WHERE user_id = ?")
                ->execute([$relPath, $player['id']]);
            set_flash('success', 'Foto profil berhasil diunggah.');
        } else {
            set_flash('error', 'Gagal menyimpan foto profil.');
        }
        header('Location: profile.php');
        exit;
    }
}

$player = require_role($pdo, 'player');

$ownedStmt = $pdo->prepare("SELECT COUNT(*) FROM libraries WHERE user_id = ?");
$ownedStmt->execute([$player['id']]);
$ownedCount = (int)$ownedStmt->fetchColumn();

$bestStmt = $pdo->prepare("SELECT COALESCE(MAX(high_score), 0) FROM arcade_scores WHERE user_id = ? OR player_name = ?");
$bestStmt->execute([$player['id'], $player['name']]);
$bestScore = (int)$bestStmt->fetchColumn();

$txStmt = $pdo->prepare("
    SELECT t.coin_amount, t.transaction_date, g.game_id, g.title AS game_title, g.thumbnail_path, c.category_name
    FROM transactions t
    INNER JOIN games g ON t.game_id = g.game_id
    INNER JOIN categories c ON g.category_id = c.category_id
    WHERE t.user_id = ?
    ORDER BY t.transaction_date DESC
");
$txStmt->execute([$player['id']]);
$transactions = $txStmt->fetchAll();

$pageTitle = 'Profil & Dompet — VOXCADE';
$activeNav = 'profile';
require_once 'includes/header.php';
?>

<!-- KARTU PROFIL UTAMA -->
<section class="profile-hero-card">
    <div class="profile-hero-main">
        <div class="profile-avatar-box">
            <img src="<?= e($player['avatar']) ?>" alt="<?= e($player['name']) ?>" class="profile-avatar-lg">
            <form method="POST" enctype="multipart/form-data" id="avatarUploadForm">
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                <input type="hidden" name="action" value="upload_avatar">
                <label class="avatar-edit-btn" title="Unggah Foto Sendiri">
                    <input type="file" name="avatar_file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onchange="document.getElementById('avatarUploadForm').submit()">
                    <span>Ganti Foto</span>
                </label>
            </form>
        </div>

        <div class="profile-identity">
            <h2 class="profile-username"><?= e($player['name']) ?></h2>
            <div class="profile-email"><?= e($player['email']) ?></div>

            <div class="profile-stat-pills">
                <a href="library.php" class="profile-stat-chip">
                    <strong><?= $ownedCount ?></strong> Game
                </a>
                <span class="profile-stat-chip">
                    Rekor <strong><?= number_format($bestScore, 0, ',', '.') ?></strong>
                </span>
            </div>

            <form method="POST" class="preset-avatar-strip">
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                <input type="hidden" name="action" value="select_preset_avatar">
                <?php for ($i = 1; $i <= 6; $i++): ?>
                    <?php $pUrl = "assets/img/avatars/avatar-{$i}.svg"; ?>
                    <button type="submit" name="preset_id" value="<?= $i ?>"
                            class="preset-avatar-btn <?= $player['avatar'] === $pUrl ? 'active' : '' ?>"
                            title="Pilih Avatar #<?= $i ?>">
                        <img src="<?= e($pUrl) ?>" alt="Avatar <?= $i ?>">
                    </button>
                <?php endfor; ?>
            </form>
        </div>
    </div>

    <div class="profile-wallet-card">
        <div class="profile-wallet-label">Saldo Koin</div>
        <div class="profile-wallet-balance">
            <span class="coin-glyph">D</span>
            <span><?= number_format((int)$player['coin_balance'], 0, ',', '.') ?></span>
            <small>Dingdong</small>
        </div>
    </div>
</section>

<div class="two-col">
    <!-- RIWAYAT PEMBELIAN RINGKAS -->
    <div class="panel">
        <h3 style="margin:0 0 14px; font-size:1.05rem;">Riwayat Pembelian</h3>

        <?php if (empty($transactions)): ?>
            <div style="padding:20px 0; text-align:center; color:var(--soft);">
                Belum ada pembelian. <a href="index.php" style="color:var(--cyan); font-weight:700;">Jelajahi Toko</a>
            </div>
        <?php else: ?>
            <div class="profile-tx-list">
                <?php foreach ($transactions as $tx): ?>
                    <a href="game.php?id=<?= (int)$tx['game_id'] ?>" class="profile-tx-item">
                        <div class="profile-tx-left">
                            <img src="<?= e(resolve_game_cover($tx)) ?>" alt="<?= e($tx['game_title']) ?>">
                            <div>
                                <strong><?= e($tx['game_title']) ?></strong>
                                <span><?= e(date('d M Y, H:i', strtotime($tx['transaction_date']))) ?></span>
                            </div>
                        </div>
                        <span class="profile-tx-price"><?= number_format((int)$tx['coin_amount'], 0, ',', '.') ?> Dingdong</span>
                    </a>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
    </div>

    <!-- ISI ULANG DINGDONG SIMPEL -->
    <aside class="panel">
        <h3 style="margin:0 0 12px; font-size:1.05rem;">Isi Koin Dingdong</h3>

        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
            <input type="hidden" name="action" value="topup">

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:12px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('topupAmt').value=500">+500</button>
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('topupAmt').value=1000">+1.000</button>
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('topupAmt').value=2500">+2.500</button>
                <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('topupAmt').value=5000">+5.000</button>
            </div>

            <div class="form-group">
                <input type="number" id="topupAmt" name="amount" class="form-control" min="100" max="100000" value="1000" style="font-family:var(--font-mono); font-weight:700;" required>
            </div>

            <button type="submit" class="btn btn-buy btn-lg btn-block">Tambah Dingdong</button>
        </form>
    </aside>
</div>

<?php require_once 'includes/footer.php'; ?>

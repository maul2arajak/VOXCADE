<?php
require_once 'config/db.php';

$gameId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
$stmt = $pdo->prepare("
    SELECT g.*, d.studio_name, d.email AS dev_email,
           c.category_name, c.slug AS category_slug,
           a.username AS curator_name
    FROM games g
    INNER JOIN developers d ON g.developer_id = d.developer_id
    INNER JOIN categories c ON g.category_id = c.category_id
    LEFT JOIN admins a ON g.approved_by_admin_id = a.admin_id
    WHERE g.game_id = ?
");
$stmt->execute([$gameId]);
$game = $stmt->fetch();

if (!$game) {
    set_flash('error', 'Game tidak ditemukan.');
    header('Location: index.php');
    exit;
}

$actor = current_actor($pdo);
$isOwned = false;
$userReview = null;

if ($actor && $actor['role'] === 'player') {
    $chk = $pdo->prepare("SELECT * FROM libraries WHERE user_id = ? AND game_id = ?");
    $chk->execute([$actor['id'], $gameId]);
    $isOwned = (bool)$chk->fetch();

    $rChk = $pdo->prepare("SELECT * FROM reviews WHERE user_id = ? AND game_id = ?");
    $rChk->execute([$actor['id'], $gameId]);
    $userReview = $rChk->fetch();
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'buy_game') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        set_flash('error', 'Token keamanan tidak valid.');
        header("Location: game.php?id=$gameId");
        exit;
    }
    $player = require_role($pdo, 'player');

    if ($game['status'] !== 'published') {
        set_flash('error', 'Game belum dipublikasikan.');
        header("Location: game.php?id=$gameId");
        exit;
    }

    if ($isOwned) {
        header("Location: play.php?id=$gameId");
        exit;
    }

    $price = (int)$game['price_coins'];
    if ((int)$player['coin_balance'] < $price) {
        set_flash('error', 'Saldo Koin Dingdong kurang. Silakan isi ulang di Dompet.');
        header("Location: game.php?id=$gameId");
        exit;
    }

    try {
        $pdo->beginTransaction();

        if ($price > 0) {
            $newBalance = (int)$player['coin_balance'] - $price;
            $newTier = calculate_vip_tier($newBalance);
            $pdo->prepare("UPDATE user_wallets SET coin_balance = ?, vip_tier = ? WHERE user_id = ?")
                ->execute([$newBalance, $newTier, $player['id']]);

            $devShare = (int)round($price * 0.80);
            $platShare = $price - $devShare;

            $pdo->prepare("UPDATE developers SET royalty_balance = royalty_balance + ? WHERE developer_id = ?")
                ->execute([$devShare, $game['developer_id']]);

            $invoice = 'VOX-' . date('YmdHis') . '-' . random_int(100, 999);
            $pdo->prepare("
                INSERT INTO transactions (user_id, game_id, invoice_code, coin_amount, developer_share, platform_share)
                VALUES (?, ?, ?, ?, ?, ?)
            ")->execute([$player['id'], $gameId, $invoice, $price, $devShare, $platShare]);
        }

        $pdo->prepare("INSERT INTO libraries (user_id, game_id, total_playtime_mins) VALUES (?, ?, 0)")
            ->execute([$player['id'], $gameId]);

        $pdo->commit();
        set_flash('success', "{$game['title']} masuk ke Koleksi! Pilih game di bawah untuk mulai bermain di Arcade.");
        header('Location: library.php');
        exit;
    } catch (Throwable $ex) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        set_flash('error', 'Transaksi gagal: ' . $ex->getMessage());
    }
    header("Location: game.php?id=$gameId");
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action']) && $_POST['action'] === 'save_review') {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        set_flash('error', 'Token keamanan tidak valid.');
        header("Location: game.php?id=$gameId");
        exit;
    }
    $player = require_role($pdo, 'player');
    $rating = max(1, min(5, (int)($_POST['rating'] ?? 5)));
    $comment = trim($_POST['comment'] ?? '');

    $pdo->prepare("
        INSERT INTO reviews (user_id, game_id, rating, comment)
        VALUES (?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment), created_at = NOW()
    ")->execute([$player['id'], $gameId, $rating, $comment]);

    set_flash('success', 'Ulasan disimpan.');
    header("Location: game.php?id=$gameId");
    exit;
}

$ratingStat = $pdo->prepare("SELECT COALESCE(ROUND(AVG(rating), 1), 0) AS avg_r, COUNT(*) AS cnt FROM reviews WHERE game_id = ?");
$ratingStat->execute([$gameId]);
$rInfo = $ratingStat->fetch();

$revStmt = $pdo->prepare("
    SELECT r.*, u.username, u.avatar_path
    FROM reviews r
    INNER JOIN users u ON r.user_id = u.user_id
    WHERE r.game_id = ?
    ORDER BY r.created_at DESC
");
$revStmt->execute([$gameId]);
$reviews = $revStmt->fetchAll();

$coverUrl = resolve_game_cover($game);
$pageTitle = $game['title'] . ' — VOXCADE';
$activeNav = 'store';
require_once 'includes/header.php';
?>

<div class="two-col">
    <div style="display:flex; flex-direction:column; gap:16px;">
        <div class="panel" style="padding:10px;">
            <img src="<?= e($coverUrl) ?>"
                 alt="<?= e($game['title']) ?>"
                 class="pixel-art"
                 style="width:100%; max-height:360px; object-fit:cover; border-radius:8px; display:block;">
        </div>

        <div class="panel">
            <h3 style="margin:0 0 12px;">
                Ulasan (<?= (int)$rInfo['cnt'] ?>) &middot; <?= render_stars((float)$rInfo['avg_r']) ?> <?= e((string)$rInfo['avg_r']) ?>
            </h3>

            <?php if ($actor && $actor['role'] === 'player'): ?>
                <form method="POST" style="margin-bottom:16px; padding-bottom:16px; border-bottom:1px solid var(--border);">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                    <input type="hidden" name="action" value="save_review">
                    <div style="display:flex; gap:8px; margin-bottom:8px;">
                        <select name="rating" class="form-control" style="max-width:160px;">
                            <?php for ($s = 5; $s >= 1; $s--): ?>
                                <option value="<?= $s ?>" <?= ($userReview && (int)$userReview['rating'] === $s) ? 'selected' : '' ?>>
                                    <?= str_repeat('★', $s) ?> (<?= $s ?>)
                                </option>
                            <?php endfor; ?>
                        </select>
                        <button type="submit" class="btn btn-primary"><?= $userReview ? 'Update' : 'Kirim' ?></button>
                    </div>
                    <textarea name="comment" rows="2" class="form-control" placeholder="Tulis ulasan singkat..." required><?= e($userReview['comment'] ?? '') ?></textarea>
                </form>
            <?php endif; ?>

            <?php if (empty($reviews)): ?>
                <p style="color:var(--soft); margin:0;">Belum ada ulasan.</p>
            <?php else: ?>
                <div style="display:flex; flex-direction:column; gap:8px;">
                    <?php foreach ($reviews as $rev): ?>
                        <div style="padding:10px 12px; border-radius:8px; background:var(--sfc-card); border:1px solid var(--border);">
                            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                                <span class="user-cell-flex">
                                    <img src="<?= e(resolve_user_avatar($rev['avatar_path'] ?? null, $rev['username'])) ?>" alt="<?= e($rev['username']) ?>" class="user-avatar-sm">
                                    <strong><?= e($rev['username']) ?></strong>
                                </span>
                                <span><?= render_stars((float)$rev['rating']) ?></span>
                            </div>
                            <p style="margin:0; color:var(--muted); font-size:0.88rem;"><?= e($rev['comment']) ?></p>
                        </div>
                    <?php endforeach; ?>
                </div>
            <?php endif; ?>
        </div>
    </div>

    <aside class="panel" style="position:sticky; top:110px;">
        <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
            <span class="chip"><?= e($game['category_name']) ?></span>
            <span class="chip">v<?= e($game['version']) ?></span>
        </div>

        <h2 style="margin:0 0 4px; font-size:1.4rem;"><?= e($game['title']) ?></h2>
        <div style="color:var(--soft); font-size:0.86rem; margin-bottom:16px;">
            <?= e($game['studio_name']) ?>
        </div>

        <div style="padding:14px; border-radius:8px; background:var(--sfc-card); border:1px solid var(--border); margin-bottom:14px;">
            <div class="price-tag <?= (int)$game['price_coins'] === 0 ? 'free' : '' ?>" style="font-size:1.6rem;">
                <?= format_coins((int)$game['price_coins']) ?>
            </div>
        </div>

        <?php if ($isOwned): ?>
            <a href="library.php" class="btn btn-cyan btn-lg btn-block" style="margin-bottom:8px;">Buka di Koleksi</a>
            <a href="play.php?id=<?= (int)$game['game_id'] ?>" class="btn btn-outline btn-block">Main di Arcade</a>
        <?php elseif ($actor && $actor['role'] === 'player'): ?>
            <form method="POST" style="margin-bottom:8px;">
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                <input type="hidden" name="action" value="buy_game">
                <button type="submit" class="btn btn-buy btn-lg btn-block">
                    <?= (int)$game['price_coins'] > 0 ? 'Tukar Koin Dingdong &amp; Masuk Koleksi' : 'Klaim Gratis ke Koleksi' ?>
                </button>
            </form>
        <?php else: ?>
            <a href="login.php?tab=player" class="btn btn-primary btn-lg btn-block">Masuk untuk Koleksi &amp; Bermain</a>
        <?php endif; ?>
    </aside>
</div>

<?php require_once 'includes/footer.php'; ?>

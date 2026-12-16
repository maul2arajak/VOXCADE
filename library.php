<?php
require_once 'config/db.php';
$player = require_role($pdo, 'player');

$stmt = $pdo->prepare("
    SELECT l.library_id, l.acquired_at, l.total_playtime_mins,
           g.game_id, g.title, g.version, g.thumbnail_path, g.price_coins,
           d.studio_name, c.category_name, c.slug AS category_slug
    FROM libraries l
    INNER JOIN games g ON l.game_id = g.game_id
    INNER JOIN developers d ON g.developer_id = d.developer_id
    INNER JOIN categories c ON g.category_id = c.category_id
    WHERE l.user_id = ?
    ORDER BY l.acquired_at DESC
");
$stmt->execute([$player['id']]);
$items = $stmt->fetchAll();

$totalMins = array_sum(array_column($items, 'total_playtime_mins'));
$lastPlayedId = (int)($_SESSION['last_played_game_id'] ?? ($player['last_played_game_id'] ?? 0));

$pageTitle = 'Koleksi — VOXCADE';
$activeNav = 'library';
require_once 'includes/header.php';
?>

<div class="section-head" style="margin-top:0;">
    <h2 class="section-title">Koleksi Saya (<?= count($items) ?>)</h2>
</div>

<?php if (empty($items)): ?>
    <div class="panel" style="text-align:center; padding:40px;">
        <h3 style="margin-top:0;">Belum ada game di koleksi</h3>
        <a href="index.php" class="btn btn-primary">Buka Toko</a>
    </div>
<?php else: ?>
    <section class="game-grid">
        <?php foreach ($items as $it): ?>
            <?php
                $coverUrl = resolve_game_cover($it);
                $isLast = ($lastPlayedId > 0 && (int)$it['game_id'] === $lastPlayedId);
            ?>
            <article class="game-card">
                <a href="play.php?id=<?= (int)$it['game_id'] ?>" class="game-cover-wrap">
                    <img src="<?= e($coverUrl) ?>" alt="<?= e($it['title']) ?>">
                    <span class="game-badge"><?= $isLast ? 'Terakhir Dimainkan' : e($it['category_name']) ?></span>
                </a>
                <div class="game-body">
                    <h3 class="game-title"><?= e($it['title']) ?></h3>
                    <div class="game-meta">
                        <span><?= e($it['studio_name']) ?></span>
                        <span>v<?= e($it['version']) ?></span>
                    </div>
                    <div class="game-footer">
                        <a href="game.php?id=<?= (int)$it['game_id'] ?>" class="btn btn-outline btn-sm">Detail</a>
                        <a href="play.php?id=<?= (int)$it['game_id'] ?>" class="btn btn-cyan btn-sm"><?= $isLast ? 'Lanjutkan' : 'Main di Arcade' ?></a>
                    </div>
                </div>
            </article>
        <?php endforeach; ?>
    </section>
<?php endif; ?>

<?php require_once 'includes/footer.php'; ?>

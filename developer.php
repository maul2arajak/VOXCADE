<?php
require_once 'config/db.php';
$dev = require_role($pdo, 'developer');

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        set_flash('error', 'Token keamanan tidak valid.');
        header('Location: developer.php');
        exit;
    }

    if ($_POST['action'] === 'submit_game') {
        $title = trim($_POST['title'] ?? '');
        $catId = (int)($_POST['category_id'] ?? 1);
        $price = max(0, (int)($_POST['price_coins'] ?? 0));
        $version = trim($_POST['version'] ?? '1.0.0');
        $thumb = trim($_POST['thumbnail_path'] ?? 'assets/img/cover-voxbros.svg');

        if ($title === '') {
            set_flash('error', 'Judul game wajib diisi.');
        } else {
            $pdo->prepare("
                INSERT INTO games (developer_id, category_id, approved_by_admin_id, title, price_coins, version, status, thumbnail_path)
                VALUES (?, ?, NULL, ?, ?, ?, 'pending', ?)
            ")->execute([$dev['id'], $catId, $title, $price, $version, $thumb]);
            set_flash('success', "Build '$title' diajukan dengan status PENDING untuk ditinjau Kurator VOXCADE.");
        }
        header('Location: developer.php');
        exit;
    }

    if ($_POST['action'] === 'update_game') {
        $gameId = (int)($_POST['game_id'] ?? 0);
        $price  = max(0, (int)($_POST['price_coins'] ?? 0));
        $ver    = trim($_POST['version'] ?? '1.0.0');
        $pdo->prepare("UPDATE games SET price_coins = ?, version = ? WHERE game_id = ? AND developer_id = ?")
            ->execute([$price, $ver, $gameId, $dev['id']]);
        set_flash('success', 'Harga lisensi dan versi ROM berhasil diperbarui.');
        header('Location: developer.php');
        exit;
    }
}

$categories = $pdo->query("SELECT * FROM categories ORDER BY category_id ASC")->fetchAll();

$gStmt = $pdo->prepare("
    SELECT g.*, c.category_name, a.username AS curator_name,
           COUNT(DISTINCT t.transaction_id) AS total_sold,
           COALESCE(SUM(t.developer_share), 0) AS earned_royalty,
           COALESCE(ROUND(AVG(r.rating), 2), 0) AS avg_rating
    FROM games g
    INNER JOIN categories c ON g.category_id = c.category_id
    LEFT JOIN admins a ON g.approved_by_admin_id = a.admin_id
    LEFT JOIN transactions t ON g.game_id = t.game_id
    LEFT JOIN reviews r ON g.game_id = r.game_id
    WHERE g.developer_id = ?
    GROUP BY g.game_id, c.category_name, a.username
    ORDER BY g.game_id DESC
");
$gStmt->execute([$dev['id']]);
$myGames = $gStmt->fetchAll();

$totalSoldAll = array_sum(array_column($myGames, 'total_sold'));

$pageTitle = 'Dashboard Studio — VOXCADE';
$activeNav = 'developer';
require_once 'includes/header.php';
?>

<div class="section-head" style="margin-top:0;">
    <h2 class="section-title">Studio: <?= e($dev['name']) ?></h2>
    <span class="chip chip-green">Royalti 80%</span>
</div>

<section class="kpi-grid">
    <div class="kpi-card">
        <div class="kpi-label">Saldo Royalti Terkumpul</div>
        <div class="kpi-value" style="color:var(--amber);"><?= number_format((int)$dev['royalty_balance'], 0, ',', '.') ?> Dingdong</div>
    </div>
    <div class="kpi-card">
        <div class="kpi-label">ROM Terdaftar</div>
        <div class="kpi-value"><?= count($myGames) ?></div>
    </div>
    <div class="kpi-card">
        <div class="kpi-label">Lisensi Terjual</div>
        <div class="kpi-value"><?= (int)$totalSoldAll ?></div>
    </div>
</section>

<div class="two-col">
    <div class="panel">
        <h3 style="margin:0 0 14px;">Katalog Game Studio</h3>

        <div class="table-wrap">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Judul ROM</th>
                        <th>Genre</th>
                        <th>Status</th>
                        <th>Terjual</th>
                        <th>Royalti</th>
                        <th>Harga (Dingdong) / Versi</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($myGames as $mg): ?>
                        <tr>
                            <td>
                                <strong><?= e($mg['title']) ?></strong><br>
                                <small style="color:var(--soft); font-family:var(--font-mono);">Kurator: <?= e($mg['curator_name'] ?? 'Menunggu') ?></small>
                            </td>
                            <td><?= e($mg['category_name']) ?></td>
                            <td>
                                <?php $badge = $mg['status'] === 'published' ? 'chip-green' : ($mg['status'] === 'pending' ? 'chip-yellow' : 'chip-red'); ?>
                                <span class="chip <?= $badge ?>"><?= e(strtoupper($mg['status'])) ?></span>
                            </td>
                            <td style="font-family:var(--font-mono);"><?= (int)$mg['total_sold'] ?></td>
                            <td style="font-family:var(--font-mono); color:var(--amber); font-weight:700;"><?= number_format((int)$mg['earned_royalty'], 0, ',', '.') ?> Dingdong</td>
                            <td>
                                <form method="POST" style="display:flex; gap:6px; align-items:center;">
                                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                    <input type="hidden" name="action" value="update_game">
                                    <input type="hidden" name="game_id" value="<?= (int)$mg['game_id'] ?>">
                                    <input type="number" name="price_coins" value="<?= (int)$mg['price_coins'] ?>" min="0" class="form-control" style="width:82px; padding:5px 8px; font-family:var(--font-mono); font-size:0.8rem;">
                                    <input type="text" name="version" value="<?= e($mg['version']) ?>" class="form-control" style="width:74px; padding:5px 8px; font-family:var(--font-mono); font-size:0.8rem;">
                                    <button type="submit" class="btn btn-outline btn-sm">Update</button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>

    <aside class="panel">
        <h3 style="margin:0 0 12px;">Rilis Game Baru</h3>
        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
            <input type="hidden" name="action" value="submit_game">

            <div class="form-group">
                <label>Judul Game</label>
                <input type="text" name="title" class="form-control" required placeholder="Contoh: Mecha Samurai 89">
            </div>

            <div class="form-group">
                <label>Kategori Genre</label>
                <select name="category_id" class="form-control">
                    <?php foreach ($categories as $c): ?>
                        <option value="<?= (int)$c['category_id'] ?>"><?= e($c['category_name']) ?></option>
                    <?php endforeach; ?>
                </select>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                <div class="form-group">
                    <label>Harga (Koin Dingdong)</label>
                    <input type="number" name="price_coins" class="form-control" min="0" value="500" required>
                </div>
                <div class="form-group">
                    <label>Versi Build</label>
                    <input type="text" name="version" class="form-control" value="1.0.0" required>
                </div>
            </div>

            <div class="form-group">
                <label>Artwork Cartridge</label>
                <select name="thumbnail_path" class="form-control">
                    <option value="assets/img/cover-voxbros.svg">Platformer (Vox Bros)</option>
                    <option value="assets/img/cover-manor.svg">Horror (Haunted Manor)</option>
                    <option value="assets/img/cover-zombie.svg">Horror (Zombie Ward)</option>
                    <option value="assets/img/cover-crypt.svg">Horror (Cursed Crypt)</option>
                    <option value="assets/img/cover-fighter.svg">Fighter (Street Dojo)</option>
                    <option value="assets/img/cover-brawler.svg">Fighter (Iron Fist Alley)</option>
                    <option value="assets/img/cover-commando.svg">Shooter (Contra Commando)</option>
                    <option value="assets/img/cover-tank.svg">Shooter (Steel Tank 1990)</option>
                    <option value="assets/img/cover-skyviper.svg">Shooter (Sky Viper 1943)</option>
                    <option value="assets/img/cover-shooter.svg">Shooter (Galactic Blaster)</option>
                    <option value="assets/img/cover-drift.svg">Racing (Turbo Drift)</option>
                    <option value="assets/img/cover-arkanoid.svg">Arcade (Brick Breaker)</option>
                    <option value="assets/img/cover-chomp.svg">Arcade (Chomp Maze)</option>
                    <option value="assets/img/cover-catcher.svg">Arcade (Neon Catcher)</option>
                    <option value="assets/img/cover-blocks.svg">Puzzle (Block Stacker)</option>
                    <option value="assets/img/cover-dungeon.svg">Action (Cyber Dungeon)</option>
                </select>
            </div>

            <button type="submit" class="btn btn-primary btn-lg btn-block">Kirim ke Antrean Kurasi</button>
        </form>
    </aside>
</div>

<?php require_once 'includes/footer.php'; ?>

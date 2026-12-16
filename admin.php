<?php
require_once 'config/db.php';
$admin = require_role($pdo, 'admin');

// Proses aksi Admin (Kurasi Game 1:N, CRUD Kategori, Moderasi User 1:1 Cascade, Hapus Review M:N)
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        set_flash('error', 'Token keamanan tidak valid.');
        header('Location: admin.php');
        exit;
    }

    $act = $_POST['action'];
    try {
        if ($act === 'curate_game') {
            $gameId = (int)$_POST['game_id'];
            $newStatus = in_array($_POST['status'], ['published', 'rejected', 'pending'], true) ? $_POST['status'] : 'pending';
            $pdo->prepare("UPDATE games SET status = ?, approved_by_admin_id = ? WHERE game_id = ?")
                ->execute([$newStatus, $admin['id'], $gameId]);
            set_flash('success', "Status game #$gameId berhasil diubah menjadi " . strtoupper($newStatus) . ".");
        } elseif ($act === 'delete_game') {
            $gameId = (int)$_POST['game_id'];
            $pdo->prepare("DELETE FROM games WHERE game_id = ?")->execute([$gameId]);
            set_flash('success', "Game #$gameId berhasil dihapus dari katalog.");
        } elseif ($act === 'add_category') {
            $name = trim($_POST['category_name'] ?? '');
            $slug = strtolower(preg_replace('/[^a-z0-9]+/i', '-', $name));
            $desc = trim($_POST['description'] ?? '');
            if ($name !== '') {
                $pdo->prepare("INSERT INTO categories (category_name, slug, description) VALUES (?, ?, ?)")
                    ->execute([$name, $slug, $desc]);
                set_flash('success', "Kategori '$name' berhasil ditambahkan.");
            }
        } elseif ($act === 'toggle_user') {
            $uid = (int)$_POST['user_id'];
            $newSt = $_POST['new_status'] === 'blocked' ? 'blocked' : 'active';
            $pdo->prepare("UPDATE users SET account_status = ? WHERE user_id = ?")->execute([$newSt, $uid]);
            set_flash('success', "Status akun player #$uid diubah menjadi " . strtoupper($newSt) . ".");
        } elseif ($act === 'delete_user') {
            $uid = (int)$_POST['user_id'];
            $pdo->prepare("DELETE FROM users WHERE user_id = ?")->execute([$uid]);
            set_flash('success', "Akun player #$uid berhasil dihapus.");
        } elseif ($act === 'delete_review') {
            $rid = (int)$_POST['review_id'];
            $pdo->prepare("DELETE FROM reviews WHERE review_id = ?")->execute([$rid]);
            set_flash('success', "Ulasan #$rid berhasil dihapus.");
        }
    } catch (Throwable $ex) {
        set_flash('error', 'Operasi gagal (Constraint Basis Data): ' . $ex->getMessage());
    }

    header('Location: admin.php');
    exit;
}

// Data untuk tabel panel admin
$allGames = $pdo->query("
    SELECT g.*, d.studio_name, c.category_name, a.username AS curator_name
    FROM games g
    INNER JOIN developers d ON g.developer_id = d.developer_id
    INNER JOIN categories c ON g.category_id = c.category_id
    LEFT JOIN admins a ON g.approved_by_admin_id = a.admin_id
    ORDER BY FIELD(g.status, 'pending', 'published', 'rejected'), g.game_id DESC
")->fetchAll();

$allUsers = $pdo->query("
    SELECT u.*, w.coin_balance, w.vip_tier, w.last_topup_at
    FROM users u
    LEFT JOIN user_wallets w ON u.user_id = w.user_id
    ORDER BY u.user_id ASC
")->fetchAll();

$allCategories = $pdo->query("SELECT * FROM categories ORDER BY category_id ASC")->fetchAll();

$allReviews = $pdo->query("
    SELECT r.*, u.username, g.title AS game_title
    FROM reviews r
    INNER JOIN users u ON r.user_id = u.user_id
    INNER JOIN games g ON r.game_id = g.game_id
    ORDER BY r.created_at DESC
")->fetchAll();

$platformRevenue = (int)$pdo->query("SELECT COALESCE(SUM(platform_share), 0) FROM transactions")->fetchColumn();
$pendingCount = count(array_filter($allGames, fn($x) => $x['status'] === 'pending'));

$pageTitle = 'Panel Admin & Kurator — VOXCADE Store';
$activeNav = 'admin';
require_once 'includes/header.php';
?>

<div class="section-head" style="margin-top:0;">
    <h2 class="section-title">Panel Admin: <?= e($admin['name']) ?></h2>
</div>

<section class="kpi-grid">
    <div class="kpi-card">
        <div class="kpi-label">Game Menunggu Kurasi</div>
        <div class="kpi-value" style="color:var(--yellow);"><?= $pendingCount ?></div>
    </div>
    <div class="kpi-card">
        <div class="kpi-label">Komisi Platform (20%)</div>
        <div class="kpi-value" style="color:var(--cyan);"><?= number_format($platformRevenue, 0, ',', '.') ?> Dingdong</div>
    </div>
    <div class="kpi-card">
        <div class="kpi-label">Total Player Terdaftar</div>
        <div class="kpi-value"><?= count($allUsers) ?></div>
    </div>
    <div class="kpi-card">
        <div class="kpi-label">Total Ulasan</div>
        <div class="kpi-value"><?= count($allReviews) ?></div>
    </div>
</section>

<div class="panel" style="margin-bottom:22px;">
    <h3 style="margin:0 0 14px;">Kurasi Game</h3>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Judul Game</th>
                    <th>Studio</th>
                    <th>Kategori</th>
                    <th>Harga</th>
                    <th>Status</th>
                    <th>Kurator</th>
                    <th>Aksi Kurasi</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($allGames as $g): ?>
                    <tr>
                        <td>#<?= (int)$g['game_id'] ?></td>
                        <td><strong><?= e($g['title']) ?></strong> <small>(v<?= e($g['version']) ?>)</small></td>
                        <td><?= e($g['studio_name']) ?></td>
                        <td><?= e($g['category_name']) ?></td>
                        <td><?= format_coins((int)$g['price_coins']) ?></td>
                        <td>
                            <?php $badge = $g['status'] === 'published' ? 'chip-green' : ($g['status'] === 'pending' ? 'chip-yellow' : 'chip-red'); ?>
                            <span class="chip <?= $badge ?>"><?= e(strtoupper($g['status'])) ?></span>
                        </td>
                        <td><?= e($g['curator_name'] ?? '-') ?></td>
                        <td style="white-space:nowrap;">
                            <form method="POST" style="display:inline;">
                                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                <input type="hidden" name="action" value="curate_game">
                                <input type="hidden" name="game_id" value="<?= (int)$g['game_id'] ?>">
                                <input type="hidden" name="status" value="published">
                                <button type="submit" class="btn btn-buy btn-sm">Approve</button>
                            </form>
                            <form method="POST" style="display:inline;">
                                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                <input type="hidden" name="action" value="curate_game">
                                <input type="hidden" name="game_id" value="<?= (int)$g['game_id'] ?>">
                                <input type="hidden" name="status" value="rejected">
                                <button type="submit" class="btn btn-outline btn-sm">Tolak</button>
                            </form>
                            <form method="POST" style="display:inline;" onsubmit="return confirm('Hapus game ini dari database?');">
                                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                <input type="hidden" name="action" value="delete_game">
                                <input type="hidden" name="game_id" value="<?= (int)$g['game_id'] ?>">
                                <button type="submit" class="btn btn-danger btn-sm">Hapus</button>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<div class="panel" style="margin-bottom:22px;">
    <h3 style="margin:0 0 14px;">Daftar Akun Player</h3>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Player</th>
                    <th>Email</th>
                    <th>Saldo Dingdong</th>
                    <th>Status</th>
                    <th>Aksi</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($allUsers as $u): ?>
                    <tr>
                        <td>#<?= (int)$u['user_id'] ?></td>
                        <td>
                            <span class="user-cell-flex">
                                <img src="<?= e(resolve_user_avatar($u['avatar_path'] ?? null, $u['username'])) ?>" alt="<?= e($u['username']) ?>" class="user-avatar-sm">
                                <strong><?= e($u['username']) ?></strong>
                            </span>
                        </td>
                        <td><?= e($u['email']) ?></td>
                        <td><?= number_format((int)$u['coin_balance'], 0, ',', '.') ?> Dingdong</td>
                        <td>
                            <span class="chip <?= $u['account_status'] === 'active' ? 'chip-green' : 'chip-red' ?>">
                                <?= e(strtoupper($u['account_status'])) ?>
                            </span>
                        </td>
                        <td style="white-space:nowrap;">
                            <form method="POST" style="display:inline;">
                                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                <input type="hidden" name="action" value="toggle_user">
                                <input type="hidden" name="user_id" value="<?= (int)$u['user_id'] ?>">
                                <input type="hidden" name="new_status" value="<?= $u['account_status'] === 'active' ? 'blocked' : 'active' ?>">
                                <button type="submit" class="btn btn-outline btn-sm">
                                    <?= $u['account_status'] === 'active' ? 'Blokir' : 'Aktifkan' ?>
                                </button>
                            </form>
                            <form method="POST" style="display:inline;" onsubmit="return confirm('Hapus akun player ini?');">
                                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                <input type="hidden" name="action" value="delete_user">
                                <input type="hidden" name="user_id" value="<?= (int)$u['user_id'] ?>">
                                <button type="submit" class="btn btn-danger btn-sm">Hapus</button>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<div class="two-col">
    <div class="panel">
        <h3 style="margin:0 0 12px;">Ulasan Pemain</h3>
        <div class="table-wrap">
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Player</th>
                        <th>Game</th>
                        <th>Rating</th>
                        <th>Komentar</th>
                        <th>Aksi</th>
                    </tr>
                </thead>
                <tbody>
                    <?php foreach ($allReviews as $rv): ?>
                        <tr>
                            <td><strong><?= e($rv['username']) ?></strong></td>
                            <td><?= e($rv['game_title']) ?></td>
                            <td><?= render_stars((float)$rv['rating']) ?></td>
                            <td><?= e($rv['comment']) ?></td>
                            <td>
                                <form method="POST" onsubmit="return confirm('Hapus ulasan ini?');">
                                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                    <input type="hidden" name="action" value="delete_review">
                                    <input type="hidden" name="review_id" value="<?= (int)$rv['review_id'] ?>">
                                    <button type="submit" class="btn btn-danger btn-sm">Hapus</button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>

    <aside class="panel">
        <h3 style="margin:0 0 12px;">Tambah Kategori</h3>
        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
            <input type="hidden" name="action" value="add_category">
            <div class="form-group">
                <label>Nama Kategori</label>
                <input type="text" name="category_name" class="form-control" required placeholder="contoh: RPG Retro">
            </div>
            <div class="form-group">
                <label>Deskripsi</label>
                <input type="text" name="description" class="form-control" placeholder="Game petualangan taktis bergaya piksel">
            </div>
            <button type="submit" class="btn btn-primary btn-block">Simpan Kategori</button>
        </form>
        <div style="margin-top:16px; display:flex; gap:6px; flex-wrap:wrap;">
            <?php foreach ($allCategories as $cat): ?>
                <span class="chip"><?= e($cat['category_name']) ?> (<?= e($cat['slug']) ?>)</span>
            <?php endforeach; ?>
        </div>
    </aside>
</div>

<?php require_once 'includes/footer.php'; ?>

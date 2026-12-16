<?php
require_once 'config/db.php';

// 1. Ringkasan 12 Tabel Relasional & Jumlah Baris real-time
$tables = [
    'developers', 'admins', 'categories', 'games', 'game_assets',
    'users', 'user_wallets', 'wallet_topups', 'transactions',
    'libraries', 'reviews', 'arcade_scores'
];
$tableCounts = [];
foreach ($tables as $tbl) {
    $tableCounts[$tbl] = (int)$pdo->query("SELECT COUNT(*) FROM `$tbl`")->fetchColumn();
}

// 2. Query 6.3.1 — Relasi 1:1 + Single Row Function (UPPER, CASE WHEN)
$sql1 = "SELECT
    UPPER(u.username) AS nama_player,
    u.email,
    w.coin_balance AS saldo_dingdong,
    w.vip_tier,
    CASE
        WHEN w.coin_balance >= 2000 THEN 'Sultan Dingdong'
        WHEN w.coin_balance BETWEEN 1000 AND 1999 THEN 'Reguler Aktif'
        ELSE 'Pemula'
    END AS status_dompet
FROM users u
INNER JOIN user_wallets w ON u.user_id = w.user_id
WHERE u.account_status = 'active'
ORDER BY w.coin_balance DESC;";
$res1 = $pdo->query($sql1)->fetchAll();

// 3. Query 6.3.2 — Multi-Tabel INNER/LEFT JOIN + Aggregate Function (COUNT, SUM, AVG, ROUND)
$sql2 = "SELECT
    d.studio_name AS nama_studio,
    c.category_name AS kategori,
    g.title AS judul_game,
    COUNT(DISTINCT t.transaction_id) AS total_terjual,
    COALESCE(SUM(t.developer_share), 0) AS total_royalti_dev,
    COALESCE(SUM(t.platform_share), 0) AS komisi_voxcade,
    ROUND(AVG(r.rating), 2) AS rata_rata_rating
FROM games g
INNER JOIN developers d ON g.developer_id = d.developer_id
INNER JOIN categories c ON g.category_id = c.category_id
LEFT JOIN transactions t ON g.game_id = t.game_id
LEFT JOIN reviews r ON g.game_id = r.game_id
WHERE g.status = 'published'
GROUP BY g.game_id, d.studio_name, c.category_name, g.title
ORDER BY total_royalti_dev DESC;";
$res2 = $pdo->query($sql2)->fetchAll();

// 4. Query 6.3.3 — Subquery (Game di atas rata-rata harga seluruh katalog)
$avgPrice = (float)$pdo->query("SELECT ROUND(AVG(price_coins), 2) FROM games")->fetchColumn();
$sql3 = "SELECT title, price_coins, version, status
FROM games
WHERE price_coins > (
    SELECT AVG(price_coins) FROM games
)
ORDER BY price_coins DESC;";
$res3 = $pdo->query($sql3)->fetchAll();

// 5. Query 6.3.4 — Papan Skor User Tertinggi (arcade_scores JOIN games + MAX & GROUP BY)
$sql4 = "SELECT
    s.player_name AS username,
    g.title AS judul_game,
    MAX(s.high_score) AS skor_tertinggi,
    s.input_device AS controller
FROM arcade_scores s
INNER JOIN games g ON s.game_id = g.game_id
GROUP BY s.player_name, g.title, s.input_device
ORDER BY skor_tertinggi DESC
LIMIT 10;";
$res4 = $pdo->query($sql4)->fetchAll();

// 6. Query 6.3.5 — Inventaris Folder Game & 120 File Asset PNG (VIEW vw_katalog_game_lengkap)
$sql5 = "SELECT
    game_id,
    judul_game,
    genre,
    folder_game,
    total_file_png,
    harga_dingdong
FROM vw_katalog_game_lengkap
ORDER BY game_id ASC
LIMIT 15;";
$res5 = $pdo->query($sql5)->fetchAll();

$pageTitle = 'Lab SQL & Analitik Basis Data — VOXCADE Store';
$activeNav = 'dblab';
require_once 'includes/header.php';
?>

<div class="section-head" style="margin-top:0;">
    <div>
        <div class="section-eyebrow">Inspeksi Relasional &amp; Pengujian Query Live</div>
        <h2 class="section-title">SQL Lab &mdash; <code>db_voxcade_uas</code></h2>
    </div>
    <span class="chip chip-cyan">12 Tabel 3NF &middot; 4 SQL VIEW &middot; MySQL InnoDB</span>
</div>

<!-- RINGKASAN 12 TABEL -->
<div class="panel" style="margin-bottom:22px;">
    <div class="section-eyebrow">Database State (Ekstensi) &middot; 12 Tabel Relasional</div>
    <h3 style="margin:0 0 14px; font-family:var(--font-display);">Ringkasan Jumlah Baris per Tabel</h3>
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px;">
        <?php foreach ($tableCounts as $tName => $cnt): ?>
            <div style="padding:12px 14px; border-radius:10px; background:var(--sfc-card); border:1px solid var(--border);">
                <div style="font-size:0.78rem; color:var(--sfc-blue); font-family:monospace; font-weight:700;"><?= e($tName) ?></div>
                <div style="font-size:1.35rem; font-weight:800; margin-top:4px;"><?= $cnt ?> <span style="font-size:0.75rem; font-weight:500; color:var(--soft);">baris</span></div>
            </div>
        <?php endforeach; ?>
    </div>
</div>

<!-- QUERY 6.3.1 -->
<div class="panel" style="margin-bottom:22px;">
    <div class="section-eyebrow">Bab 6.3.1 &middot; Relasi One-to-One (1:1) &amp; Single Row Function</div>
    <h3 style="margin:0 0 6px; font-family:var(--font-display);">1. Status Dompet Player (UPPER &amp; CASE WHEN)</h3>
    <pre class="sql-box"><?= e($sql1) ?></pre>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>nama_player</th>
                    <th>email</th>
                    <th>saldo_dingdong</th>
                    <th>vip_tier</th>
                    <th>status_dompet</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($res1 as $row): ?>
                    <tr>
                        <td><strong><?= e($row['nama_player']) ?></strong></td>
                        <td><?= e($row['email']) ?></td>
                        <td style="color:var(--cyan); font-weight:700;"><?= number_format((int)$row['saldo_dingdong'], 0, ',', '.') ?> Dingdong</td>
                        <td><span class="vip-badge vip-<?= e($row['vip_tier']) ?>"><?= e($row['vip_tier']) ?></span></td>
                        <td><span class="chip chip-green"><?= e($row['status_dompet']) ?></span></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<!-- QUERY 6.3.2 -->
<div class="panel" style="margin-bottom:22px;">
    <div class="section-eyebrow">Bab 6.3.2 &middot; Multi-Tabel JOIN (1:N &amp; M:N) &amp; Aggregate Function</div>
    <h3 style="margin:0 0 6px; font-family:var(--font-display);">2. Laporan Penjualan, Royalti GameDev (80%), Komisi VOXCADE (20%), &amp; Rating</h3>
    <pre class="sql-box"><?= e($sql2) ?></pre>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>nama_studio</th>
                    <th>kategori</th>
                    <th>judul_game</th>
                    <th>total_terjual</th>
                    <th>total_royalti_dev (80%)</th>
                    <th>komisi_voxcade (20%)</th>
                    <th>rata_rata_rating</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($res2 as $row): ?>
                    <tr>
                        <td><strong><?= e($row['nama_studio']) ?></strong></td>
                        <td><?= e($row['kategori']) ?></td>
                        <td><?= e($row['judul_game']) ?></td>
                        <td><?= (int)$row['total_terjual'] ?></td>
                        <td style="color:var(--cyan); font-weight:700;"><?= number_format((int)$row['total_royalti_dev'], 0, ',', '.') ?> Dingdong</td>
                        <td style="color:var(--pink); font-weight:700;"><?= number_format((int)$row['komisi_voxcade'], 0, ',', '.') ?> Dingdong</td>
                        <td><?= $row['rata_rata_rating'] !== null ? e($row['rata_rata_rating']) . ' ★' : 'NULL' ?></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<!-- QUERY 6.3.3 -->
<div class="panel" style="margin-bottom:22px;">
    <div class="section-eyebrow">Bab 6.3.3 &middot; Subquery &middot; Rata-rata Harga Katalog Saat Ini: <?= number_format($avgPrice, 2) ?> Dingdong</div>
    <h3 style="margin:0 0 6px; font-family:var(--font-display);">3. Daftar Game dengan Harga di Atas Rata-Rata Katalog</h3>
    <pre class="sql-box"><?= e($sql3) ?></pre>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>title</th>
                    <th>price_coins (Dingdong)</th>
                    <th>version</th>
                    <th>status</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($res3 as $row): ?>
                    <tr>
                        <td><strong><?= e($row['title']) ?></strong></td>
                        <td style="color:var(--yellow); font-weight:700;"><?= number_format((int)$row['price_coins'], 0, ',', '.') ?> Dingdong</td>
                        <td><code><?= e($row['version']) ?></code></td>
                        <td><span class="chip <?= $row['status'] === 'published' ? 'chip-green' : 'chip-yellow' ?>"><?= e($row['status']) ?></span></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<!-- QUERY 6.3.4 -->
<div class="panel" style="margin-bottom:22px;">
    <div class="section-eyebrow">Bab 6.3.4 &middot; Papan Skor User Tertinggi (arcade_scores INNER JOIN games)</div>
    <h3 style="margin:0 0 6px; font-family:var(--font-display);">4. Peringkat User dengan Skor Paling Tinggi</h3>
    <pre class="sql-box"><?= e($sql4) ?></pre>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Rank</th>
                    <th>username</th>
                    <th>judul_game</th>
                    <th>skor_tertinggi</th>
                    <th>controller</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($res4 as $idx => $row): ?>
                    <tr>
                        <td><span class="rank-badge <?= $idx < 3 ? 'rank-' . ($idx + 1) : '' ?>">#<?= $idx + 1 ?></span></td>
                        <td><strong><?= e($row['username']) ?></strong></td>
                        <td><?= e($row['judul_game']) ?></td>
                        <td style="color:var(--sfc-red); font-family:var(--font-mono); font-weight:800;"><?= number_format((int)$row['skor_tertinggi'], 0, ',', '.') ?></td>
                        <td><?= e($row['controller']) ?></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<!-- QUERY 6.3.5 -->
<div class="panel">
    <div class="section-eyebrow">Bab 6.3.5 &middot; Relasi 1:N Folder Game &amp; Inventaris 120 File PNG (SQL VIEW vw_katalog_game_lengkap)</div>
    <h3 style="margin:0 0 6px; font-family:var(--font-display);">5. Pemetaan Folder per Game &amp; Asset PNG</h3>
    <pre class="sql-box"><?= e($sql5) ?></pre>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>judul_game</th>
                    <th>genre</th>
                    <th>folder_game</th>
                    <th>total_file_png</th>
                    <th>harga_dingdong</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($res5 as $row): ?>
                    <tr>
                        <td>#<?= (int)$row['game_id'] ?></td>
                        <td><strong><?= e($row['judul_game']) ?></strong></td>
                        <td><?= e($row['genre']) ?></td>
                        <td><code><?= e($row['folder_game']) ?>/assets/*.png</code></td>
                        <td><span class="chip chip-cyan"><?= (int)$row['total_file_png'] ?> file PNG</span></td>
                        <td><?= format_coins((int)$row['harga_dingdong']) ?></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<?php require_once 'includes/footer.php'; ?>

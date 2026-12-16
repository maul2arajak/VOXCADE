<?php
/**
 * VOXCADE Store — Python + MySQL Relational SQL Lab (db_voxcade_uas)
 * 100% SQL Relasional (Tanpa NoSQL) untuk Tugas & Laporan UAS Basis Data
 */
require_once 'config/db.php';

// Eksekusi aksi interaktif SQL langsung ke MySQL db_voxcade_uas
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    if (!verify_csrf($_POST['csrf_token'] ?? '')) {
        set_flash('error', 'Token keamanan tidak valid.');
        header('Location: python_sql.php');
        exit;
    }

    $act = $_POST['action'];
    try {
        if ($act === 'sql_insert_score') {
            $uname = trim($_POST['player_name'] ?? 'maulana');
            $gid   = max(1, (int)($_POST['game_id'] ?? 1));
            $sc    = max(10, (int)($_POST['high_score'] ?? 5000));
            $dev   = trim($_POST['input_device'] ?? 'Voxcade Controller');

            $uStmt = $pdo->prepare("SELECT user_id FROM users WHERE username = ? LIMIT 1");
            $uStmt->execute([$uname]);
            $uid = $uStmt->fetchColumn() ?: null;

            $ins = $pdo->prepare("
                INSERT INTO arcade_scores (user_id, game_id, player_name, high_score, input_device)
                VALUES (?, ?, ?, ?, ?)
            ");
            $ins->execute([$uid, $gid, $uname !== '' ? $uname : 'maulana', $sc, $dev]);
            set_flash('success', "SQL INSERT berhasil: Skor $sc oleh '$uname' tercatat di tabel MySQL arcade_scores!");
        } elseif ($act === 'sql_topup_dingdong') {
            $uid = max(1, (int)($_POST['user_id'] ?? 1));
            $amt = max(100, min(50000, (int)($_POST['amount'] ?? 1000)));

            $pdo->beginTransaction();
            $curStmt = $pdo->prepare("SELECT wallet_id, coin_balance FROM user_wallets WHERE user_id = ? FOR UPDATE");
            $curStmt->execute([$uid]);
            $wRow = $curStmt->fetch();
            $newBal = (int)($wRow['coin_balance'] ?? 0) + $amt;
            $newTier = calculate_vip_tier($newBal);

            $pdo->prepare("
                UPDATE user_wallets
                SET coin_balance = ?, vip_tier = ?, last_topup_at = NOW()
                WHERE user_id = ?
            ")->execute([$newBal, $newTier, $uid]);

            if (!empty($wRow['wallet_id'])) {
                $pdo->prepare("
                    INSERT INTO wallet_topups (wallet_id, user_id, dingdong_amount, payment_channel)
                    VALUES (?, ?, ?, 'Python SQL Lab')
                ")->execute([(int)$wRow['wallet_id'], $uid, $amt]);
            }
            $pdo->commit();

            set_flash('success', "SQL UPDATE berhasil: +$amt Koin Dingdong ditambahkan (Saldo baru: $newBal Dingdong, Tier: " . strtoupper($newTier) . ").");
        } elseif ($act === 'sql_delete_score') {
            $sid = max(1, (int)($_POST['score_id'] ?? 0));
            $del = $pdo->prepare("DELETE FROM arcade_scores WHERE score_id = ?");
            $del->execute([$sid]);
            set_flash('success', "SQL DELETE berhasil: Data skor #$sid telah dihapus dari tabel arcade_scores.");
        }
    } catch (Throwable $ex) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        set_flash('error', 'SQL Error: ' . $ex->getMessage());
    }
    header('Location: python_sql.php');
    exit;
}

// Ambil data live langsung dari MySQL db_voxcade_uas
$allGamesList = $pdo->query("SELECT game_id, title FROM games WHERE status = 'published' ORDER BY game_id ASC")->fetchAll();
$allUsersList = $pdo->query("
    SELECT u.user_id, u.username, w.coin_balance, w.vip_tier
    FROM users u
    INNER JOIN user_wallets w ON u.user_id = w.user_id
    WHERE u.account_status = 'active'
    ORDER BY u.user_id ASC
")->fetchAll();

$topScoresSql = "SELECT
    MAX(s.score_id) AS score_id,
    s.player_name AS username,
    COALESCE(w.vip_tier, 'bronze') AS vip_tier,
    g.title AS judul_game,
    MAX(s.high_score) AS skor_tertinggi,
    s.input_device AS controller,
    DATE_FORMAT(MAX(s.achieved_at), '%Y-%m-%d %H:%i') AS waktu
FROM arcade_scores s
INNER JOIN games g ON s.game_id = g.game_id
LEFT JOIN users u ON s.user_id = u.user_id
LEFT JOIN user_wallets w ON u.user_id = w.user_id
GROUP BY s.player_name, w.vip_tier, g.title, s.input_device
ORDER BY skor_tertinggi DESC
LIMIT 12;";
$topScoresRows = $pdo->query($topScoresSql)->fetchAll();

$aggGenreSql = "SELECT
    c.category_name AS genre,
    COUNT(DISTINCT g.game_id) AS total_game,
    MIN(g.price_coins) AS harga_min,
    MAX(g.price_coins) AS harga_max,
    ROUND(AVG(g.price_coins), 1) AS rata_harga,
    COALESCE(MAX(s.high_score), 0) AS rekor_skor_genre,
    COUNT(DISTINCT ga.asset_id) AS total_asset_png
FROM categories c
INNER JOIN games g ON c.category_id = g.category_id
LEFT JOIN arcade_scores s ON g.game_id = s.game_id
LEFT JOIN game_assets ga ON g.game_id = ga.game_id
WHERE g.status = 'published'
GROUP BY c.category_id, c.category_name
HAVING COUNT(DISTINCT g.game_id) >= 1
ORDER BY total_game DESC, rekor_skor_genre DESC;";
$aggGenreRows = $pdo->query($aggGenreSql)->fetchAll();

$pageTitle = 'Python + MySQL SQL Client — VOXCADE';
$activeNav = 'pythonsql';
require_once 'includes/header.php';
?>

<div class="section-head" style="margin-top:0;">
    <div>
        <div class="section-eyebrow">Integrasi Multi-Bahasa &middot; PHP + Python 3 + MySQL Relasional</div>
        <h2 class="section-title">Python SQL Client &mdash; <code>db_voxcade_uas</code></h2>
    </div>
    <span class="chip chip-green">MySQL Port <?= (int)$active_port ?> &middot; 100% SQL Relasional</span>
</div>

<!-- CARA MENJALANKAN PYTHON + MYSQL DI TERMINAL UNTUK LAPORAN UAS -->
<div class="panel" style="margin-bottom:20px;">
    <div class="section-eyebrow">Siap Screenshot Laporan UAS Basis Data</div>
    <h3 style="margin:0 0 8px;">Jalankan Program Python SQL Langsung ke Database MySQL</h3>
    <p style="margin:0 0 10px; font-size:0.88rem; color:var(--muted);">
        File <code>voxcade_store/python_sql/voxcade_mysql.py</code> terhubung langsung ke server MySQL XAMPP (<code>db_voxcade_uas</code>) tanpa memerlukan instalasi modul tambahan maupun NoSQL. Anda dapat klik dua kali <code>JALANKAN_PYTHON_SQL.bat</code> atau jalankan perintah berikut di Terminal VS Code:
    </p>
    <pre class="sql-box" style="margin-bottom:0;">python voxcade_store/python_sql/voxcade_mysql.py</pre>
</div>

<div class="two-col" style="margin-bottom:22px;">
    <!-- FORM 1: SQL INSERT SKOR TERTINGGI USER -->
    <div class="panel">
        <div class="section-eyebrow">DML SQL &middot; INSERT INTO arcade_scores</div>
        <h3 style="margin:0 0 12px;">Catat Skor User ke Tabel MySQL</h3>
        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
            <input type="hidden" name="action" value="sql_insert_score">

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                <div class="form-group">
                    <label>Username Player</label>
                    <input type="text" name="player_name" class="form-control" value="maulana" required>
                </div>
                <div class="form-group">
                    <label>Perangkat Controller</label>
                    <select name="input_device" class="form-control">
                        <option value="Voxcade Controller">Voxcade Controller</option>
                        <option value="Xbox Gamepad">Xbox Gamepad</option>
                        <option value="Keyboard">Keyboard</option>
                    </select>
                </div>
            </div>

            <div style="display:grid; grid-template-columns:1.5fr 1fr; gap:10px;">
                <div class="form-group">
                    <label>Pilih Game (Foreign Key game_id)</label>
                    <select name="game_id" class="form-control">
                        <?php foreach ($allGamesList as $gl): ?>
                            <option value="<?= (int)$gl['game_id'] ?>">#<?= (int)$gl['game_id'] ?> &mdash; <?= e($gl['title']) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
                <div class="form-group">
                    <label>Skor</label>
                    <input type="number" name="high_score" class="form-control" value="6850" min="10" required>
                </div>
            </div>

            <button type="submit" class="btn btn-primary btn-block">Eksekusi SQL INSERT Skor</button>
        </form>
    </div>

    <!-- FORM 2: SQL UPDATE DOMPET KOIN DINGDONG -->
    <div class="panel">
        <div class="section-eyebrow">DML SQL &middot; UPDATE user_wallets (ACID Transaction)</div>
        <h3 style="margin:0 0 12px;">Top-Up Koin Dingdong Player</h3>
        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
            <input type="hidden" name="action" value="sql_topup_dingdong">

            <div class="form-group">
                <label>Pilih Akun Player (Relasi 1:1 users &harr; user_wallets)</label>
                <select name="user_id" class="form-control">
                    <?php foreach ($allUsersList as $ul): ?>
                        <option value="<?= (int)$ul['user_id'] ?>">
                            <?= e($ul['username']) ?> &mdash; Saldo: <?= number_format((int)$ul['coin_balance'], 0, ',', '.') ?> Dingdong (<?= e(strtoupper($ul['vip_tier'])) ?>)
                        </option>
                    <?php endforeach; ?>
                </select>
            </div>

            <div class="form-group">
                <label>Tambah Koin Dingdong</label>
                <input type="number" name="amount" class="form-control" value="1000" min="100" max="50000" required>
            </div>

            <button type="submit" class="btn btn-buy btn-block">Eksekusi SQL UPDATE Koin Dingdong</button>
        </form>
    </div>
</div>

<!-- HASIL QUERY LIVE TABEL SKOR USER TERTINGGI (MYSQL) -->
<div class="panel" style="margin-bottom:22px;">
    <div class="section-eyebrow">Live DQL &middot; INNER JOIN + LEFT JOIN + MAX() + GROUP BY</div>
    <h3 style="margin:0 0 6px;">Tabel Peringkat Skor User Paling Tinggi (<code>arcade_scores</code>)</h3>
    <pre class="sql-box"><?= e($topScoresSql) ?></pre>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Rank</th>
                    <th>User Pemain</th>
                    <th>VIP Tier</th>
                    <th>Judul Game</th>
                    <th>Skor Tertinggi</th>
                    <th>Controller</th>
                    <th>Waktu</th>
                    <th>CRUD DELETE</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($topScoresRows as $idx => $r): ?>
                    <?php $rk = $idx + 1; $rkCls = $rk <= 3 ? 'rank-' . $rk : ''; ?>
                    <tr>
                        <td><span class="rank-badge <?= $rkCls ?>">#<?= $rk ?></span></td>
                        <td><strong><?= e($r['username']) ?></strong></td>
                        <td><span class="vip-badge vip-<?= e($r['vip_tier']) ?>"><?= e($r['vip_tier']) ?></span></td>
                        <td><?= e($r['judul_game']) ?></td>
                        <td style="font-family:var(--font-mono); font-weight:800; color:var(--sfc-red);"><?= number_format((int)$r['skor_tertinggi'], 0, ',', '.') ?></td>
                        <td><?= e($r['controller']) ?></td>
                        <td style="font-family:var(--font-mono); font-size:0.76rem; color:var(--soft);"><?= e($r['waktu']) ?></td>
                        <td>
                            <form method="POST" style="display:inline;" onsubmit="return confirm('Hapus skor #<?= (int)$r['score_id'] ?>?');">
                                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>">
                                <input type="hidden" name="action" value="sql_delete_score">
                                <input type="hidden" name="score_id" value="<?= (int)$r['score_id'] ?>">
                                <button type="submit" class="btn btn-danger btn-sm">Hapus</button>
                            </form>
                        </td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<!-- HASIL QUERY AGGREGATES LENGKAP PER GENRE -->
<div class="panel" style="margin-bottom:22px;">
    <div class="section-eyebrow">SQL Aggregates &middot; COUNT, MIN, MAX, AVG, GROUP BY, HAVING (12 Tabel)</div>
    <h3 style="margin:0 0 6px;">Analitik Agregasi 7 Genre &amp; 120 Asset PNG</h3>
    <pre class="sql-box"><?= e($aggGenreSql) ?></pre>
    <div class="table-wrap">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Genre</th>
                    <th>Total Game</th>
                    <th>Harga Min</th>
                    <th>Harga Max</th>
                    <th>Rata-Rata Harga</th>
                    <th>Rekor Skor Genre</th>
                    <th>Total File PNG</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($aggGenreRows as $ag): ?>
                    <tr>
                        <td><strong><?= e($ag['genre']) ?></strong></td>
                        <td><?= (int)$ag['total_game'] ?></td>
                        <td><?= format_coins((int)$ag['harga_min']) ?></td>
                        <td><?= format_coins((int)$ag['harga_max']) ?></td>
                        <td><?= number_format((float)$ag['rata_harga'], 1, ',', '.') ?> Dingdong</td>
                        <td style="font-family:var(--font-mono); font-weight:800; color:var(--sfc-red);"><?= number_format((int)$ag['rekor_skor_genre'], 0, ',', '.') ?></td>
                        <td><span class="chip chip-cyan"><?= (int)$ag['total_asset_png'] ?> PNG</span></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>

<!-- CUPLIKAN KODE PYTHON SQL UNTUK BAB IMPLEMENTASI LAPORAN -->
<div class="panel">
    <div class="section-eyebrow">Kode Program Python + MySQL (python_sql/voxcade_mysql.py)</div>
    <h3 style="margin:0 0 8px;">Cuplikan Query Relasional Python ke <code>db_voxcade_uas</code></h3>
<pre class="sql-box">from voxcade_mysql import VoxcadeMySQLEngine

db = VoxcadeMySQLEngine()  # Terhubung ke MySQL 127.0.0.1 (db_voxcade_uas)

# 1. Query Relasi 1:1 Dompet Koin Dingdong &amp; VIP Player
wallets = db.q_player_wallets()

# 2. Query Papan Skor User Tertinggi (arcade_scores INNER JOIN games)
leaders = db.q_top_user_scores(limit=10)

# 3. Insert Skor Baru dari Sesi Voxcade Controller ke MySQL
db.insert_arcade_score(username="maulana", game_id=1, score=7450, device="Voxcade Controller")
db.close()</pre>
</div>

<?php require_once 'includes/footer.php'; ?>

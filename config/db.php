<?php
/**
 * Konfigurasi Database & Helper Multi-Aktor VOXCADE Store v2.0
 * Terhubung ke database MySQL: db_voxcade_uas (12 tabel relasional 3NF + 4 VIEW)
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$host = '127.0.0.1';
$db   = 'db_voxcade_uas';
$user = 'root';
$pass = '';
$charset = 'utf8mb4';

$options = [
    PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES   => false,
];

$pdo = null;
$active_port = null;
foreach ([3307, 3306] as $port) {
    try {
        $dsn = "mysql:host=$host;port=$port;dbname=$db;charset=$charset";
        $pdo = new PDO($dsn, $user, $pass, $options);
        $active_port = $port;
        break;
    } catch (\PDOException $e) {
        continue;
    }
}

if (!$pdo) {
    http_response_code(500);
    die("<div style='background:#1A1A1D;color:#fdf7f2;font-family:system-ui,sans-serif;padding:48px;max-width:680px;margin:40px auto;border-radius:16px;border:1px solid rgba(230,0,18,0.45);'>
        <h2 style='color:#E60012;margin-top:0;'>Koneksi Database db_voxcade_uas Gagal</h2>
        <p>Pastikan <b>MySQL di XAMPP</b> (port 3307 atau 3306) sudah berjalan, lalu import file <code>database/db_voxcade_uas.sql</code> melalui phpMyAdmin.</p>
    </div>");
}

// --- Sinkronisasi Otomatis Katalog 30 Game Retro (Idempotent) ---
function ensure_retro_catalog_30(PDO $pdo): void {
    if (!empty($_SESSION['vox_catalog30_ready'])) {
        return;
    }
    try {
        $extraCats = [
            ['Horror',  'horror',  'Game survival horor malam, analog VHS, dan kastil angker'],
            ['Fighter', 'fighter', 'Game pertarungan bela diri 1v1, samurai, tinju, dan beat-em-up'],
            ['Racing',  'racing',  'Game balap jalan raya dan motocross kecepatan tinggi'],
            ['Puzzle',  'puzzle',  'Game susun balok dan strategi teka-teki arkade klasik'],
        ];
        $cStmt = $pdo->prepare("INSERT IGNORE INTO categories (category_name, slug, description) VALUES (?, ?, ?)");
        foreach ($extraCats as $ec) {
            $cStmt->execute($ec);
        }

        $catMap = [];
        foreach ($pdo->query("SELECT category_id, slug FROM categories")->fetchAll() as $r) {
            $catMap[$r['slug']] = (int)$r['category_id'];
        }

        $p = $catMap['platformer'] ?? 1;
        $a = $catMap['arcade'] ?? 2;
        $s = $catMap['shooter'] ?? 3;
        $h = $catMap['horror'] ?? 2;
        $f = $catMap['fighter'] ?? 2;
        $rc = $catMap['racing'] ?? 2;
        $pz = $catMap['puzzle'] ?? 2;

        $legacyFixes = [
            ['Super Vox Bros DX',    'assets/img/cover-voxbros.svg', $p],
            ['Neon Coin Catcher',    'assets/img/cover-catcher.svg', $a],
            ['Galactic CRT Blaster', 'assets/img/cover-shooter.svg', $s],
            ['Cyber Dungeon 88',     'assets/img/cover-dungeon.svg', $p],
            ['Turbo Pixel Drift',    'assets/img/cover-drift.svg',   $rc],
        ];
        $uStmt = $pdo->prepare("UPDATE games SET thumbnail_path = ?, category_id = ?, status = 'published', approved_by_admin_id = COALESCE(approved_by_admin_id, 1) WHERE title = ?");
        foreach ($legacyFixes as $lf) {
            $uStmt->execute([$lf[1], $lf[2], $lf[0]]);
        }

        $allThirty = [
            // Platformer (5)
            [1, $p,  1, 'Kong Vines 1982',        500, '1.0.2', 'assets/img/cover-jungle.svg'],
            [2, $p,  2, 'Frost Peak Climber',     550, '1.1.0', 'assets/img/cover-iceclimber.svg'],
            [3, $p,  1, 'Chrono Gravity Flip',    650, '1.2.0', 'assets/img/cover-gravity.svg'],
            // Horror (5)
            [1, $h,  1, 'Haunted Manor 1989',     800, '1.1.0', 'assets/img/cover-manor.svg'],
            [2, $h,  1, 'Midnight Zombie Ward',   850, '1.0.2', 'assets/img/cover-zombie.svg'],
            [3, $h,  2, 'Cursed Crypt Exorcist',  700, '1.3.0', 'assets/img/cover-crypt.svg'],
            [2, $h,  1, 'VHS Tape Anomaly',       900, '1.0.9', 'assets/img/cover-vhs.svg'],
            [1, $h,  2, 'Crimson Moon Survivors', 950, '1.4.0', 'assets/img/cover-vampire.svg'],
            // Fighter (4)
            [1, $f,  1, 'Street Dojo Fighter II', 950, '2.1.0', 'assets/img/cover-fighter.svg'],
            [3, $f,  2, 'Iron Fist Alley',        750, '1.0.5', 'assets/img/cover-brawler.svg'],
            [2, $f,  1, 'Samurai Bushido Duel',   900, '1.2.2', 'assets/img/cover-samurai.svg'],
            [3, $f,  2, 'Knockout Ring 87',       800, '1.1.0', 'assets/img/cover-boxing.svg'],
            // Shooter (7)
            [2, $s,  1, 'Contra Force Commando',  900, '1.4.0', 'assets/img/cover-commando.svg'],
            [1, $s,  2, 'Steel Tank 1990',        650, '1.2.1', 'assets/img/cover-tank.svg'],
            [2, $s,  1, 'Sky Viper 1943',         800, '1.1.4', 'assets/img/cover-skyviper.svg'],
            [3, $s,  1, 'Vector Meteor Storm',    500, '1.0.3', 'assets/img/cover-asteroids.svg'],
            [1, $s,  2, 'Moon Patrol Buggy',      600, '1.1.1', 'assets/img/cover-moonbuggy.svg'],
            [2, $s,  1, 'Deep Sea Sub Hunt',      700, '1.0.6', 'assets/img/cover-subhunt.svg'],
            // Racing (2)
            [3, $rc, 1, 'Excite Moto Stunt',      650, '1.0.4', 'assets/img/cover-moto.svg'],
            // Arcade & Puzzle (7)
            [3, $a,  1, 'Super Brick Breaker',      0, '1.0.0', 'assets/img/cover-arkanoid.svg'],
            [1, $a,  2, 'Chomp Maze 84',          550, '1.0.8', 'assets/img/cover-chomp.svg'],
            [2, $a,  1, 'Pixel River Hopper',       0, '1.0.2', 'assets/img/cover-frogger.svg'],
            [3, $a,  2, 'Dynablaster Maze',       750, '1.2.0', 'assets/img/cover-bomber.svg'],
            [1, $a,  1, 'Cyber Ouroboros DX',     450, '1.1.5', 'assets/img/cover-snake.svg'],
            [3, $pz, 1, 'Vox Block Stacker',      450, '1.5.0', 'assets/img/cover-blocks.svg'],
        ];

        $chkStmt = $pdo->prepare("SELECT COUNT(*) FROM games WHERE title = ?");
        $insStmt = $pdo->prepare("
            INSERT INTO games (developer_id, category_id, approved_by_admin_id, title, price_coins, version, status, thumbnail_path)
            VALUES (?, ?, ?, ?, ?, ?, 'published', ?)
        ");
        foreach ($allThirty as $ng) {
            $chkStmt->execute([$ng[3]]);
            if ((int)$chkStmt->fetchColumn() === 0) {
                $insStmt->execute($ng);
            }
        }
        $_SESSION['vox_catalog30_ready'] = true;
    } catch (Throwable $e) {
    }
}
ensure_retro_catalog_30($pdo);

// --- Tabel Relasional MySQL arcade_scores (Papan Skor User Tertinggi) ---
function ensure_arcade_scores_table(PDO $pdo): void {
    if (!empty($_SESSION['vox_scores_sql_ready'])) {
        return;
    }
    try {
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS arcade_scores (
                score_id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NULL,
                game_id INT NOT NULL,
                player_name VARCHAR(50) NOT NULL,
                high_score INT NOT NULL DEFAULT 0,
                input_device VARCHAR(40) NOT NULL DEFAULT 'Voxcade Controller',
                achieved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_vox_score_user FOREIGN KEY (user_id)
                    REFERENCES users(user_id) ON DELETE SET NULL,
                CONSTRAINT fk_vox_score_game FOREIGN KEY (game_id)
                    REFERENCES games(game_id) ON DELETE CASCADE
            ) ENGINE=InnoDB
        ");

        $cnt = (int)$pdo->query("SELECT COUNT(*) FROM arcade_scores")->fetchColumn();
        if ($cnt === 0) {
            $users = $pdo->query("SELECT user_id, username FROM users WHERE account_status = 'active' ORDER BY user_id ASC")->fetchAll();
            $games = $pdo->query("SELECT game_id FROM games ORDER BY game_id ASC")->fetchAll();

            $ins = $pdo->prepare("
                INSERT INTO arcade_scores (user_id, game_id, player_name, high_score, input_device, achieved_at)
                VALUES (?, ?, ?, ?, ?, DATE_SUB(NOW(), INTERVAL ? MINUTE))
            ");

            $rivals = [
                ['uid' => $users[0]['user_id'] ?? null, 'name' => $users[0]['username'] ?? 'maulana', 'base' => 4200, 'dev' => 'Voxcade USB'],
                ['uid' => $users[1]['user_id'] ?? null, 'name' => $users[1]['username'] ?? 'bintang', 'base' => 3450, 'dev' => 'Xbox Gamepad'],
                ['uid' => $users[2]['user_id'] ?? null, 'name' => $users[2]['username'] ?? 'lintar',  'base' => 2750, 'dev' => 'Keyboard'],
                ['uid' => null,                         'name' => 'rizky_dingdong',                   'base' => 2150, 'dev' => 'Voxcade USB'],
                ['uid' => null,                         'name' => 'nadia_retro',                      'base' => 1680, 'dev' => 'Xbox Gamepad'],
            ];

            foreach ($games as $idx => $gRow) {
                $gid = (int)$gRow['game_id'];
                foreach ($rivals as $rIdx => $rv) {
                    $variance = (($gid * 137 + $rIdx * 89) % 750);
                    $sc = $rv['base'] + $variance;
                    $minsAgo = ($gid * 11 + $rIdx * 23) % 720 + 5;
                    $ins->execute([$rv['uid'], $gid, $rv['name'], $sc, $rv['dev'], $minsAgo]);
                }
            }
        }
        $_SESSION['vox_scores_sql_ready'] = true;
    } catch (Throwable $e) {
    }
}
ensure_arcade_scores_table($pdo);

// --- Kolom Foto Profil User (avatar_path) Otomatis ---
function ensure_user_avatar_column(PDO $pdo): void {
    if (!empty($_SESSION['vox_avatar_col_ready'])) {
        return;
    }
    try {
        $colChk = $pdo->query("SHOW COLUMNS FROM users LIKE 'avatar_path'")->fetch();
        if (!$colChk) {
            $pdo->exec("ALTER TABLE users ADD COLUMN avatar_path VARCHAR(255) NULL AFTER email");
        }
        $lpChk = $pdo->query("SHOW COLUMNS FROM users LIKE 'last_played_game_id'")->fetch();
        if (!$lpChk) {
            $pdo->exec("ALTER TABLE users ADD COLUMN last_played_game_id INT NULL AFTER avatar_path");
        }
        $pdo->exec("UPDATE users SET avatar_path = 'assets/img/avatars/avatar-1.svg' WHERE user_id = 1 AND (avatar_path IS NULL OR avatar_path = '')");
        $pdo->exec("UPDATE users SET avatar_path = 'assets/img/avatars/avatar-2.svg' WHERE user_id = 2 AND (avatar_path IS NULL OR avatar_path = '')");
        $pdo->exec("UPDATE users SET avatar_path = 'assets/img/avatars/avatar-3.svg' WHERE user_id = 3 AND (avatar_path IS NULL OR avatar_path = '')");
        $_SESSION['vox_avatar_col_ready'] = true;
    } catch (Throwable $e) {
    }
}
ensure_user_avatar_column($pdo);

// --- Sinkronisasi Otomatis Skema 12 Tabel Relasional (folder_path, game_assets 120 PNG, wallet_topups, & 4 SQL VIEW) ---
function ensure_extended_sql_12_tables(PDO $pdo): void {
    if (!empty($_SESSION['vox_sql12_ready'])) {
        return;
    }
    try {
        // 1. Kolom folder_path pada tabel games
        $fpChk = $pdo->query("SHOW COLUMNS FROM games LIKE 'folder_path'")->fetch();
        if (!$fpChk) {
            $pdo->exec("ALTER TABLE games ADD COLUMN folder_path VARCHAR(160) NOT NULL DEFAULT 'games/platformer/super-vox-bros' AFTER title");
        }

        $folderMap = [
            'Super Vox Bros DX'      => 'games/platformer/super-vox-bros',
            'Neon Coin Catcher'      => 'games/arcade/neon-coin-catcher',
            'Galactic CRT Blaster'   => 'games/shooter/galactic-crt-blaster',
            'Cyber Dungeon 88'       => 'games/platformer/cyber-dungeon',
            'Turbo Pixel Drift'      => 'games/racing/turbo-pixel-drift',
            'Haunted Manor 1989'     => 'games/horror/haunted-manor',
            'Midnight Zombie Ward'   => 'games/horror/midnight-zombie-ward',
            'Cursed Crypt Exorcist'  => 'games/horror/cursed-crypt',
            'Street Dojo Fighter II' => 'games/fighter/street-dojo-fighter',
            'Iron Fist Alley'        => 'games/fighter/iron-fist-alley',
            'Contra Force Commando'  => 'games/shooter/contra-commando',
            'Steel Tank 1990'        => 'games/shooter/steel-tank-1990',
            'Sky Viper 1943'         => 'games/shooter/sky-viper-1943',
            'Super Brick Breaker'    => 'games/arcade/super-brick-breaker',
            'Chomp Maze 84'          => 'games/arcade/chomp-maze-84',
            'Vox Block Stacker'      => 'games/puzzle/vox-block-stacker',
            'Kong Vines 1982'        => 'games/platformer/kong-vines',
            'Frost Peak Climber'     => 'games/platformer/frost-peak-climber',
            'Chrono Gravity Flip'    => 'games/platformer/chrono-gravity-flip',
            'VHS Tape Anomaly'       => 'games/horror/vhs-tape-anomaly',
            'Crimson Moon Survivors' => 'games/horror/crimson-survivors',
            'Samurai Bushido Duel'   => 'games/fighter/samurai-bushido-duel',
            'Knockout Ring 87'       => 'games/fighter/knockout-ring',
            'Vector Meteor Storm'    => 'games/shooter/vector-meteor-storm',
            'Moon Patrol Buggy'      => 'games/shooter/moon-patrol-buggy',
            'Deep Sea Sub Hunt'      => 'games/shooter/deep-sea-sub-hunt',
            'Excite Moto Stunt'      => 'games/racing/excite-moto-stunt',
            'Pixel River Hopper'     => 'games/arcade/pixel-river-hopper',
            'Dynablaster Maze'       => 'games/arcade/dynablaster-maze',
            'Cyber Ouroboros DX'     => 'games/arcade/cyber-ouroboros',
        ];
        $fpStmt = $pdo->prepare("UPDATE games SET folder_path = ? WHERE title = ?");
        foreach ($folderMap as $gTitle => $gFolder) {
            $fpStmt->execute([$gFolder, $gTitle]);
        }

        // 2. Tabel ke-11: game_assets (Inventaris 120 file .png per game)
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS game_assets (
                asset_id INT AUTO_INCREMENT PRIMARY KEY,
                game_id INT NOT NULL,
                asset_type ENUM('background', 'player_sprite', 'enemy_sprite', 'tileset') NOT NULL,
                file_path VARCHAR(255) NOT NULL,
                width_px SMALLINT NOT NULL DEFAULT 32,
                height_px SMALLINT NOT NULL DEFAULT 16,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY uq_game_asset_type (game_id, asset_type),
                CONSTRAINT fk_vox_asset_game FOREIGN KEY (game_id)
                    REFERENCES games(game_id) ON DELETE CASCADE
            ) ENGINE=InnoDB
        ");

        $assetCnt = (int)$pdo->query("SELECT COUNT(*) FROM game_assets")->fetchColumn();
        if ($assetCnt < 120) {
            $allGames = $pdo->query("SELECT game_id, folder_path FROM games ORDER BY game_id ASC")->fetchAll();
            $insAsset = $pdo->prepare("
                INSERT IGNORE INTO game_assets (game_id, asset_type, file_path, width_px, height_px)
                VALUES (?, ?, ?, ?, ?)
            ");
            foreach ($allGames as $gRow) {
                $gid = (int)$gRow['game_id'];
                $dir = rtrim((string)$gRow['folder_path'], '/');
                $insAsset->execute([$gid, 'background',    "{$dir}/assets/bg.png",     320, 180]);
                $insAsset->execute([$gid, 'player_sprite', "{$dir}/assets/player.png",  32,  16]);
                $insAsset->execute([$gid, 'enemy_sprite',  "{$dir}/assets/enemy.png",   32,  16]);
                $insAsset->execute([$gid, 'tileset',       "{$dir}/assets/tiles.png",   64,  16]);
            }
        }

        // 3. Tabel ke-12: wallet_topups (Riwayat Isi Ulang Koin Dingdong)
        $pdo->exec("
            CREATE TABLE IF NOT EXISTS wallet_topups (
                topup_id INT AUTO_INCREMENT PRIMARY KEY,
                wallet_id INT NOT NULL,
                user_id INT NOT NULL,
                dingdong_amount INT NOT NULL,
                payment_channel VARCHAR(50) NOT NULL DEFAULT 'Terminal Dingdong',
                topup_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT fk_vox_topup_wallet FOREIGN KEY (wallet_id)
                    REFERENCES user_wallets(wallet_id) ON DELETE CASCADE,
                CONSTRAINT fk_vox_topup_user FOREIGN KEY (user_id)
                    REFERENCES users(user_id) ON DELETE CASCADE
            ) ENGINE=InnoDB
        ");

        $topupCnt = (int)$pdo->query("SELECT COUNT(*) FROM wallet_topups")->fetchColumn();
        if ($topupCnt === 0) {
            $wRows = $pdo->query("SELECT wallet_id, user_id FROM user_wallets ORDER BY wallet_id ASC LIMIT 3")->fetchAll();
            $insTop = $pdo->prepare("
                INSERT INTO wallet_topups (wallet_id, user_id, dingdong_amount, payment_channel)
                VALUES (?, ?, ?, ?)
            ");
            $seedAmounts = [1500, 1000, 500];
            $seedChannels = ['QRIS Arkade', 'Voucher Dingdong', 'Transfer Bank'];
            foreach ($wRows as $idx => $wr) {
                $insTop->execute([
                    (int)$wr['wallet_id'],
                    (int)$wr['user_id'],
                    $seedAmounts[$idx % count($seedAmounts)],
                    $seedChannels[$idx % count($seedChannels)],
                ]);
            }
        }

        // 4. Empat SQL VIEW Analitik Laporan Basis Data
        $pdo->exec("
            CREATE OR REPLACE VIEW vw_katalog_game_lengkap AS
            SELECT
                g.game_id,
                g.title AS judul_game,
                c.category_name AS genre,
                d.studio_name AS studio,
                g.folder_path AS folder_game,
                g.price_coins AS harga_dingdong,
                COUNT(DISTINCT ga.asset_id) AS total_file_png,
                COALESCE(ROUND(AVG(r.rating), 2), 0) AS rata_rating,
                g.version,
                g.status
            FROM games g
            INNER JOIN categories c ON g.category_id = c.category_id
            INNER JOIN developers d ON g.developer_id = d.developer_id
            LEFT JOIN game_assets ga ON g.game_id = ga.game_id
            LEFT JOIN reviews r ON g.game_id = r.game_id
            GROUP BY g.game_id, g.title, c.category_name, d.studio_name, g.folder_path, g.price_coins, g.version, g.status
        ");

        $pdo->exec("
            CREATE OR REPLACE VIEW vw_papan_skor_tertinggi AS
            SELECT
                g.game_id,
                g.title AS judul_game,
                c.category_name AS genre,
                s.player_name AS pemain,
                MAX(s.high_score) AS rekor_skor,
                MAX(s.achieved_at) AS waktu_rekor
            FROM arcade_scores s
            INNER JOIN games g ON s.game_id = g.game_id
            INNER JOIN categories c ON g.category_id = c.category_id
            GROUP BY g.game_id, g.title, c.category_name, s.player_name
        ");

        $pdo->exec("
            CREATE OR REPLACE VIEW vw_laporan_royalti_studio AS
            SELECT
                d.developer_id,
                d.studio_name AS nama_studio,
                COUNT(DISTINCT g.game_id) AS jumlah_game,
                COUNT(DISTINCT t.transaction_id) AS lisensi_terjual,
                COALESCE(SUM(t.coin_amount), 0) AS omzet_kotor_dingdong,
                COALESCE(SUM(t.developer_share), 0) AS royalti_studio_80,
                COALESCE(SUM(t.platform_share), 0) AS komisi_platform_20
            FROM developers d
            LEFT JOIN games g ON d.developer_id = g.developer_id
            LEFT JOIN transactions t ON g.game_id = t.game_id
            GROUP BY d.developer_id, d.studio_name
        ");

        $pdo->exec("
            CREATE OR REPLACE VIEW vw_dompet_dan_riwayat_topup AS
            SELECT
                u.user_id,
                u.username,
                u.email,
                w.coin_balance AS saldo_dingdong,
                COUNT(wt.topup_id) AS frekuensi_topup,
                COALESCE(SUM(wt.dingdong_amount), 0) AS total_akumulasi_topup,
                w.last_topup_at
            FROM users u
            INNER JOIN user_wallets w ON u.user_id = w.user_id
            LEFT JOIN wallet_topups wt ON w.wallet_id = wt.wallet_id
            GROUP BY u.user_id, u.username, u.email, w.coin_balance, w.last_topup_at
        ");

        $_SESSION['vox_sql12_ready'] = true;
    } catch (Throwable $e) {
    }
}
ensure_extended_sql_12_tables($pdo);

function resolve_user_avatar(?string $avatarPath, string $username = ''): string {
    $p = trim((string)$avatarPath);
    if ($p !== '') {
        return $p;
    }
    $hash = abs(crc32(strtolower(trim($username))));
    $idx = ($hash % 6) + 1;
    return "assets/img/avatars/avatar-{$idx}.svg";
}

// --- Helper Keamanan (CSRF & XSS) ---
function csrf_token(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(?string $token): bool {
    return isset($_SESSION['csrf_token']) && is_string($token) && hash_equals($_SESSION['csrf_token'], $token);
}

function e(?string $str): string {
    return htmlspecialchars((string)$str, ENT_QUOTES, 'UTF-8');
}

// --- Helper Flash Message ---
function set_flash(string $type, string $message): void {
    $_SESSION['flash'] = ['type' => $type, 'message' => $message];
}

function get_flash(): ?array {
    if (!empty($_SESSION['flash'])) {
        $flash = $_SESSION['flash'];
        unset($_SESSION['flash']);
        return $flash;
    }
    return null;
}

// --- Helper Password (Bcrypt + fallback demo untuk akun seed Laporan) ---
function verify_demo_or_hash(string $input, string $storedHash): bool {
    if (password_verify($input, $storedHash)) {
        return true;
    }
    // Akun seed dari Laporan Bab 6.2 memakai placeholder hash ($2y$10$hash...)
    if (str_starts_with($storedHash, '$2y$10$hash') && $input === 'voxcade123') {
        return true;
    }
    return false;
}

// --- Helper VIP Tier berdasarkan saldo Arcade Coin ---
function calculate_vip_tier(int $balance): string {
    if ($balance >= 2000) return 'gold';
    if ($balance >= 1000) return 'silver';
    return 'bronze';
}

// --- Helper Format Koin Dingdong & Bintang ---
function format_coins(int $coins): string {
    return $coins <= 0 ? 'Gratis' : number_format($coins, 0, ',', '.') . ' Dingdong';
}

function render_stars(float $avg): string {
    $full = (int)floor($avg);
    $html = '<span class="stars" title="' . number_format($avg, 1) . ' / 5">';
    for ($i = 1; $i <= 5; $i++) {
        $html .= $i <= $full ? '<span class="star-on">★</span>' : '<span class="star-off">★</span>';
    }
    $html .= '</span>';
    return $html;
}

// --- Helper Cover Cartridge Pixel-Art (30 Game Retro) ---
function resolve_game_cover(array $game): string {
    $thumb = trim((string)($game['thumbnail_path'] ?? ''));
    if ($thumb !== '' && str_ends_with(strtolower($thumb), '.svg')) {
        return $thumb;
    }
    $hay = strtolower(($game['title'] ?? '') . ' ' . ($game['category_name'] ?? '') . ' ' . ($game['category_slug'] ?? ''));
    $map = [
        'kong'       => 'assets/img/cover-jungle.svg',
        'frost'      => 'assets/img/cover-iceclimber.svg',
        'climber'    => 'assets/img/cover-iceclimber.svg',
        'gravity'    => 'assets/img/cover-gravity.svg',
        'vhs'        => 'assets/img/cover-vhs.svg',
        'anomaly'    => 'assets/img/cover-vhs.svg',
        'crimson'    => 'assets/img/cover-vampire.svg',
        'survivor'   => 'assets/img/cover-vampire.svg',
        'samurai'    => 'assets/img/cover-samurai.svg',
        'bushido'    => 'assets/img/cover-samurai.svg',
        'knockout'   => 'assets/img/cover-boxing.svg',
        'ring'       => 'assets/img/cover-boxing.svg',
        'meteor'     => 'assets/img/cover-asteroids.svg',
        'vector'     => 'assets/img/cover-asteroids.svg',
        'moon'       => 'assets/img/cover-moonbuggy.svg',
        'buggy'      => 'assets/img/cover-moonbuggy.svg',
        'sub'        => 'assets/img/cover-subhunt.svg',
        'moto'       => 'assets/img/cover-moto.svg',
        'river'      => 'assets/img/cover-frogger.svg',
        'hopper'     => 'assets/img/cover-frogger.svg',
        'dynablaster'=> 'assets/img/cover-bomber.svg',
        'ouroboros'  => 'assets/img/cover-snake.svg',
        'manor'      => 'assets/img/cover-manor.svg',
        'zombie'     => 'assets/img/cover-zombie.svg',
        'crypt'      => 'assets/img/cover-crypt.svg',
        'dojo'       => 'assets/img/cover-fighter.svg',
        'fist'       => 'assets/img/cover-brawler.svg',
        'contra'     => 'assets/img/cover-commando.svg',
        'tank'       => 'assets/img/cover-tank.svg',
        'viper'      => 'assets/img/cover-skyviper.svg',
        'brick'      => 'assets/img/cover-arkanoid.svg',
        'chomp'      => 'assets/img/cover-chomp.svg',
        'block'      => 'assets/img/cover-blocks.svg',
        'dungeon'    => 'assets/img/cover-dungeon.svg',
        'drift'      => 'assets/img/cover-drift.svg',
        'galactic'   => 'assets/img/cover-shooter.svg',
        'catcher'    => 'assets/img/cover-catcher.svg',
    ];
    foreach ($map as $kw => $svg) {
        if (str_contains($hay, $kw)) return $svg;
    }
    return 'assets/img/cover-voxbros.svg';
}

// --- Helper Cek Aktor Aktif ---
function current_actor(PDO $pdo): ?array {
    if (empty($_SESSION['actor_role']) || empty($_SESSION['actor_id'])) {
        return null;
    }
    $role = $_SESSION['actor_role'];
    $id   = (int)$_SESSION['actor_id'];

    if ($role === 'player') {
        $stmt = $pdo->prepare("
            SELECT u.user_id AS id, u.username AS name, u.email, u.avatar_path, u.last_played_game_id, u.account_status,
                   w.wallet_id, w.coin_balance, w.vip_tier, w.last_topup_at
            FROM users u
            INNER JOIN user_wallets w ON u.user_id = w.user_id
            WHERE u.user_id = ?
        ");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row || $row['account_status'] === 'blocked') {
            session_destroy();
            session_start();
            set_flash('error', 'Akun Anda diblokir atau tidak ditemukan.');
            header('Location: login.php');
            exit;
        }
        $row['role'] = 'player';
        $row['avatar'] = resolve_user_avatar($row['avatar_path'] ?? null, (string)$row['name']);
        return $row;
    }

    if ($role === 'developer') {
        $stmt = $pdo->prepare("SELECT developer_id AS id, studio_name AS name, email, royalty_balance, status FROM developers WHERE developer_id = ?");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row || $row['status'] === 'suspended') {
            session_destroy();
            session_start();
            set_flash('error', 'Akun Developer disuspend atau tidak ditemukan.');
            header('Location: login.php');
            exit;
        }
        $row['role'] = 'developer';
        return $row;
    }

    if ($role === 'admin') {
        $stmt = $pdo->prepare("SELECT admin_id AS id, username AS name, email, role_level FROM admins WHERE admin_id = ?");
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        if (!$row) {
            session_destroy();
            header('Location: login.php');
            exit;
        }
        $row['role'] = 'admin';
        return $row;
    }

    return null;
}

function require_role(PDO $pdo, string $requiredRole): array {
    $actor = current_actor($pdo);
    if (!$actor || $actor['role'] !== $requiredRole) {
        set_flash('error', 'Silakan login sebagai ' . strtoupper($requiredRole) . ' terlebih dahulu.');
        header('Location: login.php?tab=' . urlencode($requiredRole));
        exit;
    }
    return $actor;
}

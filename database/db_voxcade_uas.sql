-- ============================================================================

-- VOXCADE STORE - FILE IMPORT ALL-IN-ONE (db_voxcade_uas)

-- Gabungan otomatis File 01 s.d. File 06 (12 Tabel 3NF, 30 Game, 120 PNG,

-- 4 VIEW, 2 TRIGGER, 1 FUNCTION, & 2 STORED PROCEDURE ACID)

-- Cukup import 1 file ini di phpMyAdmin!

-- ============================================================================

-- ============================================================================
-- FILE 01: DDL TABEL MASTER (4 TABEL ENTITAS UTAMA)
-- Fungsi : Membuat database db_voxcade_uas beserta 4 tabel master berdiri sendiri:
--          1. developers (Studio Pengembang Game)
--          2. admins     (Kurator & Moderator Platform)
--          3. categories (7 Genre Game Retro)
--          4. users      (Akun Pemain, Foto Profil, & Game Terakhir di Arcade)
-- ============================================================================

DROP DATABASE IF EXISTS db_voxcade_uas;
CREATE DATABASE db_voxcade_uas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_voxcade_uas;

-- 1. Tabel Master Studio Pengembang Game
CREATE TABLE developers (
    developer_id INT AUTO_INCREMENT PRIMARY KEY,
    studio_name VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    royalty_balance INT NOT NULL DEFAULT 0 CHECK (royalty_balance >= 0),
    status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Tabel Master Admin & Kurator Game
CREATE TABLE admins (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role_level ENUM('superadmin', 'curator') NOT NULL DEFAULT 'curator',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. Tabel Master 7 Kategori / Genre Game
CREATE TABLE categories (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(60) NOT NULL UNIQUE,
    slug VARCHAR(60) NOT NULL UNIQUE,
    description TEXT
) ENGINE=InnoDB;

-- 4. Tabel Master Akun Pemain (Player)
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    avatar_path VARCHAR(255) DEFAULT 'assets/img/avatars/avatar-1.svg',
    last_played_game_id INT NULL,
    password_hash VARCHAR(255) NOT NULL,
    account_status ENUM('active', 'blocked') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================================
-- FILE 02: DDL TABEL RELASI & TRANSAKSI (8 TABEL BERELASI 1:1, 1:N, M:N)
-- Fungsi : Membuat 8 tabel yang saling terhubung lewat Foreign Key + Index:
--          5.  games         [1:N dari developers, categories, admins]
--          6.  game_assets   [1:N dari games -> 120 file gambar .png asli]
--          7.  user_wallets  [1:1 UNIQUE FK dari users -> Dompet Koin Dingdong]
--          8.  wallet_topups [1:N dari user_wallets -> Log Riwayat Isi Ulang]
--          9.  transactions  [M:N users <-> games -> Pembelian & Bagi Hasil 80%/20%]
--          10. libraries     [M:N users <-> games -> Koleksi Game Milik Player]
--          11. reviews       [M:N users <-> games -> Rating 1-5 & Ulasan]
--          12. arcade_scores [1:N dari games & users -> Papan Skor Tertinggi]
-- ============================================================================

USE db_voxcade_uas;

-- 5. Tabel Katalog Game (Relasi 1:N)
CREATE TABLE games (
    game_id INT AUTO_INCREMENT PRIMARY KEY,
    developer_id INT NOT NULL,
    category_id INT NOT NULL,
    approved_by_admin_id INT NULL,
    title VARCHAR(120) NOT NULL,
    folder_path VARCHAR(160) NOT NULL DEFAULT 'games/platformer/super-vox-bros',
    price_coins INT NOT NULL DEFAULT 0 CHECK (price_coins >= 0),
    version VARCHAR(20) NOT NULL DEFAULT '1.0.0',
    status ENUM('pending', 'published', 'rejected') NOT NULL DEFAULT 'pending',
    release_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vox_game_dev FOREIGN KEY (developer_id)
        REFERENCES developers(developer_id) ON DELETE CASCADE,
    CONSTRAINT fk_vox_game_cat FOREIGN KEY (category_id)
        REFERENCES categories(category_id) ON DELETE RESTRICT,
    CONSTRAINT fk_vox_game_adm FOREIGN KEY (approved_by_admin_id)
        REFERENCES admins(admin_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Demonstrasi DDL ALTER TABLE (Menambah lalu Mengubah Nama Kolom Cover)
ALTER TABLE games ADD COLUMN cover_url VARCHAR(255) DEFAULT 'assets/img/cover-voxbros.svg';
ALTER TABLE games CHANGE COLUMN cover_url thumbnail_path VARCHAR(255) DEFAULT 'assets/img/cover-voxbros.svg';

-- 6. Tabel Inventaris 120 File Asset PNG per Folder Game (Relasi 1:N)
CREATE TABLE game_assets (
    asset_id INT AUTO_INCREMENT PRIMARY KEY,
    game_id INT NOT NULL,
    asset_type ENUM('background', 'player_sprite', 'enemy_sprite', 'tileset') NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    width_px SMALLINT NOT NULL CHECK (width_px > 0),
    height_px SMALLINT NOT NULL CHECK (height_px > 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_game_asset_type (game_id, asset_type),
    CONSTRAINT fk_vox_asset_game FOREIGN KEY (game_id)
        REFERENCES games(game_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Tabel Dompet Koin Dingdong (Relasi One-to-One 1:1 melalui UNIQUE FK)
CREATE TABLE user_wallets (
    wallet_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL UNIQUE,
    coin_balance INT NOT NULL DEFAULT 1500 CHECK (coin_balance >= 0),
    vip_tier ENUM('bronze', 'silver', 'gold') NOT NULL DEFAULT 'bronze',
    last_topup_at DATETIME NULL,
    CONSTRAINT fk_vox_wallet_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 8. Tabel Log Riwayat Top-Up Koin Dingdong (Relasi 1:N)
CREATE TABLE wallet_topups (
    topup_id INT AUTO_INCREMENT PRIMARY KEY,
    wallet_id INT NOT NULL,
    user_id INT NOT NULL,
    dingdong_amount INT NOT NULL CHECK (dingdong_amount >= 100),
    payment_channel VARCHAR(50) NOT NULL DEFAULT 'Terminal Dingdong',
    topup_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vox_topup_wallet FOREIGN KEY (wallet_id)
        REFERENCES user_wallets(wallet_id) ON DELETE CASCADE,
    CONSTRAINT fk_vox_topup_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Tabel Transaksi Pembelian Game & Bagi Hasil 80%/20% (Relasi M:N)
CREATE TABLE transactions (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id INT NOT NULL,
    invoice_code VARCHAR(30) NOT NULL UNIQUE,
    coin_amount INT NOT NULL CHECK (coin_amount >= 0),
    developer_share INT NOT NULL DEFAULT 0,
    platform_share INT NOT NULL DEFAULT 0,
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vox_tx_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_vox_tx_game FOREIGN KEY (game_id)
        REFERENCES games(game_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 10. Tabel Koleksi Game Milik Pemain (Relasi M:N)
CREATE TABLE libraries (
    library_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id INT NOT NULL,
    acquired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    total_playtime_mins INT NOT NULL DEFAULT 0,
    UNIQUE KEY uq_vox_user_game (user_id, game_id),
    CONSTRAINT fk_vox_lib_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_vox_lib_game FOREIGN KEY (game_id)
        REFERENCES games(game_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. Tabel Rating Bintang 1-5 & Ulasan Game (Relasi M:N)
CREATE TABLE reviews (
    review_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id INT NOT NULL,
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_vox_rev_user_game (user_id, game_id),
    CONSTRAINT fk_vox_rev_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_vox_rev_game FOREIGN KEY (game_id)
        REFERENCES games(game_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 12. Tabel Papan Skor Tertinggi Pemain per Game (Relasi 1:N)
CREATE TABLE arcade_scores (
    score_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    game_id INT NOT NULL,
    player_name VARCHAR(50) NOT NULL,
    high_score INT NOT NULL DEFAULT 0 CHECK (high_score >= 0),
    input_device VARCHAR(40) NOT NULL DEFAULT 'Voxcade Controller',
    achieved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_vox_score_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE SET NULL,
    CONSTRAINT fk_vox_score_game FOREIGN KEY (game_id)
        REFERENCES games(game_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Indeks Optimasi Pencarian Katalog, Papan Skor, & Tanggal Transaksi
CREATE INDEX idx_games_category_status ON games(category_id, status);
CREATE INDEX idx_scores_game_highscore ON arcade_scores(game_id, high_score);
CREATE INDEX idx_tx_date ON transactions(transaction_date);

USE db_voxcade_uas;

-- ============================================================================
-- FILE 03: DML SEED DATA AWAL (30 GAME RETRO, 120 ASSET PNG, & AKUN DEMO)
-- Mencakup 30 Game Retro, 120 File Asset PNG, Akun Multi-Aktor, & Transaksi
-- Password seluruh akun demo: voxcade123
-- ============================================================================

INSERT INTO developers (studio_name, email, password_hash, royalty_balance, status) VALUES
('PixelForge Indie', 'dev@pixelforge.id', '$2y$10$hashdev01', 1200, 'active'),
('RetroWave Labs', 'hello@retrowave.io', '$2y$10$hashdev02', 2320, 'active'),
('BitCraft Nusantara', 'team@bitcraft.id', '$2y$10$hashdev03', 1080, 'active');

INSERT INTO admins (username, email, password_hash, role_level) VALUES
('admin_maul', 'admin@voxcade.com', '$2y$10$hashadm01', 'superadmin'),
('kurator_sari', 'curator@voxcade.com', '$2y$10$hashadm02', 'curator');

INSERT INTO categories (category_name, slug, description) VALUES
('Platformer', 'platformer', 'Game petualangan lompat rintangan bergaya 8-bit dan 16-bit'),
('Arcade',     'arcade',     'Game aksi skor cepat ala mesin dingdong klasik'),
('Shooter',    'shooter',    'Game tembak-menembak taktis dan pertempuran luar angkasa'),
('Horror',     'horror',     'Game survival horor malam, kastil kutukan, dan rekaman VHS'),
('Fighter',    'fighter',    'Game pertarungan bela diri 1v1, samurai, dan tinju'),
('Racing',     'racing',     'Game balap aspal drift dan stadion motocross'),
('Puzzle',     'puzzle',     'Game susun balok strategi arkade klasik');

INSERT INTO games (developer_id, category_id, approved_by_admin_id, title, folder_path, price_coins, version, status, thumbnail_path) VALUES
(1, 1, 1, 'Super Vox Bros DX', 'games/platformer/super-vox-bros', 0, '1.2.0', 'published', 'assets/img/cover-voxbros.svg'),
(1, 2, 1, 'Neon Coin Catcher', 'games/arcade/neon-coin-catcher', 500, '1.0.4', 'published', 'assets/img/cover-catcher.svg'),
(2, 3, 1, 'Galactic CRT Blaster', 'games/shooter/galactic-crt-blaster', 1000, '2.0.1', 'published', 'assets/img/cover-shooter.svg'),
(2, 1, 1, 'Cyber Dungeon 88', 'games/platformer/cyber-dungeon', 750, '1.0.0', 'published', 'assets/img/cover-dungeon.svg'),
(3, 6, 2, 'Turbo Pixel Drift', 'games/racing/turbo-pixel-drift', 600, '1.0.0', 'published', 'assets/img/cover-drift.svg'),
(1, 4, 1, 'Haunted Manor 1989', 'games/horror/haunted-manor', 800, '1.1.0', 'published', 'assets/img/cover-manor.svg'),
(2, 4, 1, 'Midnight Zombie Ward', 'games/horror/midnight-zombie-ward', 850, '1.0.2', 'published', 'assets/img/cover-zombie.svg'),
(3, 4, 2, 'Cursed Crypt Exorcist', 'games/horror/cursed-crypt', 700, '1.3.0', 'published', 'assets/img/cover-crypt.svg'),
(1, 5, 1, 'Street Dojo Fighter II', 'games/fighter/street-dojo-fighter', 950, '2.1.0', 'published', 'assets/img/cover-fighter.svg'),
(3, 5, 2, 'Iron Fist Alley', 'games/fighter/iron-fist-alley', 750, '1.0.5', 'published', 'assets/img/cover-brawler.svg'),
(2, 3, 1, 'Contra Force Commando', 'games/shooter/contra-commando', 900, '1.4.0', 'published', 'assets/img/cover-commando.svg'),
(1, 3, 2, 'Steel Tank 1990', 'games/shooter/steel-tank-1990', 650, '1.2.1', 'published', 'assets/img/cover-tank.svg'),
(2, 3, 1, 'Sky Viper 1943', 'games/shooter/sky-viper-1943', 800, '1.1.4', 'published', 'assets/img/cover-skyviper.svg'),
(3, 2, 1, 'Super Brick Breaker', 'games/arcade/super-brick-breaker', 0, '1.0.0', 'published', 'assets/img/cover-arkanoid.svg'),
(1, 2, 2, 'Chomp Maze 84', 'games/arcade/chomp-maze-84', 550, '1.0.8', 'published', 'assets/img/cover-chomp.svg'),
(3, 7, 1, 'Vox Block Stacker', 'games/puzzle/vox-block-stacker', 450, '1.5.0', 'published', 'assets/img/cover-blocks.svg'),
(1, 1, 1, 'Kong Vines 1982', 'games/platformer/kong-vines', 500, '1.0.2', 'published', 'assets/img/cover-jungle.svg'),
(2, 1, 2, 'Frost Peak Climber', 'games/platformer/frost-peak-climber', 550, '1.1.0', 'published', 'assets/img/cover-iceclimber.svg'),
(3, 1, 1, 'Chrono Gravity Flip', 'games/platformer/chrono-gravity-flip', 650, '1.2.0', 'published', 'assets/img/cover-gravity.svg'),
(2, 4, 1, 'VHS Tape Anomaly', 'games/horror/vhs-tape-anomaly', 900, '1.0.9', 'published', 'assets/img/cover-vhs.svg'),
(1, 4, 2, 'Crimson Moon Survivors', 'games/horror/crimson-survivors', 950, '1.4.0', 'published', 'assets/img/cover-vampire.svg'),
(2, 5, 1, 'Samurai Bushido Duel', 'games/fighter/samurai-bushido-duel', 900, '1.2.2', 'published', 'assets/img/cover-samurai.svg'),
(3, 5, 2, 'Knockout Ring 87', 'games/fighter/knockout-ring', 800, '1.1.0', 'published', 'assets/img/cover-boxing.svg'),
(3, 3, 1, 'Vector Meteor Storm', 'games/shooter/vector-meteor-storm', 500, '1.0.3', 'published', 'assets/img/cover-asteroids.svg'),
(1, 3, 2, 'Moon Patrol Buggy', 'games/shooter/moon-patrol-buggy', 600, '1.1.1', 'published', 'assets/img/cover-moonbuggy.svg'),
(2, 3, 1, 'Deep Sea Sub Hunt', 'games/shooter/deep-sea-sub-hunt', 700, '1.0.6', 'published', 'assets/img/cover-subhunt.svg'),
(3, 6, 1, 'Excite Moto Stunt', 'games/racing/excite-moto-stunt', 650, '1.0.4', 'published', 'assets/img/cover-moto.svg'),
(2, 2, 1, 'Pixel River Hopper', 'games/arcade/pixel-river-hopper', 0, '1.0.2', 'published', 'assets/img/cover-frogger.svg'),
(3, 2, 2, 'Dynablaster Maze', 'games/arcade/dynablaster-maze', 750, '1.2.0', 'published', 'assets/img/cover-bomber.svg'),
(1, 2, 1, 'Cyber Ouroboros DX', 'games/arcade/cyber-ouroboros', 450, '1.1.5', 'published', 'assets/img/cover-snake.svg');

-- 120 Baris Asset PNG Asli (4 File PNG per Folder Game: bg, player, enemy, tiles)
INSERT INTO game_assets (game_id, asset_type, file_path, width_px, height_px) VALUES
(1, 'background',    'games/platformer/super-vox-bros/assets/bg.png',     320, 180),
(1, 'player_sprite', 'games/platformer/super-vox-bros/assets/player.png',  32,  16),
(1, 'enemy_sprite',  'games/platformer/super-vox-bros/assets/enemy.png',   32,  16),
(1, 'tileset',       'games/platformer/super-vox-bros/assets/tiles.png',   64,  16),
(2, 'background',    'games/arcade/neon-coin-catcher/assets/bg.png',     320, 180),
(2, 'player_sprite', 'games/arcade/neon-coin-catcher/assets/player.png',  32,  16),
(2, 'enemy_sprite',  'games/arcade/neon-coin-catcher/assets/enemy.png',   32,  16),
(2, 'tileset',       'games/arcade/neon-coin-catcher/assets/tiles.png',   64,  16),
(3, 'background',    'games/shooter/galactic-crt-blaster/assets/bg.png',     320, 180),
(3, 'player_sprite', 'games/shooter/galactic-crt-blaster/assets/player.png',  32,  16),
(3, 'enemy_sprite',  'games/shooter/galactic-crt-blaster/assets/enemy.png',   32,  16),
(3, 'tileset',       'games/shooter/galactic-crt-blaster/assets/tiles.png',   64,  16),
(4, 'background',    'games/platformer/cyber-dungeon/assets/bg.png',     320, 180),
(4, 'player_sprite', 'games/platformer/cyber-dungeon/assets/player.png',  32,  16),
(4, 'enemy_sprite',  'games/platformer/cyber-dungeon/assets/enemy.png',   32,  16),
(4, 'tileset',       'games/platformer/cyber-dungeon/assets/tiles.png',   64,  16),
(5, 'background',    'games/racing/turbo-pixel-drift/assets/bg.png',     320, 180),
(5, 'player_sprite', 'games/racing/turbo-pixel-drift/assets/player.png',  32,  16),
(5, 'enemy_sprite',  'games/racing/turbo-pixel-drift/assets/enemy.png',   32,  16),
(5, 'tileset',       'games/racing/turbo-pixel-drift/assets/tiles.png',   64,  16),
(6, 'background',    'games/horror/haunted-manor/assets/bg.png',     320, 180),
(6, 'player_sprite', 'games/horror/haunted-manor/assets/player.png',  32,  16),
(6, 'enemy_sprite',  'games/horror/haunted-manor/assets/enemy.png',   32,  16),
(6, 'tileset',       'games/horror/haunted-manor/assets/tiles.png',   64,  16),
(7, 'background',    'games/horror/midnight-zombie-ward/assets/bg.png',     320, 180),
(7, 'player_sprite', 'games/horror/midnight-zombie-ward/assets/player.png',  32,  16),
(7, 'enemy_sprite',  'games/horror/midnight-zombie-ward/assets/enemy.png',   32,  16),
(7, 'tileset',       'games/horror/midnight-zombie-ward/assets/tiles.png',   64,  16),
(8, 'background',    'games/horror/cursed-crypt/assets/bg.png',     320, 180),
(8, 'player_sprite', 'games/horror/cursed-crypt/assets/player.png',  32,  16),
(8, 'enemy_sprite',  'games/horror/cursed-crypt/assets/enemy.png',   32,  16),
(8, 'tileset',       'games/horror/cursed-crypt/assets/tiles.png',   64,  16),
(9, 'background',    'games/fighter/street-dojo-fighter/assets/bg.png',     320, 180),
(9, 'player_sprite', 'games/fighter/street-dojo-fighter/assets/player.png',  32,  16),
(9, 'enemy_sprite',  'games/fighter/street-dojo-fighter/assets/enemy.png',   32,  16),
(9, 'tileset',       'games/fighter/street-dojo-fighter/assets/tiles.png',   64,  16),
(10, 'background',    'games/fighter/iron-fist-alley/assets/bg.png',     320, 180),
(10, 'player_sprite', 'games/fighter/iron-fist-alley/assets/player.png',  32,  16),
(10, 'enemy_sprite',  'games/fighter/iron-fist-alley/assets/enemy.png',   32,  16),
(10, 'tileset',       'games/fighter/iron-fist-alley/assets/tiles.png',   64,  16),
(11, 'background',    'games/shooter/contra-commando/assets/bg.png',     320, 180),
(11, 'player_sprite', 'games/shooter/contra-commando/assets/player.png',  32,  16),
(11, 'enemy_sprite',  'games/shooter/contra-commando/assets/enemy.png',   32,  16),
(11, 'tileset',       'games/shooter/contra-commando/assets/tiles.png',   64,  16),
(12, 'background',    'games/shooter/steel-tank-1990/assets/bg.png',     320, 180),
(12, 'player_sprite', 'games/shooter/steel-tank-1990/assets/player.png',  32,  16),
(12, 'enemy_sprite',  'games/shooter/steel-tank-1990/assets/enemy.png',   32,  16),
(12, 'tileset',       'games/shooter/steel-tank-1990/assets/tiles.png',   64,  16),
(13, 'background',    'games/shooter/sky-viper-1943/assets/bg.png',     320, 180),
(13, 'player_sprite', 'games/shooter/sky-viper-1943/assets/player.png',  32,  16),
(13, 'enemy_sprite',  'games/shooter/sky-viper-1943/assets/enemy.png',   32,  16),
(13, 'tileset',       'games/shooter/sky-viper-1943/assets/tiles.png',   64,  16),
(14, 'background',    'games/arcade/super-brick-breaker/assets/bg.png',     320, 180),
(14, 'player_sprite', 'games/arcade/super-brick-breaker/assets/player.png',  32,  16),
(14, 'enemy_sprite',  'games/arcade/super-brick-breaker/assets/enemy.png',   32,  16),
(14, 'tileset',       'games/arcade/super-brick-breaker/assets/tiles.png',   64,  16),
(15, 'background',    'games/arcade/chomp-maze-84/assets/bg.png',     320, 180),
(15, 'player_sprite', 'games/arcade/chomp-maze-84/assets/player.png',  32,  16),
(15, 'enemy_sprite',  'games/arcade/chomp-maze-84/assets/enemy.png',   32,  16),
(15, 'tileset',       'games/arcade/chomp-maze-84/assets/tiles.png',   64,  16),
(16, 'background',    'games/puzzle/vox-block-stacker/assets/bg.png',     320, 180),
(16, 'player_sprite', 'games/puzzle/vox-block-stacker/assets/player.png',  32,  16),
(16, 'enemy_sprite',  'games/puzzle/vox-block-stacker/assets/enemy.png',   32,  16),
(16, 'tileset',       'games/puzzle/vox-block-stacker/assets/tiles.png',   64,  16),
(17, 'background',    'games/platformer/kong-vines/assets/bg.png',     320, 180),
(17, 'player_sprite', 'games/platformer/kong-vines/assets/player.png',  32,  16),
(17, 'enemy_sprite',  'games/platformer/kong-vines/assets/enemy.png',   32,  16),
(17, 'tileset',       'games/platformer/kong-vines/assets/tiles.png',   64,  16),
(18, 'background',    'games/platformer/frost-peak-climber/assets/bg.png',     320, 180),
(18, 'player_sprite', 'games/platformer/frost-peak-climber/assets/player.png',  32,  16),
(18, 'enemy_sprite',  'games/platformer/frost-peak-climber/assets/enemy.png',   32,  16),
(18, 'tileset',       'games/platformer/frost-peak-climber/assets/tiles.png',   64,  16),
(19, 'background',    'games/platformer/chrono-gravity-flip/assets/bg.png',     320, 180),
(19, 'player_sprite', 'games/platformer/chrono-gravity-flip/assets/player.png',  32,  16),
(19, 'enemy_sprite',  'games/platformer/chrono-gravity-flip/assets/enemy.png',   32,  16),
(19, 'tileset',       'games/platformer/chrono-gravity-flip/assets/tiles.png',   64,  16),
(20, 'background',    'games/horror/vhs-tape-anomaly/assets/bg.png',     320, 180),
(20, 'player_sprite', 'games/horror/vhs-tape-anomaly/assets/player.png',  32,  16),
(20, 'enemy_sprite',  'games/horror/vhs-tape-anomaly/assets/enemy.png',   32,  16),
(20, 'tileset',       'games/horror/vhs-tape-anomaly/assets/tiles.png',   64,  16),
(21, 'background',    'games/horror/crimson-survivors/assets/bg.png',     320, 180),
(21, 'player_sprite', 'games/horror/crimson-survivors/assets/player.png',  32,  16),
(21, 'enemy_sprite',  'games/horror/crimson-survivors/assets/enemy.png',   32,  16),
(21, 'tileset',       'games/horror/crimson-survivors/assets/tiles.png',   64,  16),
(22, 'background',    'games/fighter/samurai-bushido-duel/assets/bg.png',     320, 180),
(22, 'player_sprite', 'games/fighter/samurai-bushido-duel/assets/player.png',  32,  16),
(22, 'enemy_sprite',  'games/fighter/samurai-bushido-duel/assets/enemy.png',   32,  16),
(22, 'tileset',       'games/fighter/samurai-bushido-duel/assets/tiles.png',   64,  16),
(23, 'background',    'games/fighter/knockout-ring/assets/bg.png',     320, 180),
(23, 'player_sprite', 'games/fighter/knockout-ring/assets/player.png',  32,  16),
(23, 'enemy_sprite',  'games/fighter/knockout-ring/assets/enemy.png',   32,  16),
(23, 'tileset',       'games/fighter/knockout-ring/assets/tiles.png',   64,  16),
(24, 'background',    'games/shooter/vector-meteor-storm/assets/bg.png',     320, 180),
(24, 'player_sprite', 'games/shooter/vector-meteor-storm/assets/player.png',  32,  16),
(24, 'enemy_sprite',  'games/shooter/vector-meteor-storm/assets/enemy.png',   32,  16),
(24, 'tileset',       'games/shooter/vector-meteor-storm/assets/tiles.png',   64,  16),
(25, 'background',    'games/shooter/moon-patrol-buggy/assets/bg.png',     320, 180),
(25, 'player_sprite', 'games/shooter/moon-patrol-buggy/assets/player.png',  32,  16),
(25, 'enemy_sprite',  'games/shooter/moon-patrol-buggy/assets/enemy.png',   32,  16),
(25, 'tileset',       'games/shooter/moon-patrol-buggy/assets/tiles.png',   64,  16),
(26, 'background',    'games/shooter/deep-sea-sub-hunt/assets/bg.png',     320, 180),
(26, 'player_sprite', 'games/shooter/deep-sea-sub-hunt/assets/player.png',  32,  16),
(26, 'enemy_sprite',  'games/shooter/deep-sea-sub-hunt/assets/enemy.png',   32,  16),
(26, 'tileset',       'games/shooter/deep-sea-sub-hunt/assets/tiles.png',   64,  16),
(27, 'background',    'games/racing/excite-moto-stunt/assets/bg.png',     320, 180),
(27, 'player_sprite', 'games/racing/excite-moto-stunt/assets/player.png',  32,  16),
(27, 'enemy_sprite',  'games/racing/excite-moto-stunt/assets/enemy.png',   32,  16),
(27, 'tileset',       'games/racing/excite-moto-stunt/assets/tiles.png',   64,  16),
(28, 'background',    'games/arcade/pixel-river-hopper/assets/bg.png',     320, 180),
(28, 'player_sprite', 'games/arcade/pixel-river-hopper/assets/player.png',  32,  16),
(28, 'enemy_sprite',  'games/arcade/pixel-river-hopper/assets/enemy.png',   32,  16),
(28, 'tileset',       'games/arcade/pixel-river-hopper/assets/tiles.png',   64,  16),
(29, 'background',    'games/arcade/dynablaster-maze/assets/bg.png',     320, 180),
(29, 'player_sprite', 'games/arcade/dynablaster-maze/assets/player.png',  32,  16),
(29, 'enemy_sprite',  'games/arcade/dynablaster-maze/assets/enemy.png',   32,  16),
(29, 'tileset',       'games/arcade/dynablaster-maze/assets/tiles.png',   64,  16),
(30, 'background',    'games/arcade/cyber-ouroboros/assets/bg.png',     320, 180),
(30, 'player_sprite', 'games/arcade/cyber-ouroboros/assets/player.png',  32,  16),
(30, 'enemy_sprite',  'games/arcade/cyber-ouroboros/assets/enemy.png',   32,  16),
(30, 'tileset',       'games/arcade/cyber-ouroboros/assets/tiles.png',   64,  16);

INSERT INTO users (username, email, avatar_path, password_hash, account_status) VALUES
('maulana',   'maulana@voxcade.com', 'assets/img/avatars/avatar-1.svg', '$2y$10$hashusr01', 'active'),
('bintang',   'bintang@voxcade.com', 'assets/img/avatars/avatar-2.svg', '$2y$10$hashusr02', 'active'),
('lintar',    'lintar@voxcade.com',  'assets/img/avatars/avatar-3.svg', '$2y$10$hashusr03', 'active'),
('nadia',     'nadia@voxcade.com',   'assets/img/avatars/avatar-4.svg', '$2y$10$hashusr05', 'active'),
('akun_spam', 'spam@voxcade.com',    'assets/img/avatars/avatar-6.svg', '$2y$10$hashusr04', 'blocked');

INSERT INTO user_wallets (user_id, coin_balance, vip_tier, last_topup_at) VALUES
(1, 2500, 'gold',   '2026-12-10 09:00:00'),
(2, 1450, 'silver', '2026-12-09 14:30:00'),
(3, 900,  'bronze', '2026-12-08 18:15:00'),
(4, 3100, 'gold',   '2026-12-10 19:20:00'),
(5, 0,    'bronze', NULL);

INSERT INTO wallet_topups (wallet_id, user_id, dingdong_amount, payment_channel, topup_at) VALUES
(1, 1, 2000, 'QRIS Dingdong',       '2026-12-09 08:30:00'),
(1, 1, 1000, 'Terminal Dingdong',   '2026-12-10 09:00:00'),
(2, 2, 1000, 'Transfer Bank',       '2026-12-09 14:30:00'),
(3, 3, 500,  'Terminal Dingdong',   '2026-12-08 18:15:00'),
(4, 4, 2500, 'QRIS Dingdong',       '2026-12-10 19:20:00');

INSERT INTO transactions (user_id, game_id, invoice_code, coin_amount, developer_share, platform_share) VALUES
(1, 2,  'VOX-20261210-001', 500,  400, 100),
(1, 3,  'VOX-20261210-002', 1000, 800, 200),
(1, 9,  'VOX-20261210-003', 950,  760, 190),
(2, 3,  'VOX-20261210-004', 1000, 800, 200),
(2, 15, 'VOX-20261210-005', 550,  440, 110),
(3, 5,  'VOX-20261210-006', 600,  480, 120),
(4, 11, 'VOX-20261210-007', 900,  720, 180),
(4, 16, 'VOX-20261210-008', 450,  360, 90);

INSERT INTO libraries (user_id, game_id, total_playtime_mins) VALUES
(1, 1,  145),
(1, 2,  60),
(1, 3,  95),
(1, 9,  80),
(2, 3,  120),
(2, 15, 75),
(3, 5,  40),
(4, 11, 110),
(4, 16, 65);

INSERT INTO reviews (user_id, game_id, rating, comment) VALUES
(1, 1,  5, 'Level platformer seru dan musik chiptune-nya khas retro!'),
(1, 3,  5, 'Tembakan plasma dan pertarungan armada alien sangat responsif.'),
(1, 9,  5, 'Jurus Hadouken dan Shoryuken di Street Dojo mantap dimainkan.'),
(2, 15, 5, 'Labirin Chomp Maze 84 mulus sampai tamat 2 stage!'),
(3, 5,  4, 'Balapan drift piksel ringan dengan garis finish yang menantang.'),
(4, 11, 5, 'Serbuan Contra Commando sampai menghancurkan bunker sangat seru.');

INSERT INTO arcade_scores (user_id, game_id, player_name, high_score, input_device) VALUES
(1, 1,  'maulana', 6850, 'Voxcade Controller'),
(2, 1,  'bintang', 5120, 'Voxcade Controller'),
(3, 1,  'lintar',  4140, 'Keyboard'),
(2, 15, 'bintang', 5980, 'Voxcade Controller'),
(1, 15, 'maulana', 5420, 'Voxcade Controller'),
(1, 9,  'maulana', 7350, 'Voxcade Controller'),
(4, 11, 'nadia',   8120, 'Voxcade Controller'),
(3, 5,  'lintar',  4950, 'Keyboard'),
(4, 16, 'nadia',   6400, 'Voxcade Controller');

-- ============================================================================
-- FILE 04: SQL VIEWS (4 TABEL VIRTUAL ANALITIK)
-- Fungsi : Menyederhanakan query Multi-JOIN kompleks menjadi 4 tabel virtual
--          yang siap dipanggil cukup dengan SELECT * FROM <nama_view>;
-- ============================================================================

USE db_voxcade_uas;

-- VIEW 1: Katalog Lengkap + Jumlah File Asset PNG + Rata-Rata Rating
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
GROUP BY g.game_id, g.title, c.category_name, d.studio_name, g.folder_path, g.price_coins, g.version, g.status;

-- VIEW 2: Papan Skor Tertinggi per Game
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
GROUP BY g.game_id, g.title, c.category_name, s.player_name;

-- VIEW 3: Laporan Bagi Hasil Royalti Studio (80%) & Komisi Platform (20%)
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
GROUP BY d.developer_id, d.studio_name;

-- VIEW 4: Ringkasan Dompet Koin Dingdong & Riwayat Top-Up Pemain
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
GROUP BY u.user_id, u.username, u.email, w.coin_balance, w.last_topup_at;

-- ============================================================================
-- FILE 05: SQL TRIGGERS & STORED FUNCTION
-- Fungsi : 1. trg_validasi_skor_arcade : Validasi otomatis skor & nama pemain
--          2. trg_update_waktu_topup   : Sinkronisasi otomatis last_topup_at
--          3. fn_label_dingdong        : Format angka menjadi '2.500 Dingdong'
-- ============================================================================

USE db_voxcade_uas;

DROP TRIGGER IF EXISTS trg_validasi_skor_arcade;
DROP TRIGGER IF EXISTS trg_update_waktu_topup;
DROP FUNCTION IF EXISTS fn_label_dingdong;

DELIMITER $$

CREATE TRIGGER trg_validasi_skor_arcade
BEFORE INSERT ON arcade_scores
FOR EACH ROW
BEGIN
    IF NEW.high_score < 0 THEN
        SET NEW.high_score = 0;
    END IF;
    IF TRIM(COALESCE(NEW.player_name, '')) = '' THEN
        SET NEW.player_name = 'Tamu';
    END IF;
END$$

CREATE TRIGGER trg_update_waktu_topup
AFTER INSERT ON wallet_topups
FOR EACH ROW
BEGIN
    UPDATE user_wallets
    SET last_topup_at = NEW.topup_at
    WHERE wallet_id = NEW.wallet_id;
END$$

CREATE FUNCTION fn_label_dingdong(p_nominal INT)
RETURNS VARCHAR(40)
DETERMINISTIC
BEGIN
    IF p_nominal <= 0 THEN
        RETURN 'Gratis';
    END IF;
    RETURN CONCAT(REPLACE(FORMAT(p_nominal, 0), ',', '.'), ' Dingdong');
END$$

DELIMITER ;

-- ============================================================================
-- FILE 06: SQL STORED PROCEDURES (TRANSAKSI ACID)
-- Fungsi : 1. sp_topup_koin_dingdong : Tambah saldo Dingdong + catat log audit
--          2. sp_beli_game_dingdong  : Pembelian game atomik (COMMIT/ROLLBACK)
--                                      dengan bagi hasil 80% Studio / 20% Platform
-- ============================================================================

USE db_voxcade_uas;

DROP PROCEDURE IF EXISTS sp_topup_koin_dingdong;
DROP PROCEDURE IF EXISTS sp_beli_game_dingdong;

DELIMITER $$

CREATE PROCEDURE sp_topup_koin_dingdong(
    IN p_user_id INT,
    IN p_nominal INT,
    IN p_channel VARCHAR(50)
)
BEGIN
    DECLARE v_wallet_id INT;
    SELECT wallet_id INTO v_wallet_id FROM user_wallets WHERE user_id = p_user_id LIMIT 1;

    IF v_wallet_id IS NOT NULL AND p_nominal >= 100 THEN
        UPDATE user_wallets
        SET coin_balance = coin_balance + p_nominal
        WHERE wallet_id = v_wallet_id;

        INSERT INTO wallet_topups (wallet_id, user_id, dingdong_amount, payment_channel)
        VALUES (v_wallet_id, p_user_id, p_nominal, COALESCE(p_channel, 'Terminal Dingdong'));
    END IF;
END$$

CREATE PROCEDURE sp_beli_game_dingdong(
    IN p_user_id INT,
    IN p_game_id INT
)
BEGIN
    DECLARE v_harga INT DEFAULT 0;
    DECLARE v_dev_id INT;
    DECLARE v_saldo INT DEFAULT 0;
    DECLARE v_dev_share INT DEFAULT 0;
    DECLARE v_plat_share INT DEFAULT 0;
    DECLARE v_invoice VARCHAR(30);

    START TRANSACTION;
    SELECT price_coins, developer_id INTO v_harga, v_dev_id
    FROM games WHERE game_id = p_game_id AND status = 'published' FOR UPDATE;

    SELECT coin_balance INTO v_saldo
    FROM user_wallets WHERE user_id = p_user_id FOR UPDATE;

    IF v_saldo >= v_harga THEN
        IF v_harga > 0 THEN
            SET v_dev_share = ROUND(v_harga * 0.80);
            SET v_plat_share = v_harga - v_dev_share;
            SET v_invoice = CONCAT('VOX-', DATE_FORMAT(NOW(), '%Y%m%d%H%i%s'), '-', LPAD(p_user_id, 2, '0'));

            UPDATE user_wallets SET coin_balance = coin_balance - v_harga WHERE user_id = p_user_id;
            UPDATE developers SET royalty_balance = royalty_balance + v_dev_share WHERE developer_id = v_dev_id;

            INSERT INTO transactions (user_id, game_id, invoice_code, coin_amount, developer_share, platform_share)
            VALUES (p_user_id, p_game_id, v_invoice, v_harga, v_dev_share, v_plat_share);
        END IF;

        INSERT IGNORE INTO libraries (user_id, game_id, total_playtime_mins)
        VALUES (p_user_id, p_game_id, 0);
        COMMIT;
    ELSE
        ROLLBACK;
    END IF;
END$$

DELIMITER ;

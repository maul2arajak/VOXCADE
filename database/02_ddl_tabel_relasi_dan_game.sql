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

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

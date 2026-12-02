CREATE DATABASE IF NOT EXISTS voxcade;
USE voxcade;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') DEFAULT 'user',
    status ENUM('active', 'blocked') DEFAULT 'active',
    saldo INT DEFAULT 1500,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS games (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(100) NOT NULL,
    slug VARCHAR(50) NOT NULL,
    genre VARCHAR(50) NOT NULL,
    description TEXT,
    price INT DEFAULT 0,
    cover VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS library (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id INT NOT NULL,
    playtime_minutes INT DEFAULT 0,
    acquired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY (user_id, game_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS saves (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id INT NOT NULL,
    high_score INT DEFAULT 0,
    save_data MEDIUMTEXT,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY (user_id, game_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id INT NOT NULL,
    rating INT NOT NULL DEFAULT 5,
    comment TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    game_id INT NULL,
    type ENUM('topup', 'purchase') NOT NULL,
    amount INT NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Default Accounts (Password untuk semua akun default: password)
INSERT IGNORE INTO users (id, username, email, password, role, status, saldo) VALUES 
(1, 'VoxAdmin', 'admin@voxcade.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', 'active', 9999),
(2, 'Maulana', 'maulana@voxcade.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user', 'active', 2500),
(3, 'ToxicCheater', 'blocked@voxcade.com', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'user', 'blocked', 0);

-- Default Games
INSERT IGNORE INTO games (id, title, slug, genre, description, price, cover) VALUES 
(1, 'Super Vox Bros DX', 'super-vox-bros', 'Platformer', 'Game platformer pixel original ala Mario Bros buatan sendiri! Sundul blok misteri (?), kumpulkan koin, injak musuh, dan capai bendera finish. Mendukung penuh ESP32 4-Button Controller (BLE & USB Serial).', 0, '../assets/img/cover-mario.png'),
(2, 'Neon Coin Catcher', 'pixel-catcher', 'Arcade', 'Tangkap hujan koin arcade dan kristal neon di layar CRT! Gunakan tombol Dash ESP32 untuk bergerak kilat.', 0, '../assets/img/cover-catcher.png'),
(3, 'Galactic CRT Blaster', 'galactic-blaster', 'Shooter', 'Pertahankan galaksi retro dari serbuan alien pixel 8-bit! Tembakkan laser neon dengan tombol aksi ESP32.', 500, '../assets/img/cover-shooter.png');

-- Default Library Ownership
INSERT IGNORE INTO library (user_id, game_id, playtime_minutes) VALUES 
(1, 1, 45), (1, 2, 20), (1, 3, 15),
(2, 1, 120), (2, 2, 35);

-- Default High Scores
INSERT IGNORE INTO saves (user_id, game_id, high_score, save_data) VALUES
(2, 1, 3450, '{"score":3450,"coins":14,"level":2}'),
(1, 1, 2800, '{"score":2800,"coins":10,"level":2}');

-- Default Reviews
INSERT IGNORE INTO reviews (user_id, game_id, rating, comment) VALUES
(2, 1, 5, 'Game Mario Bros pixel buatan sendiri paling mantap! Dikontrol pakai 4 tombol ESP32 (Pin 12, 14, 27, 26) langsung responsif tanpa delay.');

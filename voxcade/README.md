# VOXCADE — Where Retro Lives Forever (Ultimate Edition)

Platform website game dinamis ala Steam bertema **Retro Pixel Arcade 1990-an** untuk Proyek Akhir Pemrograman Berbasis Platform (PBP). Dilengkapi game platformer **Super Vox Bros DX** buatan sendiri, integrasi **ESP32 4-Button Controller** (Bluetooth BLE `"maul gamepad"` & USB Serial CP2102), sistem **Cloud Auto-Save**, serta **Admin Panel** untuk manajemen dan pemblokiran akun user.

## Keunggulan & Pemenuhan Rubrik Dosen (Total 3.0 Poin)
1. **Desain & Identitas Visual VOXCADE**:
   - Menggunakan palet resmi: *Pure Black* (`#000000`), *Midnight* (`#17152B`), *Arcade Purple* (`#7652D6`), *CRT Cyan* (`#36D6D0`), dan *Neon Pink* (`#FF5C9A`).
   - Logo custom dengan huruf **O** berbentuk monitor CRT / koin arcade dan 4 ikon filosofi retro (*CRT Monitor, Arcade Joystick, Game Cartridge, Arcade Coin*).
2. **Keamanan Data (0.4 Poin)**:
   - Password di-hash dengan `password_hash()` (Bcrypt) & `password_verify()`.
   - Seluruh query menggunakan **PDO Prepared Statements** (anti SQL Injection).
   - Dilengkapi **CSRF Token** di seluruh form POST dan sanitasi `htmlspecialchars()` (anti XSS).
   - Pengecekan real-time status blokir user (`check_user_active()`).
3. **Integrasi Penuh 4 Tombol ESP32 (`maul gamepad`)**:
   - **Pin 12 (`BUTTON_1` / Index 0)**: Gerak Kiri
   - **Pin 14 (`BUTTON_2` / Index 1)**: Gerak Kanan
   - **Pin 27 (`BUTTON_4` / Index 3)**: Lompat (Jump)
   - **Pin 26 (`BUTTON_5` / Index 4)**: Dash / Lari Cepat / Tembak
   - Mendukung **2 Mode Sekaligus**: Bluetooth BLE (`BleGamepad`) dan Kabel USB Langsung (`Web Serial API` 115200 baud).

## Cara Menjalankan di XAMPP (Lokal) & Hosting
1. Ekstrak folder ini ke `C:\xampp\htdocs\voxcade` (atau upload ke `public_html` di hosting).
2. Buat database `voxcade` di phpMyAdmin lalu import `database/voxcade.sql`.
3. File `config/db.php` sudah otomatis mendeteksi MySQL di **port 3307** maupun **port 3306**.
4. Buka `http://localhost/voxcade/public/index.php`.
5. **Login Default**:
   - **Admin**: `admin@voxcade.com` / Password: `password`
   - **Player**: `maulana@voxcade.com` / Password: `password`

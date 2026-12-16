# VOXCADE Store v2.0 — Platform 30 Game Retro & Basis Data Relasional (`db_voxcade_uas`)

Platform toko digital & arkade **30 Game Retro Klasik** dengan asset gambar **`.png` asli** per folder game, mata uang **Koin Dingdong**, **Voxcade Controller** (layout tombol Xbox `A, B, X, Y`), serta basis data **100% SQL Relasional MySQL (`db_voxcade_uas` — 12 Tabel 3NF)** terintegrasi **PHP + Python SQL**.

## 1. Struktur Folder Proyek yang Rapi

```text
voxcade_store/
├── api/                         # Endpoint AJAX simpan rekor skor (save_score.php)
├── assets/
│   ├── css/store.css            # Styling tema Famicom Terang & Gelap
│   ├── img/                     # Cover cartridge, banner arkade, & preset avatar
│   └── uploads/avatars/         # Foto profil unggahan pemain
├── config/db.php                # Koneksi PDO MySQL & sinkronisasi otomatis 12 tabel
├── controller/                  # Modul Hardware & Gamepad Voxcade Controller
│   ├── voxcade-controller.js    # Driver Web Serial USB, WebSocket Wi-Fi, & Xbox Gamepad
│   └── voxcade_firmware.ino     # Kode firmware C++ mikrokontroler stik buatan
├── database/                    # Paket Lengkap SQL Mata Kuliah Basis Data (12 Tabel 3NF)
│   ├── db_voxcade_uas.sql                       # File All-in-One siap Import phpMyAdmin
│   ├── 01_ddl_struktur_12_tabel.sql             # DDL 12 Tabel, PK/FK, CHECK, ALTER TABLE
│   ├── 02_dml_seed_30_game_dan_120_png.sql      # DML Seed 30 Game & 120 Asset PNG
│   ├── 03_views_triggers_procedures.sql         # 4 VIEW, 2 TRIGGER, FUNCTION, 2 PROCEDURE
│   ├── 04_queries_laporan_bab6_lengkap.sql      # Kumpulan Query Bab VI Laporan UAS
│   └── PANDUAN_LAPORAN_BASIS_DATA.md            # Panduan penyusunan Laporan Basis Data
├── games/                       # 30 Game Modular per Genre & Folder Game Sendiri
│   ├── engine/                  # Mesin utama (png-loader.js, audio-bgm.js, fx-pool.js, cabinet-engine.js)
│   │   ├── common/              # Tile PNG bersama (brick.png, qblock.png, coin.png, pipe.png)
│   │   └── sprites/             # 33 Sprite karakter/musuh/kendaraan PNG transparan
│   ├── platformer/<nama-game>/  # 5 Folder Game Platformer (game.js + assets/*.png)
│   ├── arcade/<nama-game>/      # 6 Folder Game Arcade (game.js + assets/*.png)
│   ├── shooter/<nama-game>/     # 7 Folder Game Shooter (game.js + assets/*.png)
│   ├── horror/<nama-game>/      # 5 Folder Game Horror (game.js + assets/*.png)
│   ├── fighter/<nama-game>/     # 4 Folder Game Fighter (game.js + assets/*.png)
│   ├── racing/<nama-game>/      # 2 Folder Game Racing (game.js + assets/*.png)
│   └── puzzle/<nama-game>/      # 1 Folder Game Puzzle (game.js + assets/*.png)
├── includes/                    # Header & Footer modular
└── python_sql/voxcade_mysql.py  # Klien CLI Python SQL murni ke db_voxcade_uas
```

## 2. Cara Cepat Menjalankan Aplikasi Web (PHP + MySQL)

1. Nyalakan **MySQL** di XAMPP Control Panel (otomatis mendeteksi port `3307` atau `3306`).
2. Import `database/db_voxcade_uas.sql` lewat phpMyAdmin (atau jalankan langsung jika `db_voxcade_uas` sudah ada—`config/db.php` otomatis menyinkronkan ke 12 tabel).
3. Klik dua kali **`JALANKAN_VOXCADE.bat`** untuk membuka `http://localhost:8000`.

## 3. Cara Menjalankan Program Python SQL (`db_voxcade_uas`)

Klik dua kali **`JALANKAN_PYTHON_SQL.bat`** atau jalankan di Terminal:

```bash
python voxcade_store/python_sql/voxcade_mysql.py
```

## 4. Layout Tombol Voxcade Controller (Standar Xbox — Murni Aksi In-Game)

- **Tombol `A` (Hijau - Bawah)**: Aksi Utama / Lompat / Tembak / Pukulan Cepat (`Space` / `J`)
- **Tombol `B` (Merah - Kanan)**: Aksi Kedua / Tendangan / Dash / Putar Balik (`Shift` / `K`)
- **Tombol `X` (Biru - Kiri)**: Jurus / Tembakan Menyebar / Serangan Berat (`C` / `U`)
- **Tombol `Y` (Kuning - Atas)**: Skill Pamungkas / Bom Area / Uppercut (`V` / `I`)

## 5. Akun Demo Multi-Aktor (Password Semua Akun: `voxcade123`)

| Peran Aktor | Username / Email | Keterangan |
| :--- | :--- | :--- |
| **Player (Konsumen)** | `maulana` | Saldo 2.500 Dingdong |
| **Player (Konsumen)** | `bintang` | Saldo 1.200 Dingdong |
| **Player (Konsumen)** | `lintar` | Saldo 900 Dingdong |
| **Game Developer** | `dev@pixelforge.id` | Studio PixelForge Indie (Royalti 80%) |
| **Game Developer** | `hello@retrowave.io` | Studio RetroWave Labs (Royalti 80%) |
| **Admin / Kurator** | `admin_maul` | Superadmin (Kurasi Game & Moderasi) |

<img width="2720" height="1530" alt="image" src="https://github.com/user-attachments/assets/d6b2531b-fab6-472c-87fb-35826f9cd46e" /><img width="2720" height="1530" alt="image" src="https://github.com/user-attachments/assets/e73a0746-94fa-4025-94f1-674a7bde1ea2" /># 🕹️ VOXCADE — Where Retro Lives Forever

<img width="2720" height="1530" alt="Gemini_Generated_Image_a258bbdccdd00e26" src="https://github.com/user-attachments/assets/35157c8a-c9ff-4c14-8d7d-a99500402cee" />


**VOXCADE** adalah platform *Open-Source Retro Web Arcade & Digital Game Store* berbasis web yang terinspirasi dari estetika arcade cabinet klasik 1990-an dan ekosistem distribusi game modern. Platform ini menggabungkan toko game digital (ekonomi Dingdong), pemutar game web retro instan, integrasi perangkat keras (hardware controller berbasis Arduino), serta analisis database tingkat lanjut menggunakan MySQL dan Python.

---

## 🚀 Fitur Utama

### 1. 🛒 Digital Game Store & Catalog
- **Katalog 30 Game Retro Klasik**: 30 game arcade retro siap dimainkan langsung di browser.
- **7 Kategori Game Klasik**: Platformer, Arcade, Shooter, Horror, Fighter, Racing, dan Puzzle.
- **Sistem Ekonomi Dingdong**: Pengguna mengumpulkan & menggunakan poin Dingdong untuk menambah game ke koleksi pribadi.
- **Ulasan & Rating**: Pengguna dapat memberikan ulasan dan rating pada setiap game retro.
- **Pencarian & Filter**: Pencarian dinamis berdasarkan nama game, kategori, dan urutan katalog.

### 2. 🕹️ Web Arcade & Cabinet Engine
- **HTML5 Canvas Game Engine**: Performa rendering game retro 2D pixel-art yang ringan.
- **CRT Screen Filter & Audio**: Efek scanline CRT klasik dan audio BGM/SFX retro.
- **Virtual Controller & Full Screen**: Kontroler visual di layar dengan opsi mode normal, lebar, bioskop, dan layar penuh.

### 3. 🔌 Integrasi Hardware Controller (Voxcade Controller)
- **Web Serial API Support**: Hubungkan stik arcade fisik atau tombol rakitan langsung ke browser via USB/Serial (Baudrate 115200).
- **Firmware Arduino Bawaan**: Kode `.ino` (`voxcade_firmware.ino`) siap di-upload ke Arduino Uno/Nano/Leonardo.
- **Mode Pull-Up & Multi-Button**: Mendukung input 4-arah, tombol aksi A & B, tombol Start, dan Select.

### 4. 📊 Integrasi Python & Analisis Database Relasional
- Skrip Python untuk operasi CRUD, view, aggregates, trigger, dan stored procedure.
- Pemantauan *Playtime*, *Leaderboard*, dan data analitik transaksi pengguna.

### 5. 🛠️ Admin & Developer Studio
- Manajemen inventory game, kategori, dan pengelolaan pengguna/admin.
- Panel statistik performa game dan riwayat transaksi poin Dingdong.

---

## 📂 Struktur Folder Proyek

```text
voxcade_store/
├── assets/                     # CSS, SVG Cover Game, Favicon, dan Asset UI
├── config/
│   └── db.php                  # Konfigurasi koneksi database PDO PHP
├── controller/
│   ├── voxcade-controller.js   # Handler Web Serial API untuk hardware
│   └── voxcade_firmware.ino    # Firmware Arduino untuk hardware controller
├── database/
│   ├── 01_ddl_tabel_master.sql
│   ├── 02_ddl_tabel_relasi_dan_game.sql
│   ├── 03_dml_seed_data_awal.sql
│   ├── 04_sql_views.sql
│   ├── 05_sql_triggers_dan_function.sql
│   ├── 06_sql_stored_procedures.sql
│   ├── 07_query_crud_dan_aggregates.sql
│   └── db_voxcade_uas.sql      # Dump Database Lengkap
├── games/                      # Engine & asset source 30 game retro
│   ├── arcade/                 # Chomp Maze, Dynablaster, Neon Coin Catcher, dll.
│   ├── platformer/             # Super Vox Bros DX, Kong Vines, Cyber Dungeon, dll.
│   ├── shooter/                # Galactic CRT Blaster, Deep Sea Sub Hunt, dll.
│   ├── horror/                 # Cursed Crypt, Midnight Zombie Ward, dll.
│   ├── fighter/                # Street Dojo Fighter, Samurai Bushido, dll.
│   ├── racing/                 # Turbo Pixel Drift, Excite Moto Stunt
│   ├── puzzle/                 # Vox Block Stacker
│   └── engine/                 # Cabinet Engine, Audio, Sprites, PNG Loader
├── python_sql/                 # Skrip Python untuk Manajemen Database
│   ├── koneksi_mysql.py
│   ├── operasi_crud.py
│   └── operasi_aggregates.py
├── index.php                   # Halaman Utama (Toko Game)
├── play.php                    # Arcade Player & Hardware Controller
├── arcade.php                  # Daftar Arcade & Cabinet View
├── admin.php                   # Panel Admin VOXCADE
├── profile.php                 # Profil Pengguna & Poin Dingdong
├── JALANKAN_VOXCADE.bat        # Batch file untuk menjalankan server lokal
└── JALANKAN_PYTHON_SQL.bat     # Batch file untuk menjalankan skrip Python

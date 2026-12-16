# Panduan Lengkap Laporan Final Projek Basis Data (Implementasi MySQL `db_voxcade_uas`)

Dokumen ini disusun **100% mengikuti struktur aturan Final Projek UAS** dengan **Implementasi Database Relasional MySQL (`db_voxcade_uas`)** yang terhubung ke **Aplikasi Pemrograman Python (`python_sql/voxcade_mysql.py`) dan Aplikasi Web (`PHP PDO + HTML5 Canvas`)**.

---

## Struktur Bab Laporan Final Projek (Sesuai Aturan Tugas UAS)

### 1. Cover Laporan
- **Judul Projek**: *VOXCADE Store — Platform Distribusi Digital & Arkade 30 Game Retro Berbasis Asset PNG Modular, Hardware Controller, dan Basis Data Relasional MySQL (`db_voxcade_uas`)*
- **Program Studi / Kelas**: S1 Teknik Informatika
- **Identitas Penyusun**: Nama, NIM, Kelas, Dosen Pengampu.

---

### 2. Deskripsi Sistem
**VOXCADE Store** adalah platform toko game digital multi-aktor (**Player**, **Game Developer Studio**, dan **Admin Kurator**) sekaligus mesin arkade **30 Game Retro** berbasis asset gambar **`.png` asli** (`158` file PNG terstruktur di `games/<genre>/<nama-game>/assets/*.png`) yang mendukung **Voxcade Controller** (USB Serial, Wi-Fi WebSocket, Xbox Gamepad, dan Keyboard).
- **Mata Uang Digital**: **Koin Dingdong** dengan sistem pembagian royalti otomatis (`80%` untuk Developer Studio dan `20%` komisi platform VOXCADE) dalam transaksi ACID MySQL.
- **Integrasi Multi-Bahasa ke MySQL**:
  1. **Python 3 (`python_sql/voxcade_mysql.py`)** — Menjalankan operasi **CRUD (`Create, Read, Update, Delete`)** dan **Aggregates (`COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING`)** secara langsung ke server MySQL `db_voxcade_uas`.
  2. **PHP 8 PDO (`config/db.php`, `index.php`, `play.php`, `profile.php`, `developer.php`, `admin.php`)** — Antarmuka web toko, dompet Dingdong, kurasi admin, dan papan skor real-time (`arcade_scores`).

---

### 3. Perancangan Database Terstruktur (Database Schema, State, & ERD)

#### A. Database Schema (12 Tabel Relasional 3NF — `db_voxcade_uas`)
| No | Nama Tabel | Primary Key | Foreign Key & Relasi | Deskripsi Entitas |
| :- | :--- | :--- | :--- | :--- |
| 1 | `developers` | `developer_id` | — (`1:N` ke `games`) | Master studio pembuat game & saldo royalti 80% |
| 2 | `admins` | `admin_id` | — (`1:N` ke `games`) | Master moderator & kurator persetujuan game |
| 3 | `categories` | `category_id` | — (`1:N` ke `games`) | Master 7 genre (`Platformer`, `Arcade`, `Shooter`, `Horror`, `Fighter`, `Racing`, `Puzzle`) |
| 4 | `games` | `game_id` | `developer_id`, `category_id`, `approved_by_admin_id` | Katalog 30 game retro, harga Dingdong, & `folder_path` |
| 5 | `game_assets` | `asset_id` | `game_id` (`1:N`, `ON DELETE CASCADE`) | Inventaris **120 file `.png`** (`bg`, `player`, `enemy`, `tiles`) per game |
| 6 | `users` | `user_id` | — | Akun pemain & `avatar_path` foto profil |
| 7 | `user_wallets` | `wallet_id` | `user_id` (**`1:1` `UNIQUE` FK**, `CASCADE`) | Saldo Koin Dingdong pemain |
| 8 | `wallet_topups` | `topup_id` | `wallet_id`, `user_id` (`1:N`) | Log audit riwayat pengisian Koin Dingdong |
| 9 | `transactions` | `transaction_id` | `user_id`, `game_id` (`M:N`) | Transaksi pembelian game & bagi hasil `80% / 20%` |
| 10 | `libraries` | `library_id` | `user_id`, `game_id` (`M:N` `UNIQUE`) | Koleksi lisensi game milik pemain & waktu bermain |
| 11 | `reviews` | `review_id` | `user_id`, `game_id` (`M:N` `UNIQUE`) | Rating bintang (`1..5`) & ulasan pemain |
| 12 | `arcade_scores` | `score_id` | `user_id`, `game_id` (`1:N`) | Rekor skor tertinggi pemain & jenis controller |

#### B. Entity Relationship Diagram (ERD)
```mermaid
erDiagram
    DEVELOPERS ||--o{ GAMES : "merilis (1:N)"
    ADMINS ||--o{ GAMES : "mengkurasi (1:N)"
    CATEGORIES ||--o{ GAMES : "mengelompokkan (1:N)"
    GAMES ||--|{ GAME_ASSETS : "memiliki 4 PNG (1:N)"
    USERS ||--|| USER_WALLETS : "memiliki dompet (1:1)"
    USER_WALLETS ||--o{ WALLET_TOPUPS : "mencatat isi ulang (1:N)"
    USERS ||--o{ TRANSACTIONS : "membeli (M:N)"
    GAMES ||--o{ TRANSACTIONS : "terjual di (M:N)"
    USERS ||--o{ LIBRARIES : "mengoleksi (M:N)"
    GAMES ||--o{ LIBRARIES : "tersimpan di (M:N)"
    USERS ||--o{ REVIEWS : "mengulas (M:N)"
    GAMES ||--o{ REVIEWS : "dinilai di (M:N)"
    USERS ||--o{ ARCADE_SCORES : "mencetak (1:N)"
    GAMES ||--o{ ARCADE_SCORES : "papan skor (1:N)"
```

#### C. Database State (Isi Data Awal)
- `developers`: `3` studio aktif | `admins`: `2` kurator | `categories`: `7` genre
- `games`: `30` game retro | `game_assets`: `120` baris path `.png`
- `users`: `3` akun pemain demo (`maulana`, `bintang`, `lintar`) + `user_wallets`: `3` dompet (`1:1`)
- `wallet_topups`, `transactions`, `libraries`, `reviews`, `arcade_scores`: terisi data transaksi, ulasan, dan papan skor awal (buka `http://localhost:8000/db_lab.php` untuk screenshot *Database State* real-time!).

---

### 4. Implementasi Database pada Bahasa Pemrograman MySQL (Dipecah per Fungsi)
Seluruh file SQL di folder `database/` sudah dipecah per fungsi agar mudah dijelaskan satu per satu saat presentasi:
1. **`01_ddl_tabel_master.sql`** — Membuat database `db_voxcade_uas` & 4 Tabel Master (`developers`, `admins`, `categories`, `users`).
2. **`02_ddl_tabel_relasi_dan_game.sql`** — Membuat 8 Tabel Relasi 1:1 / 1:N / M:N (`games`, `game_assets`, `user_wallets`, `wallet_topups`, `transactions`, `libraries`, `reviews`, `arcade_scores`) + `ALTER TABLE` & `INDEX`.
3. **`03_dml_seed_data_awal.sql`** — Mengisi data awal (`INSERT`) 30 game retro, 120 file asset `.png`, akun demo, dompet Dingdong, dan transaksi.
4. **`04_sql_views.sql`** — Khusus 4 SQL `VIEW` analitik (`vw_katalog_game_lengkap`, `vw_papan_skor_tertinggi`, `vw_laporan_royalti_studio`, `vw_dompet_dan_riwayat_topup`).
5. **`05_sql_triggers_dan_function.sql`** — Khusus 2 `TRIGGER` otomatis (`trg_validasi_skor_arcade`, `trg_update_waktu_topup`) & `FUNCTION fn_label_dingdong`.
6. **`06_sql_stored_procedures.sql`** — Khusus 2 `STORED PROCEDURE` (`sp_topup_koin_dingdong` & `sp_beli_game_dingdong` transaksi ACID).
7. **`07_query_crud_dan_aggregates.sql`** — 10 Query pengujian CRUD & Aggregates siap copy-paste ke phpMyAdmin.
8. **`db_voxcade_uas.sql`** — File *All-in-One* (gabungan File `01` s.d. `06` untuk 1 klik Import phpMyAdmin).

---

### 5. Koneksi Database MySQL dengan Aplikasi Pemrograman (Python Modular & PHP)
Folder `python_sql/` juga dipecah menjadi 4 file agar mudah dipresentasikan:
- **`python_sql/koneksi_mysql.py`** — Khusus **Koneksi Database MySQL** (`MySQLConnection` + deteksi otomatis port `3307`/`3306`).
- **`python_sql/operasi_crud.py`** — Khusus **Implementasi CRUD** (`CREATE`, `READ`, `UPDATE`, `DELETE`).
- **`python_sql/operasi_aggregates.py`** — Khusus **Implementasi Aggregates** (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `GROUP BY`, `HAVING`, & `Database State`).
- **`python_sql/voxcade_mysql.py`** — Program menu CLI utama yang memanggil ketiga modul di atas.
- **Koneksi Web PHP PDO (`config/db.php`)** — Menggunakan `PDO` Prepared Statements dan transaksi ACID (`beginTransaction` / `commit` / `rollBack`).

---

### 6. Implementasi CRUD dan Aggregates pada Aplikasi Pemrograman
Jalankan perintah berikut di Terminal untuk menampilkan dan mengambil screenshot seluruh operasi **CRUD + Aggregates**:
```bash
python voxcade_store/python_sql/voxcade_mysql.py
```
Atau mode cetak otomatis seluruh tabel laporan:
```bash
python voxcade_store/python_sql/voxcade_mysql.py --demo
```
- **CREATE (`INSERT`)**: Menu `[3]` (`insert_arcade_score`), form beli game (`transactions` + `libraries`), rilis game baru (`developer.php`), dan tambah ulasan (`reviews`).
- **READ (`SELECT JOIN`)**: Menu `[1]` & `[2]` (`INNER JOIN` 3 tabel katalog game, relasi `1:1` dompet `CASE WHEN`, serta `1:N` `game_assets` 120 file PNG).
- **UPDATE (`UPDATE JOIN`)**: Menu `[4]` (`topup_dingdong` dengan pencatatan audit `wallet_topups`), update harga/versi game oleh developer, dan kurasi `Approve/Reject` oleh admin.
- **DELETE (`DELETE WHERE`)**: Menu `[5]` (`delete_arcade_score`), hapus ulasan/akun/game di `admin.php` & `python_sql.php` (menguji `ON DELETE CASCADE` & `RESTRICT`).
- **AGGREGATES (`COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING`)**:
  - Menu `[6]`: `q_genre_aggregates()` — Menghitung jumlah game, harga termurah (`MIN`), termahal (`MAX`), rata-rata (`AVG`), rekor skor tertinggi (`MAX`), dan total file PNG (`COUNT`) per genre dengan filter `HAVING`.
  - Menu `[7]`: `q_top_user_scores()` — Agregasi `MAX(high_score)` per pemain & game.
  - Menu `[8]`: `q_royalty_report()` — Agregasi `SUM(developer_share)` 80% & `SUM(platform_share)` 20% lintas studio.

---

### 7. Panduan Presentasi Projek (Sesuai Bobot Penilaian UAS)
- **Kompleksitas (50%)**: Tunjukkan skema **12 Tabel 3NF** di phpMyAdmin / `db_lab.php`, termasuk relasi `1:1` (`user_wallets`), `1:N` (`game_assets` 120 PNG & `arcade_scores`), `M:N` (`transactions` bagi hasil otomatis 80%/20%), **4 View**, **2 Trigger**, **2 Stored Procedure**, serta integrasi ganda **Python CLI + Web PHP** ke satu database MySQL yang sama!
- **Kreatifitas (20%)**: Demonstrasikan langsung bermain game retro ber-asset `.png` asli (mis. `Super Vox Bros DX`, `Chomp Maze 84`, `Pixel River Hopper`, `Street Dojo Fighter II`) memakai **Voxcade Controller** (layout Xbox `A, B, X, Y` + musik chiptune berbeda di tiap game), lalu perlihatkan skor yang baru dicetak langsung masuk ke tabel MySQL `arcade_scores`!
- **Presentasi (15%) & Waktu (15%)**: Gunakan urutan demo 5 menit: *(1)* Arsitektur 12 Tabel di `db_lab.php` -> *(2)* Eksekusi Python CRUD & Aggregates di `JALANKAN_PYTHON_SQL.bat` -> *(3)* Transaksi Beli Game pakai Koin Dingdong -> *(4)* Mainkan Game & Simpan Rekor Skor ke MySQL.

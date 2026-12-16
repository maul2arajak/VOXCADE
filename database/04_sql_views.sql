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

-- ============================================================================
-- FILE 07: 10 QUERY UJI PRESENTASI CRUD & AGGREGATES (SIAP SCREENSHOT)
-- Siap di-copy-paste per blok ke tab SQL phpMyAdmin untuk Screenshot Laporan!
-- ============================================================================

USE db_voxcade_uas;

-- [QUERY 1] Pengujian DDL: Membuat & Menghapus Tabel Sementara (ALTER & DROP)
DROP TABLE IF EXISTS temp_audit_log;
CREATE TABLE temp_audit_log (
    log_id INT AUTO_INCREMENT PRIMARY KEY,
    keterangan VARCHAR(100) NOT NULL,
    dibuat_pada TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE temp_audit_log ADD COLUMN aktor VARCHAR(50) DEFAULT 'admin_maul';
DROP TABLE temp_audit_log;

-- [QUERY 2] Relasi One-to-One (1:1 users <-> user_wallets) + Single Row Function (UPPER, CASE WHEN)
SELECT
    UPPER(u.username) AS nama_player,
    u.email,
    w.coin_balance AS saldo_dingdong,
    fn_label_dingdong(w.coin_balance) AS label_saldo,
    CASE
        WHEN w.coin_balance >= 2000 THEN 'Saldo Tinggi'
        WHEN w.coin_balance BETWEEN 1000 AND 1999 THEN 'Saldo Menengah'
        ELSE 'Saldo Dasar'
    END AS kategori_dompet
FROM users u
INNER JOIN user_wallets w ON u.user_id = w.user_id
WHERE u.account_status = 'active'
ORDER BY w.coin_balance DESC;

-- [QUERY 3] Relasi 1:N Inventaris Asset PNG per Genre & Game (games JOIN categories JOIN game_assets)
SELECT
    c.category_name AS genre,
    g.title AS judul_game,
    g.folder_path AS direktori_game,
    COUNT(ga.asset_id) AS jumlah_png,
    GROUP_CONCAT(ga.asset_type ORDER BY ga.asset_id SEPARATOR ', ') AS daftar_tipe_asset
FROM games g
INNER JOIN categories c ON g.category_id = c.category_id
INNER JOIN game_assets ga ON g.game_id = ga.game_id
GROUP BY g.game_id, c.category_name, g.title, g.folder_path
ORDER BY c.category_id ASC, g.game_id ASC;

-- [QUERY 4] Multi-Tabel JOIN (5 Tabel) + Aggregate Function (COUNT, SUM, AVG, ROUND)
SELECT
    d.studio_name AS nama_studio,
    c.category_name AS genre,
    g.title AS judul_game,
    COUNT(DISTINCT t.transaction_id) AS total_terjual,
    COALESCE(SUM(t.developer_share), 0) AS royalti_studio_80,
    COALESCE(SUM(t.platform_share), 0) AS komisi_voxcade_20,
    COALESCE(ROUND(AVG(r.rating), 2), 0) AS rata_rata_rating
FROM games g
INNER JOIN developers d ON g.developer_id = d.developer_id
INNER JOIN categories c ON g.category_id = c.category_id
LEFT JOIN transactions t ON g.game_id = t.game_id
LEFT JOIN reviews r ON g.game_id = r.game_id
WHERE g.status = 'published'
GROUP BY g.game_id, d.studio_name, c.category_name, g.title
ORDER BY royalti_studio_80 DESC, rata_rata_rating DESC;

-- [QUERY 5] GROUP BY + HAVING: Genre dengan Total Katalog >= 4 Game beserta Rata-Rata Harga Dingdong
SELECT
    c.category_name AS genre,
    COUNT(g.game_id) AS total_game,
    ROUND(AVG(g.price_coins), 0) AS rata_harga_dingdong,
    MIN(g.price_coins) AS harga_termurah,
    MAX(g.price_coins) AS harga_termahal
FROM categories c
INNER JOIN games g ON c.category_id = g.category_id
GROUP BY c.category_id, c.category_name
HAVING COUNT(g.game_id) >= 4
ORDER BY total_game DESC;

-- [QUERY 6] Scalar Subquery: Daftar Game yang Harganya di Atas Rata-Rata Seluruh Katalog
SELECT
    game_id,
    title AS judul_game,
    price_coins AS harga_dingdong,
    version
FROM games
WHERE price_coins > (SELECT AVG(price_coins) FROM games)
ORDER BY price_coins DESC;

-- [QUERY 7] Correlated Subquery: Juara #1 Pemegang Skor Tertinggi di Masing-Masing Game
SELECT
    g.title AS judul_game,
    s.player_name AS juara_1,
    s.high_score AS rekor_tertinggi,
    DATE_FORMAT(s.achieved_at, '%d-%m-%Y %H:%i') AS waktu_tercatat
FROM arcade_scores s
INNER JOIN games g ON s.game_id = g.game_id
WHERE s.high_score = (
    SELECT MAX(s2.high_score)
    FROM arcade_scores s2
    WHERE s2.game_id = s.game_id
)
ORDER BY s.high_score DESC;

-- [QUERY 8] Audit Riwayat Top-Up Koin Dingdong (users JOIN user_wallets JOIN wallet_topups)
SELECT
    u.username,
    wt.dingdong_amount AS nominal_topup,
    wt.payment_channel AS metode_pembayaran,
    wt.topup_at AS waktu_topup,
    w.coin_balance AS saldo_akhir_dingdong
FROM wallet_topups wt
INNER JOIN users u ON wt.user_id = u.user_id
INNER JOIN user_wallets w ON wt.wallet_id = w.wallet_id
ORDER BY wt.topup_at DESC;

-- [QUERY 9] Pengujian SQL VIEW (Memanggil Keempat View Relasional)
SELECT * FROM vw_katalog_game_lengkap LIMIT 15;
SELECT * FROM vw_laporan_royalti_studio;
SELECT * FROM vw_dompet_dan_riwayat_topup;
SELECT * FROM vw_papan_skor_tertinggi ORDER BY rekor_skor DESC LIMIT 10;

-- [QUERY 10] Pengujian Stored Procedure Top-Up & Cascade Delete Akun Spam
CALL sp_topup_koin_dingdong(2, 500, 'QRIS Dingdong');
DELETE FROM users WHERE username = 'akun_spam';

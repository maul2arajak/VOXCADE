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

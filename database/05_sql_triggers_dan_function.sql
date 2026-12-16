-- ============================================================================
-- FILE 05: SQL TRIGGERS & STORED FUNCTION
-- Fungsi : 1. trg_validasi_skor_arcade : Validasi otomatis skor & nama pemain
--          2. trg_update_waktu_topup   : Sinkronisasi otomatis last_topup_at
--          3. fn_label_dingdong        : Format angka menjadi '2.500 Dingdong'
-- ============================================================================

USE db_voxcade_uas;

DROP TRIGGER IF EXISTS trg_validasi_skor_arcade;
DROP TRIGGER IF EXISTS trg_update_waktu_topup;
DROP FUNCTION IF EXISTS fn_label_dingdong;

DELIMITER $$

CREATE TRIGGER trg_validasi_skor_arcade
BEFORE INSERT ON arcade_scores
FOR EACH ROW
BEGIN
    IF NEW.high_score < 0 THEN
        SET NEW.high_score = 0;
    END IF;
    IF TRIM(COALESCE(NEW.player_name, '')) = '' THEN
        SET NEW.player_name = 'Tamu';
    END IF;
END$$

CREATE TRIGGER trg_update_waktu_topup
AFTER INSERT ON wallet_topups
FOR EACH ROW
BEGIN
    UPDATE user_wallets
    SET last_topup_at = NEW.topup_at
    WHERE wallet_id = NEW.wallet_id;
END$$

CREATE FUNCTION fn_label_dingdong(p_nominal INT)
RETURNS VARCHAR(40)
DETERMINISTIC
BEGIN
    IF p_nominal <= 0 THEN
        RETURN 'Gratis';
    END IF;
    RETURN CONCAT(REPLACE(FORMAT(p_nominal, 0), ',', '.'), ' Dingdong');
END$$

DELIMITER ;

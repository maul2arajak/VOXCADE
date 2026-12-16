#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MODUL 2: OPERASI CRUD MYSQL (python_sql/operasi_crud.py)
Fungsi : Mengimplementasikan 4 operasi dasar CRUD secara jelas & terpisah:
         - CREATE : create_skor_arcade()  -> INSERT INTO arcade_scores
         - READ   : read_katalog_game()   -> SELECT INNER JOIN 3 tabel
                    read_dompet_player()  -> SELECT Relasi 1:1 + CASE WHEN
                    read_riwayat_topup()  -> SELECT Relasi 1:N wallet_topups
         - UPDATE : update_topup_dingdong() -> UPDATE user_wallets + INSERT audit
         - DELETE : delete_skor_arcade()  -> DELETE FROM arcade_scores WHERE score_id
"""

from __future__ import annotations

from typing import Any, Dict, List
from koneksi_mysql import MySQLConnection


def read_katalog_game(db: MySQLConnection, limit: int = 15) -> List[Dict[str, Any]]:
    """[CRUD - READ] Menampilkan katalog game beserta genre & studio (INNER JOIN)."""
    return db.execute_sql(f"""
        SELECT
            g.game_id,
            g.title AS judul_game,
            c.category_name AS genre,
            d.studio_name AS studio,
            g.price_coins AS harga_dingdong,
            g.version
        FROM games g
        INNER JOIN categories c ON g.category_id = c.category_id
        INNER JOIN developers d ON g.developer_id = d.developer_id
        WHERE g.status = 'published'
        ORDER BY g.game_id ASC
        LIMIT {int(limit)}
    """)


def read_dompet_player(db: MySQLConnection) -> List[Dict[str, Any]]:
    """[CRUD - READ] Relasi 1:1 users <-> user_wallets + Single Row Function (UPPER, CASE WHEN)."""
    return db.execute_sql("""
        SELECT
            u.user_id,
            UPPER(u.username) AS player,
            w.coin_balance AS saldo_dingdong,
            CASE
                WHEN w.coin_balance >= 2000 THEN 'Saldo Tinggi'
                WHEN w.coin_balance >= 1000 THEN 'Saldo Menengah'
                ELSE 'Saldo Dasar'
            END AS kategori_dompet
        FROM users u
        INNER JOIN user_wallets w ON u.user_id = w.user_id
        WHERE u.account_status = 'active'
        ORDER BY w.coin_balance DESC
    """)


def read_riwayat_topup(db: MySQLConnection, limit: int = 10) -> List[Dict[str, Any]]:
    """[CRUD - READ] Membaca log riwayat top-up Koin Dingdong (wallet_topups JOIN users)."""
    return db.execute_sql(f"""
        SELECT
            wt.topup_id,
            u.username AS player,
            wt.dingdong_amount AS nominal_dingdong,
            wt.payment_channel AS kanal_pembayaran,
            wt.topup_at AS waktu_topup
        FROM wallet_topups wt
        INNER JOIN users u ON wt.user_id = u.user_id
        ORDER BY wt.topup_id DESC
        LIMIT {int(limit)}
    """)


def create_skor_arcade(
    db: MySQLConnection,
    username: str,
    game_id: int,
    score: int,
    device: str = "Voxcade Controller",
) -> Dict[str, Any]:
    """[CRUD - CREATE] Menyimpan skor baru ke tabel arcade_scores (SQL INSERT)."""
    safe_user = username.replace("'", "").strip()[:45] or "player_sql"
    safe_dev = device.replace("'", "").strip()[:38] or "Voxcade Controller"
    u_rows = db.execute_sql(f"SELECT user_id FROM users WHERE username = '{safe_user}' LIMIT 1")
    uid_sql = str(int(u_rows[0]["user_id"])) if u_rows and u_rows[0].get("user_id") else "NULL"
    res = db.execute_sql(f"""
        INSERT INTO arcade_scores (user_id, game_id, player_name, high_score, input_device)
        VALUES ({uid_sql}, {int(game_id)}, '{safe_user}', {int(score)}, '{safe_dev}')
    """)
    return res[0]


def update_topup_dingdong(db: MySQLConnection, username: str, amount: int) -> Dict[str, Any]:
    """[CRUD - UPDATE] Menambah saldo Koin Dingdong player + mencatat log audit wallet_topups."""
    safe_user = username.replace("'", "").strip()
    amt = max(100, int(amount))
    res = db.execute_sql(f"""
        UPDATE user_wallets w
        INNER JOIN users u ON w.user_id = u.user_id
        SET
            w.coin_balance = w.coin_balance + {amt},
            w.vip_tier = CASE
                WHEN (w.coin_balance + {amt}) >= 2000 THEN 'gold'
                WHEN (w.coin_balance + {amt}) >= 1000 THEN 'silver'
                ELSE 'bronze'
            END,
            w.last_topup_at = NOW()
        WHERE u.username = '{safe_user}'
    """)
    w_rows = db.execute_sql(
        f"SELECT w.wallet_id, w.user_id FROM user_wallets w INNER JOIN users u ON w.user_id = u.user_id WHERE u.username = '{safe_user}' LIMIT 1"
    )
    if w_rows:
        wid = int(w_rows[0]["wallet_id"])
        uid = int(w_rows[0]["user_id"])
        db.execute_sql(
            f"INSERT INTO wallet_topups (wallet_id, user_id, dingdong_amount, payment_channel) VALUES ({wid}, {uid}, {amt}, 'Python SQL CLI')"
        )
    return res[0]


def delete_skor_arcade(db: MySQLConnection, score_id: int) -> Dict[str, Any]:
    """[CRUD - DELETE] Menghapus baris skor berdasarkan Primary Key score_id."""
    res = db.execute_sql(f"DELETE FROM arcade_scores WHERE score_id = {int(score_id)}")
    return res[0]

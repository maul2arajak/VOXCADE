#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MODUL 3: OPERASI AGGREGATES & ANALITIK MYSQL (python_sql/operasi_aggregates.py)
Fungsi : Mengimplementasikan seluruh fungsi agregasi SQL untuk Laporan & Presentasi UAS:
         - read_database_state()      -> COUNT(*) pada seluruh 12 tabel (Database State)
         - agg_statistik_genre()      -> COUNT, MIN, MAX, AVG, ROUND, GROUP BY, HAVING
         - agg_papan_skor_tertinggi() -> MAX(high_score) + GROUP BY + ORDER BY DESC
         - agg_laporan_royalti()      -> SUM(developer_share 80%), SUM(platform_share 20%), COUNT
         - agg_inventaris_asset_png() -> COUNT(asset_id) per folder game (120 file PNG)
"""

from __future__ import annotations

from typing import Any, Dict, List
from koneksi_mysql import MySQLConnection


def read_database_state(db: MySQLConnection) -> List[Dict[str, Any]]:
    """[DATABASE STATE] Menghitung jumlah baris real-time pada seluruh 12 tabel."""
    tables = [
        "developers", "admins", "categories", "games", "game_assets",
        "users", "user_wallets", "wallet_topups", "transactions",
        "libraries", "reviews", "arcade_scores",
    ]
    rows: List[Dict[str, Any]] = []
    for idx, tbl in enumerate(tables, start=1):
        try:
            cnt_res = db.execute_sql(f"SELECT COUNT(*) AS total FROM `{tbl}`")
            total = cnt_res[0].get("total", 0) if cnt_res else 0
            status = "OK"
        except Exception as err:
            total = 0
            status = f"ERR: {err}"
        rows.append({"no": idx, "nama_tabel": tbl, "jumlah_baris": total, "status": status})
    return rows


def agg_statistik_genre(db: MySQLConnection) -> List[Dict[str, Any]]:
    """[AGGREGATES 1] COUNT, MIN, MAX, AVG, GROUP BY, & HAVING lintas 4 tabel."""
    return db.execute_sql("""
        SELECT
            c.category_name AS genre,
            COUNT(DISTINCT g.game_id) AS total_game,
            MIN(g.price_coins) AS harga_min,
            MAX(g.price_coins) AS harga_max,
            ROUND(AVG(g.price_coins), 1) AS rata_harga,
            COALESCE(MAX(s.high_score), 0) AS rekor_skor_genre,
            COUNT(DISTINCT ga.asset_id) AS total_asset_png
        FROM categories c
        INNER JOIN games g ON c.category_id = g.category_id
        LEFT JOIN arcade_scores s ON g.game_id = s.game_id
        LEFT JOIN game_assets ga ON g.game_id = ga.game_id
        WHERE g.status = 'published'
        GROUP BY c.category_id, c.category_name
        HAVING COUNT(DISTINCT g.game_id) >= 1
        ORDER BY total_game DESC, rekor_skor_genre DESC
    """)


def agg_papan_skor_tertinggi(db: MySQLConnection, limit: int = 10) -> List[Dict[str, Any]]:
    """[AGGREGATES 2] Peringkat skor tertinggi pemain per game (MAX + GROUP BY)."""
    return db.execute_sql(f"""
        SELECT
            MAX(s.score_id) AS score_id,
            s.player_name AS username,
            g.title AS judul_game,
            MAX(s.high_score) AS skor_tertinggi,
            s.input_device AS controller
        FROM arcade_scores s
        INNER JOIN games g ON s.game_id = g.game_id
        GROUP BY s.player_name, g.title, s.input_device
        ORDER BY skor_tertinggi DESC
        LIMIT {int(limit)}
    """)


def agg_laporan_royalti(db: MySQLConnection) -> List[Dict[str, Any]]:
    """[AGGREGATES 3] Total royalti studio 80% & komisi platform 20% (SUM + COUNT + LEFT JOIN)."""
    return db.execute_sql("""
        SELECT
            d.studio_name AS studio,
            COUNT(DISTINCT g.game_id) AS jml_game,
            COUNT(DISTINCT t.transaction_id) AS terjual,
            COALESCE(SUM(t.developer_share), 0) AS royalti_80_dingdong,
            COALESCE(SUM(t.platform_share), 0) AS komisi_20_dingdong
        FROM developers d
        LEFT JOIN games g ON d.developer_id = g.developer_id
        LEFT JOIN transactions t ON g.game_id = t.game_id
        GROUP BY d.developer_id, d.studio_name
        ORDER BY royalti_80_dingdong DESC
    """)


def agg_inventaris_asset_png(db: MySQLConnection, limit: int = 15) -> List[Dict[str, Any]]:
    """[AGGREGATES 4] Jumlah file asset .png per folder game (COUNT + GROUP BY)."""
    return db.execute_sql(f"""
        SELECT
            g.game_id,
            g.title AS judul_game,
            c.category_name AS genre,
            g.folder_path AS folder_game,
            COUNT(ga.asset_id) AS jml_file_png
        FROM games g
        INNER JOIN categories c ON g.category_id = c.category_id
        LEFT JOIN game_assets ga ON g.game_id = ga.game_id
        GROUP BY g.game_id, g.title, c.category_name, g.folder_path
        ORDER BY g.game_id ASC
        LIMIT {int(limit)}
    """)

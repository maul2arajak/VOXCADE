#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PROGRAM UTAMA CLI: VOXCADE PYTHON + MYSQL (python_sql/voxcade_mysql.py)
Fungsi : Antarmuka menu interaktif yang memanggil 3 modul terpisah agar mudah dijelaskan:
         1. koneksi_mysql.py      -> Koneksi ke server MySQL db_voxcade_uas
         2. operasi_crud.py       -> Operasi CREATE, READ, UPDATE, DELETE
         3. operasi_aggregates.py -> Operasi COUNT, SUM, AVG, MIN, MAX, GROUP BY, HAVING
"""

from __future__ import annotations

import json
import sys
from datetime import datetime
from typing import Any, Dict, List

from koneksi_mysql import MySQLConnection
from operasi_crud import (
    create_skor_arcade,
    delete_skor_arcade,
    read_dompet_player,
    read_katalog_game,
    read_riwayat_topup,
    update_topup_dingdong,
)
from operasi_aggregates import (
    agg_inventaris_asset_png,
    agg_laporan_royalti,
    agg_papan_skor_tertinggi,
    agg_statistik_genre,
    read_database_state,
)


def print_ascii_table(title: str, rows: List[Dict[str, Any]]) -> None:
    print(f"\n=== {title} ===")
    if not rows:
        print("(0 baris ditemukan)")
        return
    headers = list(rows[0].keys())
    widths = {h: max(len(str(h)), *(len(str(r.get(h, ""))) for r in rows)) for h in headers}
    sep = "+-" + "-+-".join("-" * widths[h] for h in headers) + "-+"
    head_line = "| " + " | ".join(str(h).ljust(widths[h]) for h in headers) + " |"
    print(sep)
    print(head_line)
    print(sep)
    for r in rows:
        print("| " + " | ".join(str(r.get(h, "")).ljust(widths[h]) for h in headers) + " |")
    print(sep)
    print(f"Total: {len(rows)} baris SQL.")


def _ask_int(prompt: str, default: int, min_val: int = 1) -> int:
    raw = input(prompt).strip()
    if not raw:
        return default
    try:
        return max(min_val, int(raw))
    except ValueError:
        print(f"  [Info] Input bukan angka, memakai nilai default ({default}).")
        return default


def run_cli() -> None:
    print("==========================================================================")
    print("  VOXCADE STORE - PYTHON + MYSQL MODULAR CLIENT (Database: db_voxcade_uas)")
    print("==========================================================================")
    try:
        db = MySQLConnection()
    except Exception as exc:
        print(f"\n[ERROR KONEKSI SQL] {exc}")
        return

    print(f"Status Koneksi : TERHUBUNG ({db.driver_name})")
    print(f"Waktu Server   : {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")

    if "--demo" in sys.argv or "--presentasi" in sys.argv:
        print_ascii_table("0. [DATABASE STATE] 12 TABEL RELASIONAL (db_voxcade_uas)", read_database_state(db))
        print_ascii_table("1. [CRUD - READ] KATALOG GAME & HARGA KOIN DINGDONG", read_katalog_game(db, 12))
        print_ascii_table("2. [CRUD - READ] DOMPET KOIN DINGDONG (RELASI 1:1)", read_dompet_player(db))
        print_ascii_table("3. [AGGREGATES] STATISTIK 7 GENRE (COUNT, MIN, MAX, AVG, HAVING)", agg_statistik_genre(db))
        print_ascii_table("4. [AGGREGATES] PAPAN SKOR USER TERTINGGI (MAX & GROUP BY)", agg_papan_skor_tertinggi(db, 10))
        print_ascii_table("5. [AGGREGATES] ROYALTI STUDIO 80% & KOMISI 20% (SUM & COUNT)", agg_laporan_royalti(db))
        db.close()
        return

    try:
        while True:
            print("\nMenu CRUD & AGGREGATES MySQL 12 Tabel (Database: db_voxcade_uas):")
            print("  --- MODUL CRUD (python_sql/operasi_crud.py) ---")
            print("  [1] READ   : Katalog 30 Game & Harga Koin Dingdong (SELECT INNER JOIN)")
            print("  [2] READ   : Dompet Koin Dingdong Player (Relasi 1:1 + CASE WHEN)")
            print("  [3] CREATE : Tambah Skor Baru ke Tabel arcade_scores (SQL INSERT)")
            print("  [4] UPDATE : Top-Up Koin Dingdong + Audit wallet_topups (SQL UPDATE + INSERT)")
            print("  [5] DELETE : Hapus Data Skor berdasarkan score_id (SQL DELETE WHERE)")
            print("  --- MODUL AGGREGATES (python_sql/operasi_aggregates.py) ---")
            print("  [6] AGGREGATE 1 : Statistik 7 Genre Game (COUNT, MIN, MAX, AVG, GROUP BY, HAVING)")
            print("  [7] AGGREGATE 2 : Papan Skor User Paling Tinggi (MAX & GROUP BY)")
            print("  [8] AGGREGATE 3 : Laporan Royalti Studio 80% & Komisi 20% (SUM & COUNT)")
            print("  [9] PRESENTASI  : Cetak Database State 12 Tabel + Semua Laporan CRUD & Aggregates")
            print("  [0] Keluar")

            choice = input("\nPilih menu SQL [0-9]: ").strip()
            try:
                if choice == "0":
                    print("Koneksi MySQL ditutup. Selesai.")
                    break
                elif choice == "1":
                    print_ascii_table("[READ] KATALOG 30 GAME RETRO & KOIN DINGDONG", read_katalog_game(db, 30))
                elif choice == "2":
                    print_ascii_table("[READ] DOMPET KOIN DINGDONG PLAYER (RELASI 1:1)", read_dompet_player(db))
                elif choice == "3":
                    uname = input("Username Player (contoh: maulana): ").strip() or "maulana"
                    gid = _ask_int("ID Game (1-30, contoh: 1): ", 1, 1)
                    sc = _ask_int("Skor yang Diraih (contoh: 7250): ", 7250, 10)
                    res = create_skor_arcade(db, uname, gid, sc, "Voxcade Controller")
                    print(f"[CRUD CREATE / INSERT OK] Skor {sc} untuk '{uname}' tersimpan (score_id={res.get('last_insert_id')}).")
                    print_ascii_table("PAPAN SKOR TERBARU", agg_papan_skor_tertinggi(db, 10))
                elif choice == "4":
                    uname = input("Username Player (contoh: maulana): ").strip() or "maulana"
                    amt = _ask_int("Jumlah Tambah Koin Dingdong (contoh: 1000): ", 1000, 100)
                    res = update_topup_dingdong(db, uname, amt)
                    print(f"[CRUD UPDATE OK] Baris dompet terpengaruh: {res.get('affected_rows')}.")
                    print_ascii_table("DOMPET DINGDONG TERBARU", read_dompet_player(db))
                    print_ascii_table("LOG AUDIT TOP-UP (wallet_topups)", read_riwayat_topup(db, 5))
                elif choice == "5":
                    print_ascii_table("DAFTAR SKOR SAAT INI (PILIH score_id UNTUK DIHAPUS)", agg_papan_skor_tertinggi(db, 10))
                    sid_raw = input("Masukkan score_id yang ingin dihapus: ").strip()
                    if sid_raw.isdigit():
                        res = delete_skor_arcade(db, int(sid_raw))
                        print(f"[CRUD DELETE OK] score_id={sid_raw} dihapus (baris terpengaruh: {res.get('affected_rows')}).")
                    else:
                        print("Batal menghapus (score_id tidak valid).")
                elif choice == "6":
                    print_ascii_table("[AGGREGATES] STATISTIK 7 GENRE (COUNT, MIN, MAX, AVG, HAVING)", agg_statistik_genre(db))
                elif choice == "7":
                    print_ascii_table("[AGGREGATES] TABEL SKOR USER PALING TINGGI (MAX & GROUP BY)", agg_papan_skor_tertinggi(db, 15))
                elif choice == "8":
                    print_ascii_table("[AGGREGATES] ROYALTI STUDIO 80% & KOMISI 20% (SUM & COUNT)", agg_laporan_royalti(db))
                elif choice == "9":
                    print_ascii_table("0. [DATABASE STATE] 12 TABEL RELASIONAL (db_voxcade_uas)", read_database_state(db))
                    print_ascii_table("1. [READ] KATALOG GAME & KOIN DINGDONG", read_katalog_game(db, 15))
                    print_ascii_table("2. [AGGREGATES] INVENTARIS 120 ASSET PNG (game_assets)", agg_inventaris_asset_png(db, 15))
                    print_ascii_table("3. [READ] RELASI 1:1 DOMPET KOIN DINGDONG", read_dompet_player(db))
                    print_ascii_table("4. [AGGREGATES] STATISTIK 7 GENRE (COUNT, MIN, MAX, AVG, HAVING)", agg_statistik_genre(db))
                    print_ascii_table("5. [AGGREGATES] PAPAN SKOR USER PALING TINGGI (arcade_scores)", agg_papan_skor_tertinggi(db, 10))
                    print_ascii_table("6. [AGGREGATES] ROYALTI STUDIO 80% & KOMISI PLATFORM 20%", agg_laporan_royalti(db))
                else:
                    print("Pilihan tidak dikenali, masukkan angka 0 sampai 9.")
            except Exception as op_err:
                print(f"\n[INFO SQL] Operasi tidak dapat dijalankan: {op_err}")
    except (KeyboardInterrupt, EOFError):
        print("\nProgram dihentikan dengan aman.")
    finally:
        db.close()


if __name__ == "__main__":
    if "--json" in sys.argv:
        try:
            conn = MySQLConnection()
            out = {
                "ok": True,
                "driver": conn.driver_name,
                "state": read_database_state(conn),
                "wallets": read_dompet_player(conn),
                "top_scores": agg_papan_skor_tertinggi(conn, 10),
                "royalties": agg_laporan_royalti(conn),
            }
            conn.close()
            print(json.dumps(out, ensure_ascii=False))
        except Exception as err:
            print(json.dumps({"ok": False, "error": str(err)}, ensure_ascii=False))
    else:
        run_cli()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
MODUL 1: KONEKSI DATABASE MYSQL (python_sql/koneksi_mysql.py)
Fungsi : Mengelola koneksi langsung dari Python ke server MySQL / MariaDB XAMPP
         (database: db_voxcade_uas, port otomatis 3307 atau 3306).
         Mendukung PyMySQL, mysql-connector-python, maupun klien socket bawaan
         Python tanpa perlu instalasi paket tambahan.
"""

from __future__ import annotations

import socket
import struct
from typing import Any, Dict, List, Optional, Tuple


DB_CONFIG = {
    "host": "127.0.0.1",
    "ports": [3307, 3306],
    "user": "root",
    "password": "",
    "database": "db_voxcade_uas",
}


class PureMySQLSocketClient:
    """Klien protokol MySQL v10 murni Python (fallback otomatis tanpa pip install)."""

    CLIENT_LONG_PASSWORD = 1
    CLIENT_FOUND_ROWS = 2
    CLIENT_LONG_FLAG = 4
    CLIENT_CONNECT_WITH_DB = 8
    CLIENT_PROTOCOL_41 = 512
    CLIENT_TRANSACTIONS = 8192
    CLIENT_SECURE_CONNECTION = 32768

    def __init__(self, host: str, port: int, user: str, password: str, database: str):
        self.host = host
        self.port = port
        self.user = user
        self.password = password
        self.database = database
        self.sock: Optional[socket.socket] = None
        self.server_version = ""
        self._connect()

    def _recv_exact(self, n: int) -> bytes:
        buf = bytearray()
        assert self.sock is not None
        while len(buf) < n:
            chunk = self.sock.recv(n - len(buf))
            if not chunk:
                raise ConnectionError("Koneksi socket MySQL terputus.")
            buf.extend(chunk)
        return bytes(buf)

    def _read_packet(self) -> Tuple[int, bytes]:
        hdr = self._recv_exact(4)
        length = hdr[0] | (hdr[1] << 8) | (hdr[2] << 16)
        seq = hdr[3]
        return seq, self._recv_exact(length)

    def _write_packet(self, seq: int, payload: bytes) -> None:
        assert self.sock is not None
        length = len(payload)
        hdr = bytes([length & 0xFF, (length >> 8) & 0xFF, (length >> 16) & 0xFF, seq & 0xFF])
        self.sock.sendall(hdr + payload)

    @staticmethod
    def _read_lenenc_int(data: bytes, pos: int) -> Tuple[Optional[int], int]:
        first = data[pos]
        pos += 1
        if first < 0xFB:
            return first, pos
        if first == 0xFB:
            return None, pos
        if first == 0xFC:
            return struct.unpack_from("<H", data, pos)[0], pos + 2
        if first == 0xFD:
            return data[pos] | (data[pos + 1] << 8) | (data[pos + 2] << 16), pos + 3
        return struct.unpack_from("<Q", data, pos)[0], pos + 8

    @classmethod
    def _read_lenenc_str(cls, data: bytes, pos: int) -> Tuple[Optional[str], int]:
        length, pos = cls._read_lenenc_int(data, pos)
        if length is None:
            return None, pos
        return data[pos : pos + length].decode("utf-8", errors="replace"), pos + length

    def _connect(self) -> None:
        self.sock = socket.create_connection((self.host, self.port), timeout=3.5)
        seq, greeting = self._read_packet()
        if greeting[0] == 0xFF:
            raise RuntimeError("MySQL menolak koneksi awal.")

        end_ver = greeting.index(b"\x00", 1)
        self.server_version = greeting[1:end_ver].decode("utf-8", errors="replace")

        caps = (
            self.CLIENT_LONG_PASSWORD
            | self.CLIENT_FOUND_ROWS
            | self.CLIENT_LONG_FLAG
            | self.CLIENT_CONNECT_WITH_DB
            | self.CLIENT_PROTOCOL_41
            | self.CLIENT_TRANSACTIONS
            | self.CLIENT_SECURE_CONNECTION
        )
        auth_resp = b"\x00" if self.password == "" else b""
        payload = (
            struct.pack("<II", caps, 16 * 1024 * 1024)
            + bytes([45])  # utf8mb4
            + (b"\x00" * 23)
            + self.user.encode("utf-8")
            + b"\x00"
            + auth_resp
            + self.database.encode("utf-8")
            + b"\x00"
        )
        self._write_packet(seq + 1, payload)
        seq_resp, resp = self._read_packet()
        if resp[0] == 0xFE:
            self._write_packet(seq_resp + 1, b"\x00")
            _, resp = self._read_packet()
        if resp[0] == 0xFF:
            err_code = struct.unpack_from("<H", resp, 1)[0]
            msg = resp[9:].decode("utf-8", errors="replace") if resp[3:4] == b"#" else resp[3:].decode("utf-8", errors="replace")
            raise RuntimeError(f"Login MySQL gagal ({err_code}): {msg}")

    def query(self, sql: str) -> List[Dict[str, Any]]:
        self._write_packet(0, b"\x03" + sql.encode("utf-8"))
        _, first_pkt = self._read_packet()

        if first_pkt[0] == 0x00:
            affected, pos = self._read_lenenc_int(first_pkt, 1)
            last_id, _ = self._read_lenenc_int(first_pkt, pos)
            return [{"affected_rows": affected or 0, "last_insert_id": last_id or 0}]

        if first_pkt[0] == 0xFF:
            err_code = struct.unpack_from("<H", first_pkt, 1)[0]
            msg = first_pkt[9:].decode("utf-8", errors="replace") if first_pkt[3:4] == b"#" else first_pkt[3:].decode("utf-8", errors="replace")
            raise RuntimeError(f"SQL Error ({err_code}): {msg}")

        col_count, _ = self._read_lenenc_int(first_pkt, 0)
        assert col_count is not None
        columns: List[str] = []
        for _ in range(col_count):
            _, col_pkt = self._read_packet()
            pos = 0
            for _skip in range(4):
                _, pos = self._read_lenenc_str(col_pkt, pos)
            col_name, pos = self._read_lenenc_str(col_pkt, pos)
            columns.append(col_name or f"col_{len(columns)}")

        _, eof_pkt = self._read_packet()
        rows: List[Dict[str, Any]] = []
        if not (eof_pkt[0] == 0xFE and len(eof_pkt) < 9):
            rows.append(self._parse_row(eof_pkt, columns))

        while True:
            _, row_pkt = self._read_packet()
            if row_pkt[0] == 0xFE and len(row_pkt) < 9:
                break
            if row_pkt[0] == 0xFF:
                msg = row_pkt[9:].decode("utf-8", errors="replace")
                raise RuntimeError(f"SQL Row Error: {msg}")
            rows.append(self._parse_row(row_pkt, columns))
        return rows

    @classmethod
    def _parse_row(cls, pkt: bytes, columns: List[str]) -> Dict[str, Any]:
        pos = 0
        row: Dict[str, Any] = {}
        for col in columns:
            val, pos = cls._read_lenenc_str(pkt, pos)
            row[col] = val
        return row

    def close(self) -> None:
        if self.sock:
            try:
                self._write_packet(0, b"\x01")
                self.sock.close()
            except Exception:
                pass
            self.sock = None


class MySQLConnection:
    """Wrapper koneksi terpadu ke MySQL db_voxcade_uas."""

    def __init__(self) -> None:
        self.driver_name = ""
        self.active_port = 0
        self._dbapi_conn: Any = None
        self._raw_client: Optional[PureMySQLSocketClient] = None
        self._connect_any()

    def _connect_any(self) -> None:
        last_err = ""
        try:
            import pymysql  # type: ignore
            for port in DB_CONFIG["ports"]:
                try:
                    self._dbapi_conn = pymysql.connect(
                        host=DB_CONFIG["host"],
                        port=port,
                        user=DB_CONFIG["user"],
                        password=DB_CONFIG["password"],
                        database=DB_CONFIG["database"],
                        charset="utf8mb4",
                        autocommit=True,
                        cursorclass=pymysql.cursors.DictCursor,
                    )
                    self.active_port = port
                    self.driver_name = f"PyMySQL (127.0.0.1:{port})"
                    return
                except Exception as exc:
                    last_err = str(exc)
        except ImportError:
            pass

        try:
            import mysql.connector  # type: ignore
            for port in DB_CONFIG["ports"]:
                try:
                    self._dbapi_conn = mysql.connector.connect(
                        host=DB_CONFIG["host"],
                        port=port,
                        user=DB_CONFIG["user"],
                        password=DB_CONFIG["password"],
                        database=DB_CONFIG["database"],
                        autocommit=True,
                    )
                    self.active_port = port
                    self.driver_name = f"mysql-connector-python (127.0.0.1:{port})"
                    return
                except Exception as exc:
                    last_err = str(exc)
        except ImportError:
            pass

        for port in DB_CONFIG["ports"]:
            try:
                self._raw_client = PureMySQLSocketClient(
                    host=DB_CONFIG["host"],
                    port=port,
                    user=DB_CONFIG["user"],
                    password=DB_CONFIG["password"],
                    database=DB_CONFIG["database"],
                )
                self.active_port = port
                self.driver_name = f"Python Native MySQL Socket (127.0.0.1:{port} - {self._raw_client.server_version})"
                return
            except Exception as exc:
                last_err = str(exc)

        raise ConnectionError(
            "Tidak dapat terhubung ke MySQL db_voxcade_uas di port 3307 maupun 3306. "
            f"Pastikan MySQL di XAMPP sudah di-Start! Detail: {last_err}"
        )

    def execute_sql(self, sql: str) -> List[Dict[str, Any]]:
        if self._raw_client is not None:
            return self._raw_client.query(sql)

        cur = self._dbapi_conn.cursor()
        cur.execute(sql)
        if cur.description:
            cols = [d[0] for d in cur.description]
            raw_rows = cur.fetchall()
            if raw_rows and isinstance(raw_rows[0], dict):
                return list(raw_rows)
            return [dict(zip(cols, r)) for r in raw_rows]
        return [{"affected_rows": cur.rowcount, "last_insert_id": getattr(cur, "lastrowid", 0)}]

    def close(self) -> None:
        if self._raw_client:
            self._raw_client.close()
        elif self._dbapi_conn:
            self._dbapi_conn.close()

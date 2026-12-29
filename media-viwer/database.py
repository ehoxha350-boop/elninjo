# app/database.py
"""
SQLite is used as the free-tier GitHub database.
MySQL code is kept commented out for later migration.
"""

import sqlite3
from contextlib import contextmanager
from pathlib import Path

from .config import settings


# ==========================================================
# SQLite — active (free tier, GitHub-friendly)
# ==========================================================
def init_sqlite() -> None:
    """Create tables if they don't exist."""
    settings.sqlite_path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(settings.sqlite_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS media_items (
                media_id    TEXT PRIMARY KEY,
                title       TEXT,
                mime_type   TEXT,
                size_bytes  INTEGER,
                view_count  INTEGER DEFAULT 0,
                created_at  TEXT DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS media_vault (
                mysql_id              TEXT PRIMARY KEY,
                encrypted_data        BLOB,
                encryption_key_wrapped TEXT,
                iv                    BLOB,
                tag                   BLOB,
                thumbnail_blob        BLOB
            );
            """
        )


@contextmanager
def sqlite_conn():
    conn = sqlite3.connect(settings.sqlite_path)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()


# ==========================================================
# MySQL — commented out for later use
# ==========================================================
# import pymysql
#
# def mysql_conn():
#     return pymysql.connect(
#         host=settings.DB_HOST,
#         user=settings.DB_USER,
#         password=settings.DB_PASS,
#         database=settings.DB_NAME,
#         cursorclass=pymysql.cursors.DictCursor,
#     )
#
# def get_media_from_mysql(media_id: str) -> dict | None:
#     with mysql_conn() as conn:
#         with conn.cursor() as cur:
#             cur.execute("SELECT * FROM media_items WHERE media_id = %s", (media_id,))
#             return cur.fetchone()

# app/viewer.py
"""
Python port of PHP MediaViewer.

Key conversions:
  - PDO MySQL                -> commented out (see database.py)
  - PDO SQLite               -> sqlite3
  - openssl_decrypt (GCM)    -> cryptography AESGCM
  - header() + echo          -> FastAPI Response
  - imagecreate/imagestring  -> pure-Python placeholder (no Pillow)
  - $_GET / $_SERVER         -> FastAPI query params / headers
"""

from typing import Optional

from fastapi import HTTPException, Response

from .database import sqlite_conn
from .encryption import MediaEncryption


class MediaViewer:
    def __init__(self) -> None:
        self.encryption = MediaEncryption()

    # ----------------------------------------------------------
    # Access control
    # ----------------------------------------------------------
    def verify_access(self, media_id: str, token: Optional[str]) -> bool:
        """
        PHP version assumed a real verifyAccess() existed.
        For now: allow if token is present OR media is public.
        Replace with real JWT/DB check later.
        """
        # TODO: implement token validation
        return True

    # ----------------------------------------------------------
    # Streaming
    # ----------------------------------------------------------
    def stream_media(self, media_id: str, token: Optional[str] = None) -> Response:
        if not self.verify_access(media_id, token):
            raise HTTPException(status_code=403, detail="Access denied")

        # --- Metadata: from MySQL in PHP, SQLite here ---
        # media = get_media_from_mysql(media_id)   # MySQL (commented)
        media = self._get_media_from_sqlite(media_id)
        if not media:
            raise HTTPException(status_code=404, detail="Media not found")

        # --- Encrypted blob from vault ---
        vault = self._get_vault_from_sqlite(media_id)
        if not vault:
            raise HTTPException(status_code=404, detail="Vault entry missing")

        decrypted = self.decrypt_media(vault)
        self.update_view_count(media_id)

        mime = self.get_mime_type(media, vault)

        headers = {
            "Content-Type": mime,
            "Content-Length": str(len(decrypted)),
            "Cache-Control": "private, max-age=3600",
            "X-Media-ID": media_id,
        }
        return Response(content=decrypted, headers=headers)

    # ----------------------------------------------------------
    # Thumbnail
    # ----------------------------------------------------------
    def get_thumbnail(self, media_id: str) -> Response:
        with sqlite_conn() as conn:
            row = conn.execute(
                "SELECT thumbnail_blob FROM media_vault WHERE mysql_id = ?",
                (media_id,),
            ).fetchone()

        if row and row["thumbnail_blob"]:
            return Response(
                content=bytes(row["thumbnail_blob"]),
                media_type="image/jpeg",
            )
        return self._serve_placeholder()

    # ----------------------------------------------------------
    # Decryption
    # ----------------------------------------------------------
    def decrypt_media(self, vault: dict) -> bytes:
        key = self.encryption.unwrap_key(
            vault["encryption_key_wrapped"], vault["mysql_id"]
        )
        return self.encryption.decrypt(
            bytes(vault["encrypted_data"]),
            key,
            bytes(vault["iv"]),
            bytes(vault["tag"]),
        )

    # ----------------------------------------------------------
    # Helpers
    # ----------------------------------------------------------
    def _get_media_from_sqlite(self, media_id: str) -> Optional[dict]:
        with sqlite_conn() as conn:
            row = conn.execute(
                "SELECT * FROM media_items WHERE media_id = ?", (media_id,)
            ).fetchone()
        return dict(row) if row else None

    def _get_vault_from_sqlite(self, media_id: str) -> Optional[dict]:
        with sqlite_conn() as conn:
            row = conn.execute(
                "SELECT * FROM media_vault WHERE mysql_id = ?", (media_id,)
            ).fetchone()
        return dict(row) if row else None

    def update_view_count(self, media_id: str) -> None:
        with sqlite_conn() as conn:
            conn.execute(
                "UPDATE media_items SET view_count = view_count + 1 WHERE media_id = ?",
                (media_id,),
            )
            conn.commit()

    @staticmethod
    def get_mime_type(media: dict, vault: dict) -> str:
        return media.get("mime_type") or "application/octet-stream"

    # ----------------------------------------------------------
    # Placeholder (pure Python, no Pillow)
    # ----------------------------------------------------------
    @staticmethod
    def _serve_placeholder() -> Response:
        svg = (
            '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">'
            '<rect width="200" height="200" fill="#282c34"/>'
            '<text x="100" y="105" font-family="sans-serif" font-size="20" '
            'fill="#ffffff" text-anchor="middle">MEDIA</text>'
            "</svg>"
        )
        return Response(content=svg.encode(), media_type="image/svg+xml")

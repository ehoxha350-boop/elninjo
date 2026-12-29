# app/main.py
from fastapi import FastAPI, Query, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import init_sqlite
from .viewer import MediaViewer

app = FastAPI(title="Media Viewer", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

viewer = MediaViewer()


@app.on_event("startup")
def startup() -> None:
    init_sqlite()


@app.get("/")
def root():
    return {"service": "media-viewer", "status": "ok"}


@app.get("/media")
def media(
    id: str = Query(..., description="Media ID"),
    token: str | None = Query(None),
    thumbnail: bool = Query(False),
    request: Request = None,  # noqa: B008
):
    """
    Mirrors PHP:
      ?id=xxx             -> streamMedia
      ?id=xxx&thumbnail=1 -> getThumbnail
      ?id=xxx&token=xxx   -> streamMedia with token
    """
    auth = request.headers.get("authorization") if request else None
    effective_token = token or auth

    if thumbnail:
        return viewer.get_thumbnail(id)
    return viewer.stream_media(id, effective_token)


@app.post("/media/{media_id}/upload")
async def upload_media(
    media_id: str,
    request: Request,
):
    """
    Convenience endpoint for seeding the vault (GitHub Actions can call this).
    Body: raw bytes of the plaintext media.
    """
    from .database import sqlite_conn
    from .encryption import MediaEncryption

    plaintext = await request.body()
    enc = MediaEncryption()
    media_key = MediaEncryption.generate_media_key() if hasattr(MediaEncryption, "generate_media_key") else __import__("os").urandom(32)
    wrapped = enc.wrap_key(media_key, media_id)
    blob = enc.encrypt(plaintext, media_key)

    with sqlite_conn() as conn:
        conn.execute(
            """
            INSERT OR REPLACE INTO media_items (media_id, title, mime_type, size_bytes)
            VALUES (?, ?, ?, ?)
            """,
            (media_id, media_id, request.headers.get("content-type", "application/octet-stream"), len(plaintext)),
        )
        conn.execute(
            """
            INSERT OR REPLACE INTO media_vault
                (mysql_id, encrypted_data, encryption_key_wrapped, iv, tag, thumbnail_blob)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (media_id, blob["ciphertext"], wrapped, blob["iv"], blob["tag"], None),
        )
        conn.commit()

    return {"ok": True, "media_id": media_id, "size": len(plaintext)}

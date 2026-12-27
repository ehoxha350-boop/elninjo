# app.py
import hashlib
import hmac
import os
from fastapi import FastAPI, Request, HTTPException
from delta_scaled_storage import DeltaScaledStorageSystem
from backends import SQLAlchemyBackend

app = FastAPI(title="Delta Scaled Storage GitHub App")

WEBHOOK_SECRET = os.environ.get("WEBHOOK_SECRET", "")
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./delta_storage.db")

backend = SQLAlchemyBackend(DATABASE_URL)
storage = DeltaScaledStorageSystem(
    internal_delta=8,
    external_delta=2,
    backend=backend,
    external_root=os.environ.get("EXTERNAL_ROOT", "./delta_external_storage"),
)


def _verify(payload: bytes, signature: str) -> bool:
    if not WEBHOOK_SECRET:
        return True
    expected = "sha256=" + hmac.new(
        WEBHOOK_SECRET.encode(), payload, hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(expected, signature or "")


@app.post("/webhook")
async def webhook(request: Request):
    body = await request.body()
    if not _verify(body, request.headers.get("x-hub-signature-256", "")):
        raise HTTPException(status_code=401, detail="invalid signature")

    event = request.headers.get("x-github-event")
    payload = await request.json()

    if event == "push":
        repo = payload["repository"]["full_name"]
        branch = payload["ref"].split("/", 2)[-1]
        commit = payload.get("after", "")
        # Build a synthetic payload; in real use you'd fetch the diff/blobs
        content = f"repo={repo}\nbranch={branch}\ncommit={commit}\n".encode()

        metadata = {
            "access_frequency": "low",
            "retention": "short_term",
            "data_type": "temp",
            "repo": repo,
        }
        ref = storage.store_data(content, metadata=metadata)

        # Optionally push the reference back as an issue comment or file:
        # (left as an exercise — needs an installation token)
        return {"ok": True, "reference": ref}

    if event == "ping":
        return {"ok": True, "msg": "pong"}

    return {"ok": True, "ignored_event": event}


@app.get("/capacity/{delta}")
def capacity(delta: float):
    return storage.calculate_capacity(delta)

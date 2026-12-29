# app/encryption.py
"""
Port of PHP MediaEncryption.

PHP used:
  openssl_decrypt($data, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag)
  unwrapKey($wrapped, $id)

Python equivalent:
  cryptography.hazmat.primitives.ciphers.aead.AESGCM
"""

import base64
import os

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from .config import settings


class MediaEncryption:
    def __init__(self) -> None:
        if not settings.master_key:
            # Generate an ephemeral key for dev — DO NOT use in production
            self._master = AESGCM.generate_key(bit_length=256)
        else:
            self._master = base64.b64decode(settings.master_key)

        if len(self._master) != 32:
            raise ValueError("master_key must be 32 bytes (base64-encoded)")

    # ---------- key wrapping (simple AES-GCM wrap) ----------
    def wrap_key(self, media_key: bytes, media_id: str) -> str:
        aes = AESGCM(self._master)
        nonce = os.urandom(12)
        ct = aes.encrypt(nonce, media_key, media_id.encode())
        return base64.b64encode(nonce + ct).decode()

    def unwrap_key(self, wrapped: str, media_id: str) -> bytes:
        raw = base64.b64decode(wrapped)
        nonce, ct = raw[:12], raw[12:]
        aes = AESGCM(self._master)
        return aes.decrypt(nonce, ct, media_id.encode())

    # ---------- media encryption ----------
    @staticmethod
    def encrypt(plaintext: bytes, key: bytes) -> dict:
        aes = AESGCM(key)
        nonce = os.urandom(12)
        ct = aes.encrypt(nonce, plaintext, None)
        # AESGCM in cryptography appends 16-byte tag at the end
        ciphertext, tag = ct[:-16], ct[-16:]
        return {"iv": nonce, "tag": tag, "ciphertext": ciphertext}

    @staticmethod
    def decrypt(ciphertext: bytes, key: bytes, iv: bytes, tag: bytes) -> bytes:
        aes = AESGCM(key)
        return aes.decrypt(iv, ciphertext + tag, None)

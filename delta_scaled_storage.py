# delta_scaled_storage.py
"""
Python port of PHP DeltaScaledStorageSystem.

Key conversions:
  - PHP hash('sha256', $d, true)  -> hashlib.sha256(d).digest()
  - PHP gzcompress()              -> zlib.compress()
  - PHP str_rot13()               -> codecs.encode(..., 'rot_13')
  - PHP microtime(true)           -> time.perf_counter()
  - PDO/MySQL                     -> pluggable storage backend (see backends.py)
  - base64_encode()               -> base64.b64encode().decode()
"""

import base64
import codecs
import hashlib
import json
import os
import time
import zlib
from dataclasses import dataclass, field, asdict
from typing import Any, Dict, List, Optional


# --------------------------------------------------------------------------
# Pluggable storage backends (replace the inline PDO usage from PHP)
# --------------------------------------------------------------------------
class StorageBackend:
    """Abstract backend. Implement insert_internal / insert_external."""

    def insert_internal(self, delta: int, block_count: int, total_size: int,
                        processing_time: float, blocks_json: str) -> int:
        raise NotImplementedError

    def insert_external(self, delta: int, file_path: str, original_size: int,
                        compressed_size: int, compression_ratio: float) -> int:
        raise NotImplementedError


class InMemoryBackend(StorageBackend):
    """Default backend — useful for tests and for GitHub App serverless runs."""

    def __init__(self) -> None:
        self._internal: List[Dict[str, Any]] = []
        self._external: List[Dict[str, Any]] = []

    def insert_internal(self, delta, block_count, total_size,
                        processing_time, blocks_json) -> int:
        self._internal.append({
            "delta_value": delta,
            "block_count": block_count,
            "total_size": total_size,
            "processing_time": processing_time,
            "blocks_json": blocks_json,
        })
        return len(self._internal)

    def insert_external(self, delta, file_path, original_size,
                        compressed_size, compression_ratio) -> int:
        self._external.append({
            "delta_value": delta,
            "file_path": file_path,
            "original_size": original_size,
            "compressed_size": compressed_size,
            "compression_ratio": compression_ratio,
        })
        return len(self._external)


# --------------------------------------------------------------------------
# Core class
# --------------------------------------------------------------------------
@dataclass
class StorageReference:
    data_id: str
    storage_type: str
    delta_applied: int
    data_size_kb: float
    data_hash: str
    storage_location: str
    timestamp: int
    access_count: int = 0

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


class DeltaScaledStorageSystem:
    POWER_FACTOR = 2048
    BASE_KB = 1.7

    def __init__(
        self,
        internal_delta: int = 8,
        external_delta: int = 2,
        threshold_kb: float = 1024.0,
        backend: Optional[StorageBackend] = None,
        external_root: Optional[str] = None,
    ) -> None:
        self.internal_delta = internal_delta
        self.external_delta = external_delta
        self.threshold_kb = threshold_kb
        self.backend = backend or InMemoryBackend()
        self.external_root = external_root or os.path.join(
            os.getcwd(), "delta_external_storage"
        )
        os.makedirs(self.external_root, exist_ok=True)
        self._references: Dict[str, StorageReference] = {}

    # ---- capacity -------------------------------------------------------
    def calculate_capacity(self, delta: float) -> Dict[str, Any]:
        """∑ = 2048 × (1.7 / ∆³)"""
        capacity_kb = self.POWER_FACTOR * (self.BASE_KB / (delta ** 3))
        return {
            "delta": delta,
            "capacity_kb": capacity_kb,
            "capacity_mb": capacity_kb / 1024,
            "intensity_factor": delta ** 3,
            "formula": f"2048 × (1.7 / {delta}³) = {round(capacity_kb, 2)} KB",
        }

    # ---- public store ---------------------------------------------------
    def store_data(self, data: bytes, metadata: Optional[Dict[str, Any]] = None
                   ) -> Dict[str, Any]:
        if isinstance(data, str):
            data = data.encode("utf-8")
        metadata = metadata or {}

        data_size_kb = len(data) / 1024
        data_hash = hashlib.sha256(data).hexdigest()

        storage_type = self._determine_storage_type(data_size_kb, metadata)

        if storage_type == "internal":
            result = self._store_internal(data, self.internal_delta, metadata)
            delta_applied = self.internal_delta
        else:
            result = self._store_external(data, self.external_delta, metadata)
            delta_applied = self.external_delta

        reference = StorageReference(
            data_id=self._generate_data_id(data_hash),
            storage_type=storage_type,
            delta_applied=delta_applied,
            data_size_kb=data_size_kb,
            data_hash=data_hash,
            storage_location=result["location"],
            timestamp=int(time.time()),
        )
        self._references[reference.data_id] = reference
        return reference.to_dict()

    # ---- decision rules -------------------------------------------------
    def _determine_storage_type(self, size_kb: float,
                                metadata: Dict[str, Any]) -> str:
        # Size-based rules (order matters — matches PHP)
        if size_kb <= 100:
            return "internal"
        if size_kb >= self.threshold_kb:
            return "external"

        # Metadata-based rules
        if metadata.get("access_frequency") == "high":
            return "internal"
        if metadata.get("retention") == "long_term":
            return "external"

        # Content-based rules
        data_type = metadata.get("data_type")
        if data_type in ("cache", "session", "temp"):
            return "internal"
        if data_type in ("archive", "backup", "media"):
            return "external"

        # Default based on delta capacity
        internal_capacity = self.calculate_capacity(self.internal_delta)["capacity_kb"]
        return "internal" if size_kb <= internal_capacity else "external"

    # ---- internal (intensive) ------------------------------------------
    def _store_internal(self, data: bytes, delta: int,
                        metadata: Dict[str, Any]) -> Dict[str, Any]:
        block_size = self._calculate_internal_block_size(delta)
        # Python equivalent of PHP str_split
        blocks = [data[i:i + block_size]
                  for i in range(0, len(data), block_size)] or [b""]

        processed_blocks: List[Dict[str, Any]] = []
        total_time = 0.0

        for index, block in enumerate(blocks):
            start = time.perf_counter()
            processed = self._apply_intensive_processing(block, delta)
            elapsed = time.perf_counter() - start
            total_time += elapsed

            processed_blocks.append({
                "index": index,
                "original_size": len(block),
                "processed_size": len(processed),
                "processing_time": elapsed,
                "hash": hashlib.sha256(processed).hexdigest(),
                "data": base64.b64encode(processed).decode("ascii"),
            })

        internal_id = self.backend.insert_internal(
            delta=delta,
            block_count=len(processed_blocks),
            total_size=len(data),
            processing_time=total_time,
            blocks_json=json.dumps(processed_blocks),
        )

        return {
            "location": f"internal://{internal_id}",
            "block_count": len(processed_blocks),
            "total_processing_time": total_time,
            "intensity_factor": delta ** 3,
        }

    # ---- external (expansive) ------------------------------------------
    def _store_external(self, data: bytes, delta: int,
                        metadata: Dict[str, Any]) -> Dict[str, Any]:
        filename = hashlib.sha256(data + str(time.time()).encode()).hexdigest() + ".dat"
        filepath = os.path.join(self.external_root, filename)

        compressed = self._compress_for_external(data, delta)
        with open(filepath, "wb") as f:
            f.write(compressed)

        ratio = len(compressed) / len(data) if len(data) else 0.0

        external_id = self.backend.insert_external(
            delta=delta,
            file_path=filepath,
            original_size=len(data),
            compressed_size=len(compressed),
            compression_ratio=ratio,
        )

        return {
            "location": f"external://{external_id}",
            "file_path": filepath,
            "compression_ratio": ratio,
            "storage_class": self._determine_storage_class(delta),
        }

    # ---- helpers --------------------------------------------------------
    def _calculate_internal_block_size(self, delta: int) -> int:
        # Mirrors "intensity factor" idea: higher delta → smaller blocks
        # (PHP version had no concrete impl — provide a reasonable one)
        base = max(1, int(4096 / (delta ** 3)))
        return base

    def _apply_intensive_processing(self, data: bytes, delta: int) -> bytes:
        intensity = min(int(delta ** 3), 100)
        processed = data
        for i in range(intensity):
            op = i % 5
            try:
                if op == 0:
                    processed = hashlib.sha256(processed).digest()
                elif op == 1:
                    processed = zlib.compress(processed)
                elif op == 2:
                    processed = self._xor_transform(processed, i)
                elif op == 3:
                    processed = codecs.encode(
                        processed.decode("latin-1"), "rot_13"
                    ).encode("latin-1")
                elif op == 4:
                    processed = self._matrix_transform(processed)
            except Exception:
                # PHP silently bails out with the original block
                return data
            if not processed:
                return data
        return processed

    @staticmethod
    def _xor_transform(data: bytes, key: int) -> bytes:
        k = key & 0xFF
        return bytes(b ^ k for b in data)

    @staticmethod
    def _matrix_transform(data: bytes) -> bytes:
        # Transpose in rows of 4 (inverse of PHP's hypothetical matrixTransform)
        if len(data) < 4:
            return data
        padded = data + b"\0" * ((4 - len(data) % 4) % 4)
        rows = [padded[i:i + 4] for i in range(0, len(padded), 4)]
        cols = list(zip(*rows))
        return b"".join(bytes(c) for c in cols)

    def _compress_for_external(self, data: bytes, delta: int) -> bytes:
        # Lower delta → lighter compression (expansive storage)
        level = max(1, min(9, 9 - delta))  # delta=2 → level 7
        return zlib.compress(data, level)

    def _determine_storage_class(self, delta: int) -> str:
        if delta <= 2:
            return "cold"
        if delta <= 5:
            return "warm"
        return "hot"

    @staticmethod
    def _generate_data_id(data_hash: str) -> str:
        return f"ds_{data_hash[:16]}"

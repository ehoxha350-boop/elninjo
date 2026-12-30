import { DEFAULT_CONFIG, STORAGE_TYPE } from "./constants.js";
import { calculateCapacity } from "./capacity.js";
import { determineStorageType } from "./routing.js";
import {
  applyIntensiveProcessing,
  reverseIntensiveProcessing,
  compressBytes,
  decompressBytes,
  makeId,
  toBytes,
} from "./processor.js";
import { MemoryBackend } from "./backends/memory.js";

export class DeltaScaledStorageSystem {
  constructor(options = {}) {
    this.config = { ...DEFAULT_CONFIG, ...options };
    this.backend = options.backend || new MemoryBackend();
  }

  calculateCapacity(delta) {
    return calculateCapacity(delta);
  }

  async storeData(data, metadata = {}) {
    const bytes = toBytes(data);
    const sizeKB = bytes.length / 1024;
    const hash = makeId(bytes);

    const storageType = determineStorageType(sizeKB, metadata, this.config);
    const delta =
      storageType === STORAGE_TYPE.INTERNAL
        ? this.config.internalDelta
        : this.config.externalDelta;

    const result =
      storageType === STORAGE_TYPE.INTERNAL
        ? await this._storeInternal(bytes, delta, metadata)
        : await this._storeExternal(bytes, delta, metadata);

    const reference = {
      data_id: `ds_${hash}`,
      storage_type: storageType,
      delta_applied: delta,
      data_size_kb: sizeKB,
      data_hash: hash,
      storage_location: result.location,
      timestamp: Math.floor(Date.now() / 1000),
      access_count: 0,
    };

    await this.backend.saveReference(reference);
    return reference;
  }

  async _storeInternal(data, delta, metadata) {
    const blockSize = Math.max(1, Math.floor(4096 / Math.pow(delta, 3)));
    const blocks = [];
    for (let i = 0; i < data.length; i += blockSize) {
      blocks.push(data.subarray(i, Math.min(i + blockSize, data.length)));
    }

    const processedBlocks = [];
    let totalTime = 0;

    for (let index = 0; index < blocks.length; index++) {
      const block = blocks[index];
      const t0 = performance.now();
      const processed = applyIntensiveProcessing(block, delta);
      const elapsed = (performance.now() - t0) / 1000;
      totalTime += elapsed;

      processedBlocks.push({
        index,
        original_size: block.length,
        processed_size: processed.length,
        processing_time: elapsed,
        hash: makeId(processed),
        data: bytesToBase64(processed),
      });
    }

    const internalId = await this.backend.insertInternal({
      delta,
      block_count: processedBlocks.length,
      total_size: data.length,
      processing_time: totalTime,
      blocks_json: JSON.stringify(processedBlocks),
    });

    return {
      location: `internal://${internalId}`,
      block_count: processedBlocks.length,
      total_processing_time: totalTime,
      intensity_factor: Math.pow(delta, 3),
    };
  }

  async _storeExternal(data, delta, metadata) {
    const level = Math.max(1, Math.min(9, 9 - delta));
    const compressed = await compressBytes(data, level);
    const ratio = data.length > 0 ? compressed.length / data.length : 0;

    const externalId = await this.backend.insertExternal({
      delta_value: delta,
      compressed_data: compressed,
      original_size: data.length,
      compressed_size: compressed.length,
      compression_ratio: ratio,
    });

    return {
      location: `external://${externalId}`,
      compression_ratio: ratio,
      storage_class: this._determineStorageClass(delta),
    };
  }

  async retrieveData(dataId) {
    const ref = await this.backend.getReference(dataId);
    if (!ref) throw new Error(`Reference not found: ${dataId}`);

    ref.access_count = (ref.access_count || 0) + 1;
    await this.backend.saveReference(ref);

    if (ref.storage_type === STORAGE_TYPE.INTERNAL) {
      const match = /^internal:\/\/(.+)$/.exec(ref.storage_location);
      if (!match) throw new Error("Invalid internal storage location");
      const row = await this.backend.getInternal(match[1]);
      if (!row) throw new Error("Internal data not found");
      const processedBlocks = JSON.parse(row.blocks_json);
      const chunks = processedBlocks.map((block) => {
        const restored = reverseIntensiveProcessing(
          base64ToBytes(block.data),
          ref.delta_applied
        );
        return restored.subarray(0, block.original_size);
      });
      const size = chunks.reduce((total, chunk) => total + chunk.length, 0);
      const data = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        data.set(chunk, offset);
        offset += chunk.length;
      }
      return data;
    }

    const match = /^external:\/\/(.+)$/.exec(ref.storage_location);
    if (!match) throw new Error("Invalid external storage location");
    const row = await this.backend.getExternal(match[1]);
    if (!row) throw new Error("External data not found");
    return decompressBytes(row.compressed_data);
  }

  _determineStorageClass(delta) {
    if (delta <= 2) return "cold";
    if (delta <= 5) return "warm";
    return "hot";
  }
}

/** Pure-JS base64 (no btoa dependency for Node safety) */
export function bytesToBase64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  if (typeof btoa === "function") return btoa(s);
  return Buffer.from(bytes).toString("base64");
}

export function base64ToBytes(b64) {
  if (typeof atob === "function") {
    const s = atob(b64);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(b64, "base64"));
}

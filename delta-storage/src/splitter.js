// packages/dual-delta/src/splitter.js
import { makeId } from "./processor.js";

function toBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (typeof data === "string") return new TextEncoder().encode(data);
  throw new Error("Unsupported data type");
}

/**
 * Split for internal: small blocks, each gets intensive processing.
 */
export function splitForInternal(data, blockSize, delta, intensiveProcess) {
  const bytes = toBytes(data);
  const blocks = [];
  for (let i = 0, idx = 0; i < bytes.length; i += blockSize, idx++) {
    const block = bytes.subarray(i, Math.min(i + blockSize, bytes.length));
    const processed = intensiveProcess(block, delta);
    blocks.push({
      index: idx,
      original_size: block.length,
      size: processed.length,
      data: processed,
      hash: makeId(processed),
      delta_applied: delta,
    });
  }
  return blocks;
}

/**
 * Split for external: large blocks, minimal compression.
 */
export function splitForExternal(data, blockSize, delta, compressBlock) {
  const bytes = toBytes(data);
  const blocks = [];
  for (let i = 0, idx = 0; i < bytes.length; i += blockSize, idx++) {
    const block = bytes.subarray(i, Math.min(i + blockSize, bytes.length));
    const compressed = compressBlock(block, delta);
    blocks.push({
      index: idx,
      original_size: block.length,
      size: compressed.length,
      data: compressed,
      hash: makeId(compressed),
      delta_applied: delta,
    });
  }
  return blocks;
}

export { toBytes };

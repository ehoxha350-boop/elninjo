// packages/dual-exponent/src/splitter.js
import { makeId, intensiveProcess } from "./processor.js";

function toBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (typeof data === "string") return new TextEncoder().encode(data);
  throw new Error("Unsupported data type");
}

export function splitInternal(bytes, blockSize, delta) {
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
      tier: "internal",
      delta_applied: delta,
    });
  }
  return blocks;
}

export function splitExternal(bytes, blockSize, delta) {
  const blocks = [];
  for (let i = 0, idx = 0; i < bytes.length; i += blockSize, idx++) {
    const block = bytes.subarray(i, Math.min(i + blockSize, bytes.length));
    blocks.push({
      index: idx,
      original_size: block.length,
      size: block.length,
      data: block,
      hash: makeId(block),
      tier: "external",
      delta_applied: delta,
    });
  }
  return blocks;
}

export { toBytes };

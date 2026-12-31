// packages/dual-exponent/src/analyzer.js
import { PLACEMENT } from "constants/./constants.js";

const FREQ_SCORES = { high: 0.4, medium: 0.2, low: 0 };
const VOL_SCORES = { high: 0.3, medium: 0.1, low: 0 };
const RET_SCORES = { long: 0.3, medium: 0.1, short: 0 };
const PATTERN_SCORES = { sequential: 0.3, random: 0 };

function toBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (typeof data === "string") return new TextEncoder().encode(data);
  throw new Error("Unsupported data type");
}

export function internalScore(bytes, metadata, internalCapKB) {
  let score = 0;

  const sizeKB = bytes.length / 1024;
  const sizeFactor = Math.max(0, 1 - sizeKB / (internalCapKB * 0.5));
  score += sizeFactor * 0.3;

  score += FREQ_SCORES[metadata?.access_frequency ?? "medium"] ?? 0.1;
  score += VOL_SCORES[metadata?.volatility ?? "medium"] ?? 0.05;

  return score;
}

export function externalScore(bytes, metadata, externalCapKB) {
  let score = 0;

  const sizeKB = bytes.length / 1024;
  const sizeFactor = Math.min(1, sizeKB / (externalCapKB * 2));
  score += sizeFactor * 0.4;

  score += RET_SCORES[metadata?.retention ?? "medium"] ?? 0.05;
  score += PATTERN_SCORES[metadata?.access_pattern ?? "sequential"] ?? 0.1;

  return score;
}

/**
 * Simple entropy (Shannon, bits/byte) — used for display only.
 */
export function calculateEntropy(bytes) {
  const counts = new Uint32Array(256);
  for (let i = 0; i < bytes.length; i++) counts[bytes[i]]++;
  const len = bytes.length || 1;
  let H = 0;
  for (let i = 0; i < 256; i++) {
    if (counts[i]) {
      const p = counts[i] / len;
      H -= p * Math.log2(p);
    }
  }
  return H;
}

/**
 * Rough compressibility estimate (0 = incompressible, 1 = very compressible).
 */
export function estimateCompressibility(bytes) {
  if (!bytes.length) return 0;
  const seen = new Uint32Array(256);
  let unique = 0;
  for (let i = 0; i < bytes.length; i++) {
    if (seen[bytes[i]]++ === 0) unique++;
  }
  return 1 - unique / 256;
}

export function analyzeData(data, metadata, internalCapKB, externalCapKB) {
  const bytes = toBytes(data);
  const iScore = internalScore(bytes, metadata, internalCapKB);
  const eScore = externalScore(bytes, metadata, externalCapKB);

  let placement;
  if (iScore > eScore * 2) placement = PLACEMENT.INTERNAL;
  else if (eScore > iScore * 2) placement = PLACEMENT.EXTERNAL;
  else placement = PLACEMENT.HYBRID;

  return {
    placement,
    internal_score: iScore,
    external_score: eScore,
    size_kb: bytes.length / 1024,
    entropy: calculateEntropy(bytes),
    compressibility: estimateCompressibility(bytes),
  };
}

export { toBytes };

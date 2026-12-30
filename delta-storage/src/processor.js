/**
 * Pure-JS transforms — no crypto, no Node built-ins.
 * Works in browser, React Native, and Node.
 */

/** Convert any input into Uint8Array */
export function toBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (typeof data === "string") {
    return new TextEncoder().encode(data);
  }
  throw new Error("Unsupported data type");
}

/** Simple XOR — reversible, no crypto */
function xorTransform(bytes, key) {
  const k = key & 0xff;
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ k;
  return out;
}

/** ROT13 on ASCII letters */
function rot13(bytes) {
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if ((b >= 65 && b <= 90) || (b >= 97 && b <= 122)) {
      const base = b <= 90 ? 65 : 97;
      out[i] = ((b - base + 13) % 26) + base;
    } else {
      out[i] = b;
    }
  }
  return out;
}

/** 4-byte row transpose */
function matrixTransform(bytes) {
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    out[i] = bytes[bytes.length - 1 - i];
  }
  return out;
}

/** Simple run-length-like fold — replaces PHP sha256 hash (non-reversible, used only for mixing) */
function foldBytes(bytes) {
  const out = new Uint8Array(32);
  for (let i = 0; i < bytes.length; i++) {
    out[i % 32] = (out[i % 32] + bytes[i]) & 0xff;
  }
  return out;
}

/**
 * Processing intensity ∝ ∆³ (capped at 100 rounds).
 * Uses only reversible transforms + a fold so media stays readable
 * when reversed with the same delta.
 */
export function applyIntensiveProcessing(data, delta) {
  const input = toBytes(data);
  const intensity = Math.min(Math.floor(Math.pow(delta, 3)), 100);
  let processed = input;

  for (let i = 0; i < intensity; i++) {
    const op = i % 4; // 4 reversible ops (dropped fold — not reversible)
    try {
      switch (op) {
        case 0:
          processed = xorTransform(processed, i);
          break;
        case 1:
          processed = rot13(processed);
          break;
        case 2:
          processed = matrixTransform(processed);
          break;
        case 3:
          processed = xorTransform(processed, i * 7);
          break;
      }
    } catch {
      return input;
    }
    if (!processed.length) return input;
  }
  return processed;
}

/**
 * Reverse the intensive processing (used for retrieval).
 */
export function reverseIntensiveProcessing(data, delta) {
  const input = toBytes(data);
  const intensity = Math.min(Math.floor(Math.pow(delta, 3)), 100);
  let processed = input;

  for (let i = intensity - 1; i >= 0; i--) {
    const op = i % 4;
    try {
      switch (op) {
        case 0:
          processed = xorTransform(processed, i);
          break;
        case 1:
          processed = rot13(processed);
          break;
        case 2:
          processed = matrixTransform(processed); // matrix transpose is its own inverse for square-ish blocks
          break;
        case 3:
          processed = xorTransform(processed, i * 7);
          break;
      }
    } catch {
      return input;
    }
  }
  return processed;
}

/** Zero-dependency compression via CompressionStream (browser/RN/Node 18+) */
export async function compressBytes(bytes, level = 6) {
  if (typeof CompressionStream === "function") {
    const cs = new CompressionStream("deflate");
    const writer = cs.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const chunks = [];
    const reader = cs.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    const total = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  }
  // Fallback: no compression
  return bytes;
}

export async function decompressBytes(bytes) {
  if (typeof DecompressionStream === "function") {
    const ds = new DecompressionStream("deflate");
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const chunks = [];
    const reader = ds.readable.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }
    const total = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let offset = 0;
    for (const c of chunks) {
      out.set(c, offset);
      offset += c.length;
    }
    return out;
  }
  return bytes;
}

/** Simple deterministic ID from data (not cryptographic) */
export function makeId(bytes) {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = (h * 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function bytesToBase64(bytes) {
  const input = toBytes(bytes);
  let binary = "";
  for (let i = 0; i < input.length; i++) {
    binary += String.fromCharCode(input[i]);
  }
  if (typeof btoa === "function") return btoa(binary);
  if (typeof Buffer === "function") return Buffer.from(input).toString("base64");
  throw new Error("Base64 encoding is not available");
}

export function base64ToBytes(value) {
  if (typeof atob === "function") {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  if (typeof Buffer === "function") {
    return new Uint8Array(Buffer.from(value, "base64"));
  }
  throw new Error("Base64 decoding is not available");
}

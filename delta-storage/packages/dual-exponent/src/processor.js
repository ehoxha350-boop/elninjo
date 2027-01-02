// packages/dual-exponent/src/processor.js
/**
 * Pure-JS reversible transforms — no crypto.
 */

function xorBytes(bytes, key) {
  const k = key & 0xff;
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ k;
  return out;
}

function invertBytes(bytes) {
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[i] ^ 0xff;
  return out;
}

function transpose4(bytes) {
  if (bytes.length < 4) return bytes;
  const padded = new Uint8Array(bytes.length + ((4 - (bytes.length % 4)) % 4));
  padded.set(bytes);
  const rows = padded.length / 4;
  const out = new Uint8Array(padded.length);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < rows; r++) out[c * rows + r] = padded[r * 4 + c];
  }
  return out;
}

export function intensiveProcess(block, delta) {
  const rounds = Math.min(Math.floor(Math.pow(delta, 3)), 10);
  let out = block;
  for (let i = 0; i < rounds; i++) {
    switch (i % 3) {
      case 0: out = xorBytes(out, i); break;
      case 1: out = invertBytes(out); break;
      case 2: out = transpose4(out); break;
    }
  }
  return out;
}

export function reverseIntensiveProcess(block, delta) {
  const rounds = Math.min(Math.floor(Math.pow(delta, 3)), 10);
  let out = block;
  for (let i = rounds - 1; i >= 0; i--) {
    switch (i % 3) {
      case 0: out = xorBytes(out, i); break;
      case 1: out = invertBytes(out); break;
      case 2: out = transpose4(out); break;
    }
  }
  return out;
}

export function makeId(bytes) {
  let h = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i++) {
    h ^= bytes[i];
    h = (h * 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

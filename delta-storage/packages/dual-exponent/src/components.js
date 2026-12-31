// packages/dual-exponent/src/components.js
import {
  POWER_FACTOR,
  BASE_KB,
  BASE_BLOCK_BYTES,
  BASE_BUFFER_BYTES,
  NET_EXPONENT,
} from "./constants.js";

/**
 * Internal: ∆³ fast-growing.
 */
export function createInternalComponent(baseDelta) {
  const exponent = 3;
  const capacityKB = BASE_KB * POWER_FACTOR * Math.pow(baseDelta, exponent);
  const blockSize = Math.floor(BASE_BLOCK_BYTES * Math.pow(baseDelta, exponent));

  return {
    type: "internal",
    exponent,
    growth_rate: "cubic",
    capacity_kb: capacityKB,
    capacity_mb: capacityKB / 1024,
    block_size: blockSize,
    access_pattern: "random_frequent",
    compression: "lz4_high",
    encryption: "chacha20_poly1305",
    replication: "synchronous_3x",
    complexity_score: Math.pow(baseDelta, exponent),
  };
}

/**
 * External: ∆^(1/3) slow-growing.
 */
export function createExternalComponent(baseDelta) {
  const exponent = 1 / 3;
  const capacityKB = (BASE_KB * POWER_FACTOR) / Math.pow(baseDelta, exponent);
  const blockSize = Math.floor(BASE_BLOCK_BYTES * Math.pow(baseDelta, exponent));

  return {
    type: "external",
    exponent,
    growth_rate: "cubic_root",
    capacity_kb: capacityKB,
    capacity_mb: capacityKB / 1024,
    block_size: blockSize,
    access_pattern: "sequential_infrequent",
    compression: "zstd_max",
    encryption: "aes_256_xts",
    replication: "asynchronous_2x",
    stability_score: Math.pow(baseDelta, exponent),
  };
}

/**
 * Bridge: ∆³ / ∆^(1/3) = ∆^(8/3)
 */
export function createBridgeLayer(baseDelta) {
  const internalRate = Math.pow(baseDelta, 3);
  const externalRate = Math.pow(baseDelta, 1 / 3);
  const ratio = internalRate / externalRate;

  return {
    type: "bridge",
    function: "∆³ / ∆^(1/3) = ∆^(8/3)",
    net_exponent: NET_EXPONENT,
    transfer_rate: ratio,
    buffer_size: Math.floor(BASE_BUFFER_BYTES * ratio),
    sync_policy: "adaptive",
    compression_bridge: "brotli",
    encryption_bridge: "aes_256_gcm",
  };
}

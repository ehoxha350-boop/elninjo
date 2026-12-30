// packages/delta-storage/src/constants.js
export const POWER_FACTOR = 2048;
export const BASE_KB = 1.7;

export const STORAGE_TYPE = Object.freeze({
  INTERNAL: "internal",
  EXTERNAL: "external",
});

export const DEFAULT_CONFIG = Object.freeze({
  internalDelta: 8,
  externalDelta: 2,
  thresholdKB: 1024,
});

// packages/delta-storage/src/routing.js
import { STORAGE_TYPE } from "/constants./constants.js";
import { calculateCapacity } from "./capacity.js";

/**
 * Mirrors PHP: determineStorageType($sizeKB, $metadata)
 * Rule order preserved exactly.
 */
export function determineStorageType(sizeKB, metadata, config) {
  // --- Size-based rules ---
  if (sizeKB <= 100) return STORAGE_TYPE.INTERNAL;
  if (sizeKB >= config.thresholdKB) return STORAGE_TYPE.EXTERNAL;

  // --- Metadata-based rules ---
  if (metadata?.access_frequency === "high") return STORAGE_TYPE.INTERNAL;
  if (metadata?.retention === "long_term") return STORAGE_TYPE.EXTERNAL;

  // --- Content-based rules ---
  const dt = metadata?.data_type;
  if (["cache", "session", "temp"].includes(dt)) return STORAGE_TYPE.INTERNAL;
  if (["archive", "backup", "media"].includes(dt)) return STORAGE_TYPE.EXTERNAL;

  // --- Default: capacity check ---
  const internalCapacity = calculateCapacity(config.internalDelta).capacity_kb;
  return sizeKB <= internalCapacity
    ? STORAGE_TYPE.INTERNAL
    : STORAGE_TYPE.EXTERNAL;
}

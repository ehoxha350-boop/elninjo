import { STORAGE_TYPE } from "./constants.js";
import { calculateCapacity } from "./capacity.js";

export function determineStorageType(sizeKB, metadata = {}, config) {
  if (!Number.isFinite(sizeKB) || sizeKB < 0) {
    throw new RangeError("sizeKB must be a non-negative finite number");
  }

  if (sizeKB <= 100) return STORAGE_TYPE.INTERNAL;
  if (sizeKB >= config.thresholdKB) return STORAGE_TYPE.EXTERNAL;

  if (metadata.access_frequency === "high") return STORAGE_TYPE.INTERNAL;
  if (metadata.retention === "long_term") return STORAGE_TYPE.EXTERNAL;

  const dataType = metadata.data_type;
  if (["cache", "session", "temp"].includes(dataType)) return STORAGE_TYPE.INTERNAL;
  if (["archive", "backup", "media"].includes(dataType)) return STORAGE_TYPE.EXTERNAL;

  const internalCapacity = calculateCapacity(config.internalDelta).capacity_kb;
  return sizeKB <= internalCapacity
    ? STORAGE_TYPE.INTERNAL
    : STORAGE_TYPE.EXTERNAL;
}

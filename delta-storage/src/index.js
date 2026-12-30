// packages/delta-storage/src/index.js
export { DeltaScaledStorageSystem } from "./storage.js";
export { calculateCapacity } from "/capacity./capacity.js";
export { determineStorageType } from "./routing.js";
export {
  applyIntensiveProcessing,
  reverseIntensiveProcessing,
  compressBytes,
  decompressBytes,
  makeId,
  toBytes,
} from "./processor.js";
export { STORAGE_TYPE, DEFAULT_CONFIG } from "./constants.js";

export { MemoryBackend } from "./backends/memory.js";
export { GitHubBackend } from "./backends/github.js";

export { DeltaScaledStorageSystem } from "./storage.js";
export { calculateCapacity } from "./capacity.js";
export { determineStorageType } from "./routing.js";
export {
  applyIntensiveProcessing,
  reverseIntensiveProcessing,
  compressBytes,
  decompressBytes,
  bytesToBase64,
  base64ToBytes,
  makeId,
  toBytes,
} from "./processor.js";
export { STORAGE_TYPE, DEFAULT_CONFIG } from "./constants.js";

export { MemoryBackend } from "./backends/memory.js";
export { GitHubBackend } from "./backends/github.js";
export { FilesystemBackend } from "./backends/filesystem.js";

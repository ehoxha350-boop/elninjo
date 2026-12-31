
// packages/dual-exponent/src/index.js
export { DualExponentStructure } from "./system.js";
export {
  createInternalComponent,
  createExternalComponent,
  createBridgeLayer,
} from "./components.js";
export {
  analyzeData,
  calculateEntropy,
  estimateCompressibility,
} from "./analyzer.js";
export { splitInternal, splitExternal } from "./splitter.js";
export {
  intensiveProcess,
  reverseIntensiveProcess,
  makeId,
} from "./processor.js";
export {
  formatInternal,
  formatExternal,
  formatBridge,
  formatAnalysis,
  formatReference,
} from "./display.js";
export { MemoryBackend } from "./backends/memory.js";
export {
  PLACEMENT,
  DEFAULT_CONFIG,
  INTERNAL_EXPONENT,
  EXTERNAL_EXPONENT,
  NET_EXPONENT,
} from "./constants.js";

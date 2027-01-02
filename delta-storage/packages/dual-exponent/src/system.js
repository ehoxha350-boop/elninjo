// packages/dual-exponent/src/system.js
import { DEFAULT_CONFIG, PLACEMENT } from "./constants.js";
import {
  createInternalComponent,
  createExternalComponent,
  createBridgeLayer,
} from "./components.js";
import { analyzeData, toBytes } from "./analyzer.js";
import { splitInternal, splitExternal } from "./splitter.js";
import {
  reverseIntensiveProcess,
  makeId,
} from "./processor.js";
import { MemoryBackend } from "./backends/memory.js";

export class DualExponentStructure {
  constructor(options = {}) {
    this.config = { ...DEFAULT_CONFIG, ...options };
    this.backend = options.backend || new MemoryBackend();

    this.internal = createInternalComponent(this.config.baseDelta);
    this.external = createExternalComponent(this.config.baseDelta);
    this.bridge = createBridgeLayer(this.config.baseDelta);
  }

  async storeData(data, metadata = {}) {
    const bytes = toBytes(data);
    const hash = makeId(bytes);

    const analysis = analyzeData(
      bytes,
      metadata,
      this.internal.capacity_kb,
      this.external.capacity_kb
    );

    let location;
    if (analysis.placement === PLACEMENT.INTERNAL) {
      location = await this._storeInternal(bytes, metadata);
    } else if (analysis.placement === PLACEMENT.EXTERNAL) {
      location = await this._storeExternal(bytes, metadata);
    } else {
      location = await this._storeHybrid(bytes, metadata);
    }

    const reference = {
      data_id: `d${this.config.baseDelta}_${hash}`,
      delta_applied: this.config.baseDelta,
      total_size: bytes.length,
      internal_component: this.internal.exponent,
      external_component: this.external.exponent,
      net_exponent: this.config.internalExponent - this.config.externalExponent,
      location,
      analysis,
      timestamp: Math.floor(Date.now() / 1000),
      bridge_config: this.bridge,
    };

    await this.backend.saveReference(reference);
    return reference;
  }

  async retrieveData(dataId) {
    const ref = await this.backend.getReference(dataId);
    if (!ref) throw new Error(`Reference not found: ${dataId}`);

    const entry = await this.backend.getBlocks(ref.location);
    if (!entry) throw new Error(`Blocks not found: ${ref.location}`);

    const chunks = [];
    for (const block of entry.blocks) {
      if (block.tier === "internal") {
        chunks.push(reverseIntensiveProcess(block.data, block.delta_applied));
      } else {
        chunks.push(block.data);
      }
    }

    const total = chunks.reduce((s, c) => s + c.length, 0);
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
      out.set(c, off);
      off += c.length;
    }
    return { reference: ref, data: out };
  }

  // ---------------- internals ----------------
  async _storeInternal(bytes, metadata) {
    const blocks = splitInternal(
      bytes,
      this.internal.block_size,
      this.config.baseDelta
    );
    return await this.backend.insertBlocks({
      tier: "internal",
      delta: this.config.baseDelta,
      blocks,
      metadata,
    });
  }

  async _storeExternal(bytes, metadata) {
    const blocks = splitExternal(
      bytes,
      this.external.block_size,
      this.config.baseDelta
    );
    return await this.backend.insertBlocks({
      tier: "external",
      delta: this.config.baseDelta,
      blocks,
      metadata,
    });
  }

  async _storeHybrid(bytes, metadata) {
    // Split at 50/50 — internal gets first half, external gets second
    const mid = Math.floor(bytes.length / 2);
    const a = bytes.subarray(0, mid);
    const b = bytes.subarray(mid);

    const internalBlocks = splitInternal(
      a,
      this.internal.block_size,
      this.config.baseDelta
    );
    const externalBlocks = splitExternal(
      b,
      this.external.block_size,
      this.config.baseDelta
    );

    return await this.backend.insertBlocks({
      tier: "hybrid",
      delta: this.config.baseDelta,
      blocks: [...internalBlocks, ...externalBlocks],
      metadata,
    });
  }
}

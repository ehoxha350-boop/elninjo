// packages/dual-exponent/src/backends/memory.js
export class MemoryBackend {
  constructor() {
    this.blocks = new Map();
    this.references = new Map();
    this._counter = 0;
  }

  async insertBlocks({ tier, delta, blocks, metadata }) {
    const id = ++this._counter;
    const location = `${tier}://${id}`;
    this.blocks.set(location, { tier, delta, blocks, metadata });
    return location;
  }

  async getBlocks(location) {
    return this.blocks.get(location) || null;
  }

  async saveReference(ref) {
    this.references.set(ref.data_id, ref);
  }

  async getReference(dataId) {
    return this.references.get(dataId) || null;
  }

  async listReferences() {
    return [...this.references.values()];
  }
}

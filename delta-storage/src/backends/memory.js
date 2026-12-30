// packages/delta-storage/src/backends/memory.js
export class MemoryBackend {
  constructor() {
    this.internal = [];
    this.external = [];
    this.references = new Map();
  }

  async insertInternal(row) {
    this.internal.push(row);
    return this.internal.length;
  }

  async insertExternal(row) {
    this.external.push(row);
    return this.external.length;
  }

  async saveReference(ref) {
    this.references.set(ref.data_id, ref);
  }

  async getReference(dataId) {
    return this.references.get(dataId) || null;
  }

  async getInternal(id) {
    return this.internal[id - 1] || null;
  }

  async getExternal(id) {
    return this.external[id - 1] || null;
  }
}

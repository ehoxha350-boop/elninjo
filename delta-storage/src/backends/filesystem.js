/**
 * Local filesystem backend — Node only.
 * Import via: import { FilesystemBackend } from "@elninjo/delta-storage/backends/filesystem"
 */
export class FilesystemBackend {
  constructor(rootDir) {
    this.rootDir = rootDir;
    this._fs = null;
    this._path = null;
  }

  async _load() {
    if (!this._fs) {
      this._fs = await import("node:fs/promises");
      this._path = await import("node:path");
    }
  }

  async _ensureDir(p) {
    await this._fs.mkdir(p, { recursive: true });
  }

  async insertInternal(row) {
    await this._load();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const dir = this._path.join(this.rootDir, "internal");
    await this._ensureDir(dir);
    await this._fs.writeFile(
      this._path.join(dir, `${id}.json`),
      JSON.stringify(row)
    );
    return id;
  }

  async insertExternal(row) {
    await this._load();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const dir = this._path.join(this.rootDir, "external");
    await this._ensureDir(dir);
    await this._fs.writeFile(
      this._path.join(dir, `${id}.dat`),
      Buffer.from(row.compressed_data)
    );
    await this._fs.writeFile(
      this._path.join(dir, `${id}.meta.json`),
      JSON.stringify({
        delta_value: row.delta_value,
        original_size: row.original_size,
        compressed_size: row.compressed_size,
        compression_ratio: row.compression_ratio,
      })
    );
    return id;
  }

  async saveReference(ref) {
    await this._load();
    const dir = this._path.join(this.rootDir, "references");
    await this._ensureDir(dir);
    await this._fs.writeFile(
      this._path.join(dir, `${ref.data_id}.json`),
      JSON.stringify(ref)
    );
  }

  async getReference(dataId) {
    await this._load();
    try {
      const p = this._path.join(
        this.rootDir,
        "references",
        `${dataId}.json`
      );
      return JSON.parse(await this._fs.readFile(p, "utf8"));
    } catch {
      return null;
    }
  }

  async getInternal(id) {
    await this._load();
    try {
      const p = this._path.join(this.rootDir, "internal", `${id}.json`);
      return JSON.parse(await this._fs.readFile(p, "utf8"));
    } catch {
      return null;
    }
  }

  async getExternal(id) {
    await this._load();
    try {
      const data = await this._fs.readFile(
        this._path.join(this.rootDir, "external", `${id}.dat`)
      );
      const meta = JSON.parse(
        await this._fs.readFile(
          this._path.join(this.rootDir, "external", `${id}.meta.json`),
          "utf8"
        )
      );
      return { ...meta, compressed_data: new Uint8Array(data) };
    } catch {
      return null;
    }
  }
}

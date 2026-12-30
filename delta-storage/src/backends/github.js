/**
 * Stores media in a GitHub repo via Contents API.
 * Free tier: unlimited public repos, 1GB soft limit.
 * Works in browser, mobile, and Node 18+ (global fetch).
 */
export class GitHubBackend {
  constructor({
    owner,
    repo,
    branch = "main",
    token,
    pathPrefix = "delta-storage/",
    apiBase = "https://api.github.com",
  }) {
    if (!owner || !repo || !token) {
      throw new Error("GitHubBackend requires owner, repo, token");
    }
    Object.assign(this, { owner, repo, branch, token, pathPrefix, apiBase });
  }

  _headers() {
    return {
      Authorization: `Bearer ${this.token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
  }

  async _getFile(path) {
    const url = `${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${path}?ref=${this.branch}`;
    const res = await fetch(url, { headers: this._headers() });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub GET ${res.status}`);
    return res.json();
  }

  async _putFile(path, base64, message) {
    const existing = await this._getFile(path);
    const body = {
      message,
      content: base64,
      branch: this.branch,
      ...(existing ? { sha: existing.sha } : {}),
    };
    const url = `${this.apiBase}/repos/${this.owner}/${this.repo}/contents/${path}`;
    const res = await fetch(url, {
      method: "PUT",
      headers: { ...this._headers(), "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`GitHub PUT ${res.status}`);
    return res.json();
  }

  static bytesToBase64(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }

  static base64ToBytes(b64) {
    const s = atob(b64);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  async insertInternal(row) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const path = `${this.pathPrefix}internal/${id}.json`;
    const b64 = GitHubBackend.bytesToBase64(
      new TextEncoder().encode(JSON.stringify(row))
    );
    await this._putFile(path, b64, `delta-storage: internal ${id}`);
    return id;
  }

  async insertExternal(row) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const dataPath = `${this.pathPrefix}external/${id}.dat`;
    const metaPath = `${this.pathPrefix}external/${id}.meta.json`;

    const dataB64 = GitHubBackend.bytesToBase64(row.compressed_data);
    await this._putFile(dataPath, dataB64, `delta-storage: external ${id} data`);

    const meta = {
      delta_value: row.delta_value,
      file_path: dataPath,
      original_size: row.original_size,
      compressed_size: row.compressed_size,
      compression_ratio: row.compression_ratio,
    };
    const metaB64 = GitHubBackend.bytesToBase64(
      new TextEncoder().encode(JSON.stringify(meta))
    );
    await this._putFile(metaPath, metaB64, `delta-storage: external ${id} meta`);

    return id;
  }

  async saveReference(ref) {
    const path = `${this.pathPrefix}references/${ref.data_id}.json`;
    const b64 = GitHubBackend.bytesToBase64(
      new TextEncoder().encode(JSON.stringify(ref))
    );
    await this._putFile(path, b64, `delta-storage: ref ${ref.data_id}`);
  }

  async getReference(dataId) {
    const path = `${this.pathPrefix}references/${dataId}.json`;
    const file = await this._getFile(path);
    if (!file) return null;
    const bytes = GitHubBackend.base64ToBytes(file.content);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  async getInternal(id) {
    const path = `${this.pathPrefix}internal/${id}.json`;
    const file = await this._getFile(path);
    if (!file) return null;
    const bytes = GitHubBackend.base64ToBytes(file.content);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  async getExternal(id) {
    const dataPath = `${this.pathPrefix}external/${id}.dat`;
    const metaPath = `${this.pathPrefix}external/${id}.meta.json`;
    const dataFile = await this._getFile(dataPath);
    const metaFile = await this._getFile(metaPath);
    if (!dataFile || !metaFile) return null;
    return {
      ...JSON.parse(
        new TextDecoder().decode(GitHubBackend.base64ToBytes(metaFile.content))
      ),
      compressed_data: GitHubBackend.base64ToBytes(dataFile.content),
    };
  }
}

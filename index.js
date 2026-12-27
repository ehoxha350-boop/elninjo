# app.py
import os
import hmac
import hashlib
import requests
from flask import Flask, request, jsonify
from delta_cubed_structure import DeltaCubedStructure

app = Flask(__name__)

GITHUB_TOKEN = os.environ["GITHUB_TOKEN"]        # or app token
WEBHOOK_SECRET = os.environ.get("WEBHOOK_SECRET", "")


def verify_signature(payload: bytes, sig_header: str) -> bool:
    if not WEBHOOK_SECRET:
        return True
    mac = hmac.new(WEBHOOK_SECRET.encode(), payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(f"sha256={mac}", sig_header or "")


@app.post("/webhook")
def webhook():
    payload = request.get_data()
    if not verify_signature(payload, request.headers.get("X-Hub-Signature-256", "")):
        return jsonify({"error": "invalid signature"}), 401

    event = request.headers.get("X-GitHub-Event")
    data = request.get_json()

    if event == "push":
        repo = data["repository"]["full_name"]
        branch = data["ref"].split("/")[-1]
        # Example: create a delta file from commit SHA
        sha = data.get("after", "")[:7]
        content = f"Commit {data.get('after')} on {branch}\n".encode()

        # Write file locally then upload via GitHub API
        fname = f"delta_{sha}.delta3"
        DeltaCubedStructure.create_cubic_file(fname, 2, content)

        # Upload to repo (contents API)
        upload_to_github(repo, branch, f"deltas/{fname}", fname)

    return jsonify({"status": "ok"})


def upload_to_github(repo: str, branch: str, path: str, local_file: str):
    import base64
    with open(local_file, "rb") as f:
        encoded = base64.b64encode(f.read()).decode()

    url = f"https://api.github.com/repos/{repo}/contents/{path}"
    headers = {
        "Authorization": f"Bearer {GITHUB_TOKEN}",
        "Accept": "application/vnd.github+json",
    }
    body = {
        "message": f"Add {path}",
        "content": encoded,
        "branch": branch,
    }
    r = requests.put(url, json=body, headers=headers)
    r.raise_for_status()
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      return new Response(
        JSON.stringify({
          name: "elninjo",
          status: "running",
          message: "Hello from your Cloudflare Worker!",
          timestamp: new Date().toISOString(),
        }),
        {
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    if (url.pathname === "/health") {
      return new Response("OK", { status: 200 });
    }

    return new Response("Not Found", { status: 404 });
  }

if __name__ == "__main__":
    app.run(port=3000)
      

import test from "node:test";
import assert from "node:assert/strict";

import worker from "../src/index.js";

test("root route returns worker status", async () => {
  const response = await worker.fetch(new Request("https://example.com/"));
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.name, "elninjo");
  assert.equal(body.status, "running");
  assert.equal(body.message, "Hello from your Cloudflare Worker!");
  assert.equal(typeof body.timestamp, "string");
  assert.equal(response.headers.get("content-type"), "application/json");
});

test("health route returns OK", async () => {
  const response = await worker.fetch(new Request("https://example.com/health"));

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "OK");
});

test("unknown route returns 404", async () => {
  const response = await worker.fetch(new Request("https://example.com/missing"));

  assert.equal(response.status, 404);
  assert.equal(await response.text(), "Not Found");
});

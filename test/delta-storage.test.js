import test from "node:test";
import assert from "node:assert/strict";

import {
  DeltaScaledStorageSystem,
  MemoryBackend,
  calculateCapacity,
  determineStorageType,
  STORAGE_TYPE,
  DEFAULT_CONFIG,
} from "../delta-storage/src/index.js";

test("calculates delta capacity", () => {
  const result = calculateCapacity(8);
  assert.equal(result.delta, 8);
  assert.equal(result.capacity_kb, 2048 * (1.7 / 512));
});

test("routes small and large data deterministically", () => {
  assert.equal(
    determineStorageType(50, {}, DEFAULT_CONFIG),
    STORAGE_TYPE.INTERNAL
  );
  assert.equal(
    determineStorageType(2048, {}, DEFAULT_CONFIG),
    STORAGE_TYPE.EXTERNAL
  );
});

test("stores and retrieves internal data", async () => {
  const backend = new MemoryBackend();
  const system = new DeltaScaledStorageSystem({ backend });
  const reference = await system.storeData("hello delta storage", {
    data_type: "temp",
  });

  assert.equal(reference.storage_type, STORAGE_TYPE.INTERNAL);
  const data = await system.retrieveData(reference.data_id);
  assert.equal(new TextDecoder().decode(data), "hello delta storage");
});

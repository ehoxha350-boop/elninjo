import { BASE_KB, POWER_FACTOR } from "./constants.js";

export function calculateCapacity(delta) {
  if (!Number.isFinite(delta) || delta <= 0) {
    throw new RangeError("delta must be a positive finite number");
  }

  const capacityKB = POWER_FACTOR * (BASE_KB / Math.pow(delta, 3));
  return {
    delta,
    capacity_kb: capacityKB,
    capacity_mb: capacityKB / 1024,
    intensity_factor: Math.pow(delta, 3),
    formula: `2048 × (1.7 / ${delta}³) = ${Math.round(capacityKB * 100) / 100} KB`,
  };
}

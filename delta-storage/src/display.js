// packages/dual-delta/src/display.js
/**
 * Formatting helpers shared between web and mobile.
 * Returns plain objects so each renderer can decide how to draw them.
 */

export function formatStructureSummary(structure) {
  return {
    title: structure.type === "internal" ? "Internal" : "External",
    subtitle: `∆ = ${structure.delta}`,
    lines: [
      { label: "Capacity", value: `${structure.capacity_kb.toFixed(2)} KB` },
      { label: "Block size", value: `${structure.block_size_bytes} B` },
      { label: "Max blocks", value: structure.max_blocks.toLocaleString() },
      { label: "Access", value: structure.access_pattern },
      { label: "Compression", value: structure.compression },
      { label: "Encryption", value: structure.encryption },
      { label: "Replication", value: `${structure.replication_factor}×` },
      { label: "Intensity", value: `${structure.intensity_rounds} rounds` },
    ],
  };
}

export function formatReference(reference) {
  return {
    title: reference.data_id,
    subtitle: `${reference.priority} · ∆${reference.delta_applied}`,
    lines: [
      { label: "Size", value: `${reference.size_kb.toFixed(2)} KB` },
      { label: "Blocks", value: String(reference.block_count) },
      { label: "Stored", value: `${reference.total_stored_bytes} B` },
      { label: "Location", value: reference.location },
      { label: "Checksum", value: reference.checksum },
    ],
  };
}

export function formatBlock(block) {
  return {
    index: block.index,
    size: block.size,
    delta: block.delta_applied,
    hash: block.hash,
    ratio:
      block.original_size > 0
        ? (block.size / block.original_size).toFixed(2)
        : "—",
  };
}

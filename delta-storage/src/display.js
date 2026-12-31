// packages/dual-exponent/src/display.js
/**
 * Shared formatters — plain objects consumed by both web and mobile renderers.
 */

export function formatInternal(component) {
  return {
    title: "Internal",
    accent: "#34D399",
    subtitle: `∆^${component.exponent} · ${component.growth_rate}`,
    lines: [
      { label: "Capacity", value: `${component.capacity_kb.toFixed(2)} KB` },
      { label: "Block size", value: `${component.block_size.toLocaleString()} B` },
      { label: "Access", value: component.access_pattern },
      { label: "Compression", value: component.compression },
      { label: "Encryption", value: component.encryption },
      { label: "Replication", value: component.replication },
      { label: "Complexity", value: component.complexity_score.toFixed(2) },
    ],
  };
}

export function formatExternal(component) {
  return {
    title: "External",
    accent: "#F59E0B",
    subtitle: `∆^${component.exponent.toFixed(3)} · ${component.growth_rate}`,
    lines: [
      { label: "Capacity", value: `${component.capacity_kb.toFixed(2)} KB` },
      { label: "Block size", value: `${component.block_size.toLocaleString()} B` },
      { label: "Access", value: component.access_pattern },
      { label: "Compression", value: component.compression },
      { label: "Encryption", value: component.encryption },
      { label: "Replication", value: component.replication },
      { label: "Stability", value: component.stability_score.toFixed(2) },
    ],
  };
}

export function formatBridge(bridge) {
  return {
    title: "Bridge Layer",
    accent: "#22D3EE",
    subtitle: bridge.function,
    lines: [
      { label: "Net exponent", value: bridge.net_exponent.toFixed(3) },
      { label: "Transfer rate", value: `${bridge.transfer_rate.toFixed(2)}×` },
      { label: "Buffer size", value: `${bridge.buffer_size.toLocaleString()} B` },
      { label: "Sync policy", value: bridge.sync_policy },
      { label: "Compression", value: bridge.compression_bridge },
      { label: "Encryption", value: bridge.encryption_bridge },
    ],
  };
}

export function formatAnalysis(analysis) {
  return {
    placement: analysis.placement,
    lines: [
      { label: "Internal score", value: analysis.internal_score.toFixed(2) },
      { label: "External score", value: analysis.external_score.toFixed(2) },
      { label: "Size", value: `${analysis.size_kb.toFixed(2)} KB` },
      { label: "Entropy", value: `${analysis.entropy.toFixed(2)} bits/B` },
      { label: "Compressibility", value: `${(analysis.compressibility * 100).toFixed(0)}%` },
    ],
  };
}

export function formatReference(ref) {
  return {
    title: ref.data_id,
    accent: "#F8FAFC",
    subtitle: `∆=${ref.delta_applied} · ${ref.analysis.placement}`,
    lines: [
      { label: "Total size", value: `${ref.total_size.toLocaleString()} B` },
      { label: "Internal ∆", value: `^${ref.internal_component}` },
      { label: "External ∆", value: `^${ref.external_component.toFixed(3)}` },
      { label: "Net ∆", value: `^${ref.net_exponent.toFixed(3)}` },
      { label: "Location", value: ref.location },
    ],
  };
}// packages/dual-delta/src/display.js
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

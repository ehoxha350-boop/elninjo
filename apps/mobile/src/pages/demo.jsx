import React, { useMemo, useState } from "react";
import {
  DualExponentStructure,
  formatInternal,
  formatExternal,
  formatBridge,
  formatAnalysis,
  formatReference,
} from "@yourorg/dual-exponent";
import { ComponentCard } from "../components/ComponentCard";
import { BridgeCard } from "../components/BridgeCard";
import { PlacementBar } from "../components/PlacementBar";

export default function Demo() {
  const [system] = useState(() => new DualExponentStructure({ baseDelta: 4 }));
  const [text, setText] = useState("Paste text or upload a file — see where it lands.");
  const [metadata, setMetadata] = useState({
    access_frequency: "medium",
    retention: "medium",
    access_pattern: "sequential",
    volatility: "medium",
  });
  const [ref, setRef] = useState(null);

  const internal = useMemo(() => formatInternal(system.internal), [system]);
  const external = useMemo(() => formatExternal(system.external), [system]);
  const bridge = useMemo(() => formatBridge(system.bridge), [system]);

  const onStore = async () => {
    const r = await system.storeData(text, metadata);
    setRef(r);
  };

  return (
    <div className="page">
      <h1>Dual Exponent Structure</h1>
      <p className="lead">
        Internal grows ∆³, external grows ∆^(1/3). The bridge ratchets ∆^(8/3).
      </p>

      <div className="grid-3">
        <ComponentCard component={internal} />
        <BridgeCard bridge={bridge} />
        <ComponentCard component={external} />
      </div>

      <textarea value={text} onChange={(e) => setText(e.target.value)} />

      <div className="meta-row">
        {["access_frequency", "retention", "access_pattern", "volatility"].map((k) => (
          <label key={k}>
            {k}
            <select
              value={metadata[k]}
              onChange={(e) =>
                setMetadata({ ...metadata, [k]: e.target.value })
              }
            >
              {k === "access_pattern" ? (
                <>
                  <option>sequential</option>
                  <option>random</option>
                </>
              ) : (
                <>
                  <option>high</option>
                  <option>medium</option>
                  <option>low</option>
                </>
              )}
            </select>
          </label>
        ))}
      </div>

      <button onClick={onStore}>Store Data</button>

      {ref && (
        <>
          <PlacementBar analysis={ref.analysis} />
          <pre>{JSON.stringify(formatReference(ref), null, 2)}</pre>
        </>
      )}
    </div>
  );
}

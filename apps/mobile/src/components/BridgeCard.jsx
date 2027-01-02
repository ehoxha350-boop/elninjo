import React from "react";

export function BridgeCard({ bridge }) {
  return (
    <div className="component-card bridge">
      <h3 style={{ color: bridge.accent }}>⇄ {bridge.title}</h3>
      <p className="subtitle">{bridge.subtitle}</p>
      <dl className="kv">
        {bridge.lines.map((l) => (
          <React.Fragment key={l.label}>
            <dt>{l.label}</dt>
            <dd>{l.value}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  );
}

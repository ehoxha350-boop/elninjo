import React from "react";

export function ComponentCard({ component }) {
  return (
    <div className="component-card">
      <h3 style={{ color: component.accent }}>
        ● {component.title}
      </h3>
      <p className="subtitle">{component.subtitle}</p>
      <dl className="kv">
        {component.lines.map((l) => (
          <React.Fragment key={l.label}>
            <dt>{l.label}</dt>
            <dd>{l.value}</dd>
          </React.Fragment>
        ))}
      </dl>
    </div>
  );
}

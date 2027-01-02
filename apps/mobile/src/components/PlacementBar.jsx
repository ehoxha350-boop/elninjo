import React from "react";

export function PlacementBar({ analysis }) {
  const total = analysis.internal_score + analysis.external_score || 1;
  const internalPct = (analysis.internal_score / total) * 100;
  return (
    <div className="placement-bar">
      <div className="placement-label">
        Placement: <strong>{analysis.placement}</strong>
      </div>
      <div className="bar">
        <div
          className="bar-internal"
          style={{ width: `${internalPct}%` }}
        />
        <div
          className="bar-external"
          style={{ width: `${100 - internalPct}%` }}
        />
      </div>
      <div className="placement-scores">
        <span>internal {analysis.internal_score.toFixed(2)}</span>
        <span>external {analysis.external_score.toFixed(2)}</span>
      </div>
    </div>
  );
}

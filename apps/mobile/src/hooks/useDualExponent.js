import { useCallback, useMemo, useState } from "react";
import {
  DualExponentStructure,
  formatInternal,
  formatExternal,
  formatBridge,
  formatAnalysis,
  formatReference,
} from "@yourorg/dual-exponent";

export function useDualExponent(baseDelta = 4) {
  const [system] = useState(() => new DualExponentStructure({ baseDelta }));
  const [busy, setBusy] = useState(false);
  const [lastRef, setLastRef] = useState(null);

  const internal = useMemo(() => formatInternal(system.internal), [system]);
  const external = useMemo(() => formatExternal(system.external), [system]);
  const bridge = useMemo(() => formatBridge(system.bridge), [system]);

  const store = useCallback(
    async (data, metadata = {}) => {
      setBusy(true);
      try {
        const ref = await system.storeData(data, metadata);
        setLastRef(ref);
        return ref;
      } finally {
        setBusy(false);
      }
    },
    [system]
  );

  return {
    system,
    internal,
    external,
    bridge,
    store,
    busy,
    lastRef,
    analysisDisplay: lastRef ? formatAnalysis(lastRef.analysis) : null,
    referenceDisplay: lastRef ? formatReference(lastRef) : null,
  };
}

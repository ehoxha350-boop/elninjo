 // apps/mobile/src/hooks/useStorage.js
import { useCallback, useState } from "react";
import { DeltaScaledStorageSystem, MemoryBackend } from "@yourorg/delta-storage";

export function useStorage(backend) {
  const [system] = useState(
    () => new DeltaScaledStorageSystem({ backend: backend || new MemoryBackend() })
  );
  const [busy, setBusy] = useState(false);
  const [lastRef, setLastRef] = useState(null);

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

  const get = useCallback((id) => system.retrieveData(id), [system]);
  const capacity = useCallback((delta) => system.calculateCapacity(delta), [system]);

  return { store, get, capacity, busy, lastRef, system };
}

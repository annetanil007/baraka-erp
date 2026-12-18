import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";

export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(initialValue);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const stored = window.localStorage.getItem(key);
        if (stored !== null) {
          try {
            setValue(JSON.parse(stored) as T);
          } catch {
            // Remove corrupted demo state and recover with the supplied sample data.
            window.localStorage.removeItem(key);
          }
        }
      } catch {
        // Browser storage can be unavailable in private or restricted contexts.
      } finally {
        setHydrated(true);
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [key]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Keep the current session usable if storage is full or unavailable.
    }
  }, [hydrated, key, value]);

  useEffect(() => {
    const syncFromOtherTab = (event: StorageEvent) => {
      if (event.key !== key && event.key !== null) return;
      if (event.newValue === null) {
        setValue(initialValue);
        return;
      }
      try {
        setValue(JSON.parse(event.newValue) as T);
      } catch {
        // Ignore invalid cross-tab demo state.
      }
    };
    window.addEventListener("storage", syncFromOtherTab);
    return () => window.removeEventListener("storage", syncFromOtherTab);
  }, [initialValue, key]);

  const updateValue = useCallback<Dispatch<SetStateAction<T>>>((nextValue) => {
    setValue(nextValue);
  }, []);

  return [value, updateValue] as const;
}

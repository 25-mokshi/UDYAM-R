import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { EMPTY_STATE, type UdyamState } from "@/lib/models";

const STORAGE_KEY = "udyam-app-state-v1";

const stateSchema = z.object({
  profile: z.object({ name: z.string(), email: z.string().optional(), role: z.enum(["student", "partner", "reviewer", "admin"]), organization: z.string().optional() }).nullable().optional(),
  briefs: z.array(z.any()),
  applications: z.array(z.any()),
  projects: z.array(z.any()),
  opportunities: z.array(z.any()),
  opportunityActivity: z.array(z.any()),
  notifications: z.array(z.any()).optional(),
});

interface StoreContextValue {
  state: UdyamState;
  ready: boolean;
  storageAvailable: boolean;
  update: (recipe: (current: UdyamState) => UdyamState) => void;
  reset: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readSavedState(): UdyamState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed: unknown = JSON.parse(raw);
    const result = stateSchema.safeParse(parsed);
    return result.success ? ({ ...EMPTY_STATE, ...result.data, profile: result.data.profile ?? null, notifications: result.data.notifications ?? [] } as UdyamState) : EMPTY_STATE;
  } catch {
    return EMPTY_STATE;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<UdyamState>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);

  useEffect(() => {
    try {
      setState(readSavedState());
      window.localStorage.setItem(`${STORAGE_KEY}-check`, "ok");
      window.localStorage.removeItem(`${STORAGE_KEY}-check`);
    } catch {
      setStorageAvailable(false);
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, [state, ready]);

  const update = useCallback((recipe: (current: UdyamState) => UdyamState) => {
    setState(current => recipe(current));
  }, []);

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      setState(EMPTY_STATE);
      setStorageAvailable(true);
    } catch {
      setStorageAvailable(false);
    }
  }, []);

  const value = useMemo(() => ({ state, ready, storageAvailable, update, reset }), [state, ready, storageAvailable, update, reset]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useUdyamStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useUdyamStore must be used inside StoreProvider");
  return value;
}

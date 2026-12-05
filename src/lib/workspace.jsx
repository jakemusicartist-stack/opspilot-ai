import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { loadWorkspace, subscribe } from "@/lib/local-store";

const WorkspaceContext = createContext({
  data: null,
  loading: true,
  error: null,
  refresh: async () => {},
});

// Reads the workspace from this browser's storage and re-renders on every change.
export function WorkspaceProvider({ children }) {
  const [state, setState] = useState({ data: null, loading: true, error: null });

  const refresh = useCallback(async () => {
    const data = loadWorkspace();
    setState({ data, loading: false, error: null });
    return data;
  }, []);

  useEffect(() => {
    refresh();
    return subscribe(() => setState({ data: loadWorkspace(), loading: false, error: null }));
  }, [refresh]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  return useContext(WorkspaceContext);
}

// Runs a local operation, then refreshes the workspace so every screen agrees.
export function useAction(op) {
  const { refresh } = useWorkspace();
  const [pending, setPending] = useState(false);

  const run = useCallback(
    async (payload) => {
      setPending(true);
      try {
        const res = await op(payload ?? {});
        await refresh();
        return res;
      } finally {
        setPending(false);
      }
    },
    [op, refresh],
  );

  return { run, pending };
}

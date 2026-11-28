import { createContext, useContext, useMemo, useRef } from "react";
import type { ReactNode } from "react";

type Listener = () => void;

type GroupValue = {
  /** Every badge in the group replays its icon now. */
  replayAll: () => void;
  /** A badge registers its replay; returns the unsubscribe. */
  subscribe: (listener: Listener) => () => void;
};

const GroupContext = createContext<GroupValue | null>(null);

/**
 * Opt-in group hover. Inside a StatusBadgeGroup, entering any badge replays
 * every badge's icon at the same moment, with no stagger. Outside one, each
 * badge replays only itself (the default).
 */
export function StatusBadgeGroup({ children }: { children: ReactNode }) {
  const listeners = useRef(new Set<Listener>());
  const value = useMemo<GroupValue>(
    () => ({
      replayAll: () => listeners.current.forEach((fn) => fn()),
      subscribe: (fn) => {
        listeners.current.add(fn);
        return () => {
          listeners.current.delete(fn);
        };
      },
    }),
    [],
  );
  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
}

export function useStatusBadgeGroup() {
  return useContext(GroupContext);
}

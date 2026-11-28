import { createContext, useContext, useImperativeHandle, useMemo, useRef } from "react";
import type { ReactNode, Ref } from "react";
import type { FlightStatus } from "./config";

/** What a group asks its badges to do. */
export type GroupCommand =
  | { type: "replay-all" } // every badge replays now (hover or script)
  | { type: "play-one"; status: FlightStatus } // one badge plays its hover replay
  | { type: "reset" }; // every badge returns to its drawn rest pose, no motion

type Listener = (command: GroupCommand) => void;

type GroupValue = {
  /** false: badges stay still on mount and wait for the controller. */
  autoplay: boolean;
  /** A badge was entered by the pointer. */
  hover: () => void;
  /** A badge registers for commands; returns the unsubscribe. */
  subscribe: (listener: Listener) => () => void;
};

/** Imperative handle for scripting a group (e.g. a recorded demo). */
export type StatusBadgeGroupController = {
  /** Play one badge's signature now, exactly as a hover replay. */
  playOne: (status: FlightStatus) => void;
  /** Put every badge's icon at its drawn rest pose, with no motion. */
  resetAll: () => void;
  /** Replay every badge's signature at the same moment. */
  playAll: () => void;
  /** Allow or block pointer-triggered group replays. */
  setHoverEnabled: (enabled: boolean) => void;
};

const GroupContext = createContext<GroupValue | null>(null);

/**
 * Opt-in group behaviour. Inside a StatusBadgeGroup, entering any badge
 * replays every badge's icon at the same moment, with no stagger. Outside
 * one, each badge replays only itself (the default).
 *
 * With `autoplay={false}` the badges don't play on load; a `controller` ref
 * drives them instead.
 */
export function StatusBadgeGroup({
  children,
  autoplay = true,
  controller,
}: {
  children: ReactNode;
  autoplay?: boolean;
  controller?: Ref<StatusBadgeGroupController>;
}) {
  const listeners = useRef(new Set<Listener>());
  const hoverEnabled = useRef(true);
  const send = (command: GroupCommand) => listeners.current.forEach((fn) => fn(command));

  useImperativeHandle(
    controller,
    () => ({
      playOne: (status) => send({ type: "play-one", status }),
      playAll: () => send({ type: "replay-all" }),
      resetAll: () => send({ type: "reset" }),
      setHoverEnabled: (enabled) => {
        hoverEnabled.current = enabled;
      },
    }),
    [],
  );

  const value = useMemo<GroupValue>(
    () => ({
      autoplay,
      hover: () => {
        if (hoverEnabled.current) send({ type: "replay-all" });
      },
      subscribe: (fn) => {
        listeners.current.add(fn);
        return () => {
          listeners.current.delete(fn);
        };
      },
    }),
    [autoplay],
  );
  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
}

export function useStatusBadgeGroup() {
  return useContext(GroupContext);
}

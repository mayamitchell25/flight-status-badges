import { useEffect, useState } from "react";
import type { RefObject } from "react";
import type { FlightStatus } from "../components/StatusBadge/config";
import { getStatusConfig } from "../components/StatusBadge/config";
import { PLAY_DURATION } from "../components/StatusBadge/icons";
import type { StatusBadgeGroupController } from "../components/StatusBadge/StatusBadgeGroup";
import { TIME_SCALE } from "../components/StatusBadge/timing";

/**
 * The scripted demo loop for recording (demo page only):
 * 1. empty grid  2. nod in one at a time, each icon firing as its badge lands
 * 4. hold-1 after the last badge's animation  5. replay all at once
 * 6. hold-2 after the longest replay (no hover)  7. nod out one at a time, in reading
 * order  8. hold-3, loop to 2.
 * Timings come from the --demo-* tokens on `root` and the icons' own
 * durations, all scaled by ?slow=1.
 */
export function useDemoSequence({
  order,
  root,
  controller,
  enabled,
}: {
  order: FlightStatus[];
  root: RefObject<HTMLElement | null>;
  controller: RefObject<StatusBadgeGroupController | null>;
  /** false under reduced motion: the grid shows static, with no loop. */
  enabled: boolean;
}) {
  // How many badges (in reading order) are visible, and whether changes
  // should skip the fade (used to empty the grid instantly on a restart).
  const [count, setCount] = useState(enabled ? 0 : order.length);
  // How many badges (in reading order) have started leaving
  const [out, setOut] = useState(0);
  // The grid's badges are promoted to layers for the exit only
  const [promote, setPromote] = useState(false);
  const [instant, setInstant] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [hidden, setHidden] = useState(() => document.visibilityState === "hidden");

  // R restarts the sequence from step 1, for clean takes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "r" && e.key !== "R") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      setRunKey((k) => k + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Pause while the tab is hidden; coming back starts again from step 1.
  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];
    const frames: number[] = [];
    const sleep = (ms: number) =>
      new Promise<void>((resolve) => timers.push(window.setTimeout(resolve, ms)));
    const nextFrame = () =>
      new Promise<void>((resolve) => frames.push(requestAnimationFrame(() => resolve())));
    const token = (name: string) => {
      const raw = root.current ? getComputedStyle(root.current).getPropertyValue(name) : "";
      return (parseFloat(raw) || 0) * TIME_SCALE;
    };
    const icon = (status: FlightStatus) => PLAY_DURATION[getStatusConfig(status).icon];
    const hover = (on: boolean) => controller.current?.setHoverEnabled(on);
    // Resolves once no icon animation is running in the grid
    const iconsAtRest = () => {
      const anims = [...(root.current?.querySelectorAll("[data-slot] svg, [data-slot] svg *") ?? [])]
        .flatMap((el) => el.getAnimations())
        .filter((a) => a.playState === "running");
      return Promise.all(anims.map((a) => a.finished.catch(() => undefined)));
    };

    async function run() {
      await nextFrame();
      if (cancelled) return;

      if (!enabled) {
        // Reduced motion: the whole grid, static. Hover does nothing there.
        setInstant(true);
        setCount(order.length);
        setOut(0);
        return;
      }

      // 1. Start from an empty grid (instantly, so a restart is clean).
      hover(false);
      setInstant(true);
      setCount(0);
      setOut(0);
      setPromote(false);
      // Icons at their drawn rest pose, so each pop-in replay starts visible
      controller.current?.resetAll();
      await nextFrame();
      await nextFrame();
      if (cancelled) return;
      setInstant(false);

      const last = order[order.length - 1];
      // Each pop-in plays the hover replay, so time the hold by its length
      const lastReplay = icon(last).replay * TIME_SCALE;
      // Each icon starts as its badge lands, partway into the nod
      const land = token("--dur-demo-nod-in") * (parseFloat(
        root.current ? getComputedStyle(root.current).getPropertyValue("--demo-nod-land") : "",
      ) || 0.45);
      const longestReplay = Math.max(...order.map((s) => icon(s).replay)) * TIME_SCALE;

      while (!cancelled) {
        // 2-3. Pop in one at a time; each icon fires as its badge appears.
        for (let i = 0; i < order.length; i++) {
          setCount(i + 1);
          const status = order[i];
          timers.push(window.setTimeout(() => controller.current?.playOne(status), land));
          if (i < order.length - 1) await sleep(token("--demo-pop-stagger"));
          if (cancelled) return;
        }

        // 4. Hold after the last badge's own animation finishes.
        await sleep(land + lastReplay);
        if (cancelled) return;
        hover(true);
        await sleep(token("--demo-hold-1"));
        if (cancelled) return;
        hover(false);

        // 5-6. Replay all at once; hold after the longest one finishes.
        // Hover stays off from here to the end of the exit: a replay started
        // in this hold would still be drawing when the badges leave.
        controller.current?.playAll();
        await sleep(longestReplay);
        if (cancelled) return;
        await sleep(token("--demo-hold-2"));
        if (cancelled) return;

        // The icons must sit at their static rest pose before the exit
        await iconsAtRest();
        if (cancelled) return;

        // 7. Promote the badges a frame ahead, so no layer is created on the
        // frame the exit starts; then nod out one at a time in reading order
        setPromote(true);
        await nextFrame();
        await nextFrame();
        if (cancelled) return;
        for (let i = 0; i < order.length; i++) {
          setOut(i + 1);
          if (i < order.length - 1) await sleep(token("--demo-out-stagger"));
          if (cancelled) return;
        }
        // 8. After the last one has gone, hold the empty grid, then loop
        await sleep(token("--dur-demo-nod-out") + token("--demo-hold-3"));
        if (cancelled) return;
        setCount(0);
        setOut(0);
        setPromote(false);
        // Unseen while the grid is empty: every icon back at rest
        controller.current?.resetAll();
      }
    }

    if (!hidden) run();
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
      frames.forEach(cancelAnimationFrame);
    };
  }, [enabled, hidden, runKey, order, root, controller]);

  return { count, out, instant, promote };
}

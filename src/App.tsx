import { useEffect, useRef, useState } from "react";
import type { AnimationEvent, CSSProperties } from "react";
import { StatusBadge } from "./components/StatusBadge/StatusBadge";
import { StatusBadgeGroup } from "./components/StatusBadge/StatusBadgeGroup";
import type { StatusBadgeGroupController } from "./components/StatusBadge/StatusBadgeGroup";
import { TIME_SCALE } from "./components/StatusBadge/timing";
import { useDemoSequence } from "./demo/useDemoSequence";
import { usePixelSnap } from "./demo/usePixelSnap";
import { STATUS_CONFIG } from "./components/StatusBadge/config";
import type { FlightStatus } from "./components/StatusBadge/config";
import styles from "./App.module.css";

// Two rows of three. The scripted sequence runs in reading order.
const ROWS: FlightStatus[][] = [
  ["on-time", "delayed", "canceled"],
  ["boarding", "departed", "arrived"],
];
const ORDER = ROWS.flat();

/**
 * While a badge nods in it is promoted to its own layer; once the nod ends
 * it is marked settled, drops the layer and rests as ordinary paint.
 */
function markNod(e: AnimationEvent<HTMLSpanElement>) {
  if (!e.animationName.includes("badgeNodIn")) return;
  if (e.type === "animationend") e.currentTarget.dataset.settled = "";
  else delete e.currentTarget.dataset.settled;
}

/** A slot is hidden before its entrance, in once it has entered, out once it has left. */
function slotState(index: number, count: number, out: number) {
  if (index < out) return "out";
  return index < count ? "in" : "hidden";
}

function useSystemReducedMotion() {
  const [reduced, setReduced] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export default function App() {
  const [reduced, setReduced] = useState(false);
  const [morphStatus, setMorphStatus] = useState<FlightStatus>("on-time");
  const systemReduced = useSystemReducedMotion();

  // Scripted loop for recording (demo only). R restarts it.
  const page = useRef<HTMLDivElement>(null);
  const controller = useRef<StatusBadgeGroupController>(null);
  const snapGrid = usePixelSnap();
  const { count, out, instant, promote } = useDemoSequence({
    order: ORDER,
    root: page,
    controller,
    enabled: !reduced && !systemReduced,
  });

  return (
    <div
      ref={page}
      className={styles.page}
      data-reduced={reduced ? "true" : undefined}
      style={{ "--time-scale": TIME_SCALE } as CSSProperties}
    >
      {/* Recording surface: the two rows alone, centered in the first screen.
          Hovering any badge replays all six, but only during the holds. */}
      <section className={styles.stage}>
        <StatusBadgeGroup autoplay={false} controller={controller}>
          <div ref={snapGrid} className={styles.grid} data-promote={promote || undefined}>
            {ROWS.map((row, r) => (
              <div key={r} className={styles.row}>
                {row.map((status, c) => (
                  <span
                    key={status}
                    className={styles.slot}
                    data-slot=""
                    data-state={slotState(r * row.length + c, count, out)}
                    data-instant={instant}
                    onAnimationStart={markNod}
                    onAnimationEnd={markNod}
                  >
                    <StatusBadge status={status} />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </StatusBadgeGroup>
      </section>

      {/* Below the crop: morph playground and reduced-motion toggle. */}
      <section className={styles.tools}>
        <div className={styles.playground}>
          <StatusBadge status={morphStatus} />
          <div className={styles.controls} role="group" aria-label="Set status">
            {STATUS_CONFIG.map((c) => (
              <button
                key={c.status}
                type="button"
                className={styles.control}
                aria-pressed={morphStatus === c.status}
                onClick={() => setMorphStatus(c.status)}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={reduced}
            onChange={(e) => setReduced(e.target.checked)}
          />
          Reduced motion
        </label>
      </section>
    </div>
  );
}

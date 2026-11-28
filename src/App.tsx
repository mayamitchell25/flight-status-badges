import { useState } from "react";
import { StatusBadge } from "./components/StatusBadge/StatusBadge";
import { StatusBadgeGroup } from "./components/StatusBadge/StatusBadgeGroup";
import { STATUS_CONFIG } from "./components/StatusBadge/config";
import type { FlightStatus } from "./components/StatusBadge/config";
import styles from "./App.module.css";

// Two rows of three. The load stagger runs in reading order.
const ROWS: FlightStatus[][] = [
  ["on-time", "delayed", "canceled"],
  ["boarding", "departed", "arrived"],
];

export default function App() {
  const [reduced, setReduced] = useState(false);
  const [morphStatus, setMorphStatus] = useState<FlightStatus>("on-time");

  return (
    <div className={styles.page} data-reduced={reduced ? "true" : undefined}>
      {/* Recording surface: the two rows alone, centered in the first screen. */}
      <section className={styles.stage}>
        {/* Group hover: entering any badge replays all six at once. */}
        <StatusBadgeGroup>
          <div className={styles.grid}>
            {ROWS.map((row, r) => (
              <div key={r} className={styles.row}>
                {row.map((status, c) => (
                  <StatusBadge key={status} status={status} staggerIndex={r * row.length + c} />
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

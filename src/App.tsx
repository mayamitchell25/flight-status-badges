import { useState } from "react";
import { StatusBadge } from "./components/StatusBadge/StatusBadge";
import { STATUS_CONFIG } from "./components/StatusBadge/config";
import type { FlightStatus } from "./components/StatusBadge/config";
import styles from "./App.module.css";

export default function App() {
  const [reduced, setReduced] = useState(false);
  const [morphStatus, setMorphStatus] = useState<FlightStatus>("on-time");

  return (
    <div className={styles.page} data-reduced={reduced ? "true" : undefined}>
      {/* Recording surface: the row alone, centered in the first screen. */}
      <section className={styles.stage}>
        <div className={styles.row}>
          {STATUS_CONFIG.map((c, i) => (
            <StatusBadge key={c.status} status={c.status} staggerIndex={i} />
          ))}
        </div>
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

import type { ReactNode } from "react";
import type { IconKey } from "./config";
import styles from "./StatusBadge.module.css";

// All glyphs share one 24px grid, drawn inside a ~16px optical box.
// White 1.75px strokes, round caps and joins, non-scaling-stroke (set in CSS).

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg
      className={styles.glyph}
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function Check() {
  return (
    <Svg>
      <path pathLength={1} d="M7.5 12.5 L10.5 15.5 L16.5 9" />
    </Svg>
  );
}

// One ticket with a semicircle notch on the left short side, a dashed
// perforation, and three barcode bars on the stub (right) side.
const TICKET =
  "M5.5 6.5 H18.5 A2 2 0 0 1 20.5 8.5 V15.5 A2 2 0 0 1 18.5 17.5 H5.5 A2 2 0 0 1 3.5 15.5 V14 A2 2 0 0 0 3.5 10 V8.5 A2 2 0 0 1 5.5 6.5 Z";
const BAR_X = [12, 14.75, 17.75];

export function BoardingPass() {
  return (
    <Svg>
      <path d={TICKET} />
      <path className={styles.perforation} d="M9 8.75 V15.25" />
      {BAR_X.map((x) => (
        <path key={x} pathLength={1} d={`M${x} 9.5 V14.5`} />
      ))}
    </Svg>
  );
}

// Outline clock at 12:22. Hands are drawn pointing at 12 and rotated
// around the center: hour 11deg, minute 132deg.
export function Clock() {
  return (
    <Svg>
      <circle cx="12" cy="12" r="7" />
      <path className={styles.hand} style={{ transform: "rotate(11deg)" }} d="M12 12 V9" />
      <path className={styles.hand} style={{ transform: "rotate(132deg)" }} d="M12 12 V7.5" />
    </Svg>
  );
}

// Side-view outline plane as two open paths that both start at the tail and
// meet at the nose: upper = tail fin + spine, lower = belly + wing.
// Poses are baked into the path data (no CSS rotation).
const PLANE_UP = {
  upper:
    "M6.47 13.75 L4.76 9.91 L6.11 9.31 L9.43 10.59 L15.96 7.68 C17.49 7 18.76 7.26 19.13 8.11",
  lower:
    "M6.47 13.75 Q7.15 15.28 8.69 14.6 L11.76 13.23 L11.7 16.71 L13.42 15.94 L14.64 11.95 L17.32 10.75 C18.86 10.07 19.51 8.95 19.13 8.11",
};
const PLANE_DOWN = {
  upper:
    "M5.72 10.6 L7.43 6.76 L8.77 7.36 L10.05 10.69 L16.57 13.59 C18.11 14.28 18.76 15.4 18.38 16.24",
  lower:
    "M5.72 10.6 Q5.04 12.14 6.57 12.82 L9.64 14.19 L7.02 16.47 L8.75 17.24 L12.52 15.47 L15.21 16.66 C16.74 17.35 18.01 17.08 18.38 16.24",
};

function Plane({ d }: { d: { upper: string; lower: string } }) {
  return (
    <Svg>
      <path pathLength={1} d={d.upper} />
      <path pathLength={1} d={d.lower} />
    </Svg>
  );
}

export const PlaneUp = () => <Plane d={PLANE_UP} />;
export const PlaneDown = () => <Plane d={PLANE_DOWN} />;

export const ICONS: Record<IconKey, () => ReactNode> = {
  check: Check,
  "boarding-pass": BoardingPass,
  clock: Clock,
  "plane-outline-up": PlaneUp,
  "plane-outline-down": PlaneDown,
};

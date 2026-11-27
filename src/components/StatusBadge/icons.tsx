import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { IconKey } from "./config";
import styles from "./StatusBadge.module.css";

// All glyphs share one 24px grid, drawn inside a ~16px optical box.
// White 1.75px strokes, round caps and joins, non-scaling-stroke (set in CSS).

/**
 * One play of an icon's signature.
 * - enter: load or status change (draw in; Delayed loops an hour and back)
 * - replay: hover (check redraws; seat reclines then returns; planes erase, then redraw)
 * - still: no motion, drawn at rest (the outgoing icon during a morph)
 */
export type Play = { n: number; mode: "enter" | "replay" | "still" };

type IconProps = { play: Play };

function Svg({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <svg
      className={styles.glyph}
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      style={style}
    >
      {children}
    </svg>
  );
}

/** Tracks whether the erase/wipe half of a replay has finished for play n. */
function useTwoStep(play: Play) {
  const [firstStepDoneFor, setFirstStepDoneFor] = useState(0);
  const inFirstStep = play.mode === "replay" && firstStepDoneFor !== play.n;
  return { inFirstStep, finishFirstStep: () => setFirstStepDoneFor(play.n) };
}

// On time: the check draws itself.
export function Check({ play }: IconProps) {
  return (
    <Svg>
      <path
        key={play.n}
        className={play.mode === "still" ? undefined : styles.checkDraw}
        pathLength={1}
        d="M7.5 12.5 L10.5 15.5 L16.5 9"
      />
    </Svg>
  );
}

// Boarding: side-view seat in two pieces that overlap at the pivot (9.5, 15),
// where the back meets the cushion:
// - the back + armrest group, which reclines (0deg upright, -12deg reclined)
// - the static base: cushion, post and foot as one continuous path
// Each piece is a single path; collinear runs are retraced so the T-joints
// stay solid with round joins. Load: reclined -> upright. Hover: recline,
// then back to upright.
const SEAT_BASE = "M9.5 15 H16.5 H13 V17.5 H11 H15";
const SEAT_BACK = "M14 11.5 H8.76 L7.75 6.75 L9.5 15";

export function Seat({ play }: IconProps) {
  const { inFirstStep: reclining, finishFirstStep } = useTwoStep(play);
  const cls =
    play.mode === "still" ? undefined : reclining ? styles.seatRecline : styles.seatUpright;

  return (
    <Svg>
      <path d={SEAT_BASE} />
      <g
        key={`${play.n}-${reclining ? "recline" : "upright"}`}
        className={`${styles.seatback} ${cls ?? ""}`}
        onAnimationEnd={reclining ? finishFirstStep : undefined}
      >
        <path d={SEAT_BACK} />
      </g>
    </Svg>
  );
}

// Delayed: outline clock at rest with the hour hand at 12 (0deg) and the
// minute hand at about 4 o'clock (125deg). Each
// play is one loop: minute +360deg and hour +30deg (700ms), hold 120ms, then
// the hour hand returns to rest (320ms). Both hands end exactly at rest.
export function Clock({ play }: IconProps) {
  const animate = play.mode !== "still";

  return (
    <Svg>
      <circle cx="12" cy="12" r="7" />
      <path
        key={`h${play.n}`}
        className={`${styles.hand} ${styles.hour} ${animate ? styles.handLoop : ""}`}
        d="M12 12 V9.5"
      />
      <path
        key={`m${play.n}`}
        className={`${styles.hand} ${styles.minute} ${animate ? styles.handLoop : ""}`}
        d="M12 12 V8.25"
      />
    </Svg>
  );
}

// Departed / Arrived: side-view outline plane as two open paths that both
// start at the tail and meet at a rounded nose: upper = small tail fin +
// spine, lower = belly + one swept wing. The fuselage keeps ~3px of open
// space between its edges, and the fin and wing tip stay ~2px open inside.
// Both poses use the same scale (the nose-up pose spans ~15.5px) and are
// baked into the path data (no CSS rotation).
const PLANE_UP = {
  upper:
    "M7.14 14.17 L4.25 9.08 L7.48 7.78 L10.68 8.99 L15.52 7.03 C17.49 6.23 19.1 6.62 19.61 7.88",
  lower:
    "M7.14 14.17 Q7.75 15.17 9.01 14.66 L11.88 13.5 L11.57 17.38 L14.79 16.08 L15.46 12.06 L17.25 11.33 C19.23 10.54 20.12 9.13 19.61 7.88",
};
const PLANE_DOWN = {
  upper:
    "M5.28 11.49 L6.74 5.82 L9.96 7.12 L11.43 10.22 L16.27 12.17 C18.24 12.97 19.13 14.37 18.62 15.63",
  lower:
    "M5.28 11.49 Q5.03 12.64 6.28 13.14 L9.15 14.3 L6.23 16.88 L9.46 18.18 L12.73 15.75 L14.53 16.47 C16.5 17.27 18.12 16.88 18.62 15.63",
};

function Plane({ d, play }: IconProps & { d: { upper: string; lower: string } }) {
  const { inFirstStep: erasing, finishFirstStep } = useTwoStep(play);
  const cls =
    play.mode === "still"
      ? undefined
      : erasing
        ? styles.planeErase
        : play.mode === "replay"
          ? styles.planeRedraw
          : styles.planeDraw;
  const key = `${play.n}-${erasing ? "erase" : "draw"}`;

  return (
    <Svg>
      <path key={`u${key}`} className={cls} pathLength={1} d={d.upper} />
      <path
        key={`l${key}`}
        className={cls}
        pathLength={1}
        d={d.lower}
        onAnimationEnd={erasing ? finishFirstStep : undefined}
      />
    </Svg>
  );
}

export const PlaneUp = ({ play }: IconProps) => <Plane d={PLANE_UP} play={play} />;
export const PlaneDown = ({ play }: IconProps) => <Plane d={PLANE_DOWN} play={play} />;

export const ICONS: Record<IconKey, (props: IconProps) => ReactNode> = {
  check: Check,
  seat: Seat,
  clock: Clock,
  "plane-outline-up": PlaneUp,
  "plane-outline-down": PlaneDown,
};

/** How long one play runs, in ms, before any load stagger. */
export const PLAY_DURATION: Record<IconKey, { enter: number; replay: number }> = {
  check: { enter: 500, replay: 500 },
  seat: { enter: 240, replay: 400 },
  clock: { enter: 1140, replay: 1140 },
  "plane-outline-up": { enter: 360, replay: 520 },
  "plane-outline-down": { enter: 360, replay: 520 },
};

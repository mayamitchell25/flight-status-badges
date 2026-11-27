import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { IconKey } from "./config";
import styles from "./StatusBadge.module.css";

// All glyphs share one 24px grid, drawn inside a ~16px optical box.
// White 1.75px strokes, round caps and joins, non-scaling-stroke (set in CSS).

/**
 * One play of an icon's signature.
 * - enter: load or status change (draw in; Delayed advances an hour)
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

// Boarding: side-view seat. Cushion, armrest, post and foot stay still; only
// the seatback (with its headrest curl) moves, pivoting at (9.5, 15.5).
// Upright is the drawn pose at 0deg, reclined is -12deg.
// Load: reclined -> upright. Hover: recline, then back to upright.
export function Seat({ play }: IconProps) {
  const { inFirstStep: reclining, finishFirstStep } = useTwoStep(play);
  const cls =
    play.mode === "still" ? undefined : reclining ? styles.seatRecline : styles.seatUpright;

  return (
    <Svg>
      <path d="M9.5 15.5 H16.5 Q17.25 15.5 17 16.25" />
      <path d="M10 12 H14" />
      <path d="M13 15.5 V18" />
      <path d="M11 18 H15" />
      <path
        key={`${play.n}-${reclining ? "recline" : "upright"}`}
        className={`${styles.seatback} ${cls ?? ""}`}
        d="M9.5 15.5 L7.75 8 Q7.5 6.5 9 6.5"
        onAnimationEnd={reclining ? finishFirstStep : undefined}
      />
    </Svg>
  );
}

// Delayed: outline clock resting at 12:22 (hour 11deg, minute 132deg). Each
// play advances one hour: minute +360deg, hour +30deg. Hands stay at the new
// time; the count resets when the icon remounts (status leaves delayed).
const HOUR_REST = 11;
const MINUTE_REST = 132;

export function Clock({ play }: IconProps) {
  const [firstN] = useState(play.n);
  const advances = play.mode === "still" ? 0 : play.n - firstN + 1;
  const hourTo = (HOUR_REST + 30 * advances) % 360;
  const animate = advances > 0;
  const vars = {
    "--hour-from": `${hourTo - 30}deg`,
    "--hour-to": `${hourTo}deg`,
    "--minute-from": `${MINUTE_REST}deg`,
    "--minute-to": `${MINUTE_REST + 360}deg`,
  } as CSSProperties;

  return (
    <Svg style={animate ? vars : undefined}>
      <circle cx="12" cy="12" r="7" />
      <path
        key={`h${play.n}`}
        className={`${styles.hand} ${styles.hour} ${animate ? styles.handAdvance : ""}`}
        d="M12 12 V9.5"
      />
      <path
        key={`m${play.n}`}
        className={`${styles.hand} ${styles.minute} ${animate ? styles.handAdvance : ""}`}
        d="M12 12 V8.25"
      />
    </Svg>
  );
}

// Departed / Arrived: side-view outline plane as two open paths that both
// start at the tail and meet at the nose: upper = tail fin + spine, lower =
// belly + wing. Poses are baked into the path data (no CSS rotation),
// scaled to 90% around (12, 12) to match the check's visual weight.
const PLANE_UP = {
  upper:
    "M7.02 13.57 L5.48 10.12 L6.7 9.58 L9.69 10.73 L15.56 8.11 C16.94 7.5 18.08 7.73 18.42 8.5",
  lower:
    "M7.02 13.57 Q7.63 14.95 9.02 14.34 L11.78 13.11 L11.73 16.24 L13.28 15.55 L14.38 11.96 L16.79 10.88 C18.17 10.26 18.76 9.25 18.42 8.5",
};
const PLANE_DOWN = {
  upper:
    "M6.35 10.74 L7.89 7.28 L9.09 7.82 L10.25 10.82 L16.11 13.43 C17.5 14.05 18.08 15.06 17.74 15.82",
  lower:
    "M6.35 10.74 Q5.74 12.13 7.11 12.74 L9.88 13.97 L7.52 16.02 L9.07 16.72 L12.47 15.12 L14.89 16.19 C16.27 16.82 17.41 16.57 17.74 15.82",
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
  check: { enter: 360, replay: 360 },
  seat: { enter: 240, replay: 400 },
  clock: { enter: 700, replay: 700 },
  "plane-outline-up": { enter: 360, replay: 520 },
  "plane-outline-down": { enter: 360, replay: 520 },
};

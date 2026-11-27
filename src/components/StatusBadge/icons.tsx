import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { IconKey } from "./config";
import styles from "./StatusBadge.module.css";

// All glyphs share one 24px grid, drawn inside a ~16px optical box.
// White 1.75px strokes, round caps and joins, non-scaling-stroke (set in CSS).

/**
 * One play of an icon's signature.
 * - enter: load or status change (draw in; Delayed advances an hour)
 * - replay: hover (check redraws; bars and planes erase, then redraw)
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

// Boarding: one ticket with a semicircle notch on the left short side, a
// dashed perforation, and three barcode bars on the stub (right) side.
// Only the bars animate.
const TICKET =
  "M5.5 6.5 H18.5 A2 2 0 0 1 20.5 8.5 V15.5 A2 2 0 0 1 18.5 17.5 H5.5 A2 2 0 0 1 3.5 15.5 V14 A2 2 0 0 0 3.5 10 V8.5 A2 2 0 0 1 5.5 6.5 Z";
const BAR_X = [12, 14.75, 17.75];

export function BoardingPass({ play }: IconProps) {
  const { inFirstStep: wiping, finishFirstStep } = useTwoStep(play);
  const barClass =
    play.mode === "still" ? undefined : wiping ? styles.barWipe : styles.barDraw;

  return (
    <Svg>
      <path d={TICKET} />
      <path className={styles.perforation} d="M9 8.75 V15.25" />
      {BAR_X.map((x, i) => (
        <path
          key={`${x}-${play.n}-${wiping ? "wipe" : "draw"}`}
          className={barClass}
          style={{ "--i": i } as CSSProperties}
          pathLength={1}
          d={`M${x} 9.5 V14.5`}
          onAnimationEnd={wiping && i === BAR_X.length - 1 ? finishFirstStep : undefined}
        />
      ))}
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
        d="M12 12 V9"
      />
      <path
        key={`m${play.n}`}
        className={`${styles.hand} ${styles.minute} ${animate ? styles.handAdvance : ""}`}
        d="M12 12 V7.5"
      />
    </Svg>
  );
}

// Departed / Arrived: side-view outline plane as two open paths that both
// start at the tail and meet at the nose: upper = tail fin + spine, lower =
// belly + wing. Poses are baked into the path data (no CSS rotation).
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
  "boarding-pass": BoardingPass,
  clock: Clock,
  "plane-outline-up": PlaneUp,
  "plane-outline-down": PlaneDown,
};

/** How long one play runs, in ms, before any load stagger. */
export const PLAY_DURATION: Record<IconKey, { enter: number; replay: number }> = {
  check: { enter: 360, replay: 360 },
  "boarding-pass": { enter: 300, replay: 540 },
  clock: { enter: 700, replay: 700 },
  "plane-outline-up": { enter: 360, replay: 520 },
  "plane-outline-down": { enter: 360, replay: 520 },
};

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

// Delayed: outline clock resting at 12:22 (hour 11deg, minute 132deg). Each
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
// start at the tail and meet at the nose: upper = tail fin + spine, lower =
// belly + wing. Poses are baked into the path data (no CSS rotation),
// scaled to 88% around (12, 12) so the 1.5px lines have room to breathe.
const PLANE_UP = {
  upper:
    "M7.13 13.54 L5.63 10.16 L6.82 9.63 L9.74 10.76 L15.48 8.2 C16.83 7.6 17.95 7.83 18.27 8.58",
  lower:
    "M7.13 13.54 Q7.73 14.89 9.09 14.29 L11.79 13.08 L11.74 16.14 L13.25 15.47 L14.32 11.96 L16.68 10.9 C18.04 10.3 18.61 9.32 18.27 8.58",
};
const PLANE_DOWN = {
  upper:
    "M6.47 10.77 L7.98 7.39 L9.16 7.92 L10.28 10.85 L16.02 13.4 C17.38 14.01 17.95 14.99 17.61 15.73",
  lower:
    "M6.47 10.77 Q5.88 12.12 7.22 12.72 L9.92 13.93 L7.62 15.93 L9.14 16.61 L12.46 15.05 L14.82 16.1 C16.17 16.71 17.29 16.47 17.61 15.73",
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

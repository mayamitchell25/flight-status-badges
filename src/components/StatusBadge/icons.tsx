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

// On time: the check draws itself as two legs sharing the corner (10.5, 15.5):
// the short downstroke, then the long upstroke. On hover both hide at once
// and redraw in the same order.
export function Check({ play }: IconProps) {
  const still = play.mode === "still";
  return (
    <Svg>
      <path
        key={`down-${play.n}`}
        className={still ? undefined : styles.checkDown}
        pathLength={1}
        d="M7.5 12.5 L10.5 15.5"
      />
      <path
        key={`up-${play.n}`}
        className={still ? undefined : styles.checkUp}
        pathLength={1}
        d="M10.5 15.5 L16.5 9"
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
    play.mode === "still"
      ? undefined
      : reclining
        ? styles.seatRecline
        : play.mode === "replay"
          ? styles.seatUprightReplay
          : styles.seatUpright;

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
        d="M12 12 V8.75"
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

function Plane({
  d,
  play,
  offset,
}: IconProps & { d: { upper: string; lower: string }; offset?: string }) {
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

  const paths = (
    <>
      <path
        key={`u${key}`}
        className={cls}
        pathLength={1}
        d={d.upper}
      />
      <path
        key={`l${key}`}
        className={cls}
        pathLength={1}
        d={d.lower}
        onAnimationEnd={erasing ? finishFirstStep : undefined}
      />
    </>
  );

  return <Svg>{offset ? <g transform={offset}>{paths}</g> : paths}</Svg>;
}

export const PlaneUp = ({ play }: IconProps) => <Plane d={PLANE_UP} play={play} />;
// Arrived is nudged for optical centering in its circle.
export const PlaneDown = ({ play }: IconProps) => (
  <Plane d={PLANE_DOWN} play={play} offset="translate(0.4 -0.5)" />
);

// Canceled: an X as two separate strokes. A (top-left to bottom-right)
// draws first, then B (top-right to bottom-left). On hover both hide at once
// and redraw in the same order.
const X_STROKES = ["M8 8 L16 16", "M16 8 L8 16"];

export function XMark({ play }: IconProps) {
  return (
    <Svg>
      {X_STROKES.map((d, i) => (
        <path
          key={`${i}-${play.n}`}
          className={play.mode === "still" ? undefined : styles.xDraw}
          style={{ "--i": i } as CSSProperties}
          pathLength={1}
          d={d}
        />
      ))}
    </Svg>
  );
}

export const ICONS: Record<IconKey, (props: IconProps) => ReactNode> = {
  check: Check,
  seat: Seat,
  clock: Clock,
  "plane-outline-up": PlaneUp,
  "plane-outline-down": PlaneDown,
  x: XMark,
};

/** How long one play runs, in ms, before any load stagger. */
export const PLAY_DURATION: Record<IconKey, { enter: number; replay: number }> = {
  check: { enter: 740, replay: 740 }, // 360 delay + 180 down + 200 up
  seat: { enter: 240, replay: 580 },
  clock: { enter: 1140, replay: 1140 },
  // enter: 80 delay + 520 draw. replay: 420 erase, 120 hold, 520 draw.
  "plane-outline-up": { enter: 600, replay: 1060 },
  "plane-outline-down": { enter: 600, replay: 1060 },
  x: { enter: 440, replay: 440 },
};

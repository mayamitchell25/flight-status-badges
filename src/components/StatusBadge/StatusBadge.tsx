import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AnimationEvent, CSSProperties, TransitionEvent } from "react";
import type { FlightStatus, StatusBadgeProps } from "./config";
import { getStatusConfig } from "./config";
import { ICONS, PLAY_DURATION } from "./icons";
import { useStatusBadgeGroup } from "./StatusBadgeGroup";
import { TIME_SCALE } from "./timing";
import type { Play } from "./icons";
import styles from "./StatusBadge.module.css";
import "./font.css";
import "./tokens.css";

const STATUS_CLASS: Record<FlightStatus, string> = {
  "on-time": styles.onTime,
  boarding: styles.boarding,
  delayed: styles.delayed,
  departed: styles.departed,
  arrived: styles.arrived,
  canceled: styles.canceled,
};

const STAGGER_MS = 80;


function prefersReducedMotion(el: Element | null) {
  if (!el) return false;
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    el.closest('[data-reduced="true"]') !== null
  );
}

export function StatusBadge({
  status,
  staggerIndex = 0,
  className,
  "aria-label": ariaLabel,
}: StatusBadgeProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const group = useStatusBadgeGroup();

  // The status currently shown, and the one fading out during a morph.
  const [shown, setShown] = useState(status);
  const [outgoing, setOutgoing] = useState<FlightStatus | null>(null);
  // Play once on load, unless a group with autoplay off will drive it.
  const [play, setPlay] = useState<Play>(() =>
    group && !group.autoplay ? { n: 0, mode: "still" } : { n: 1, mode: "enter" },
  );
  // The load stagger applies to the first play only.
  const [staggered, setStaggered] = useState(true);
  const stagger = staggered ? staggerIndex * STAGGER_MS : 0;

  // A new status: keep the old one for the crossfade and play the incoming
  // signature once. Derived during render so the new content and the
  // outgoing layer land in the same commit.
  if (status !== shown) {
    setOutgoing(shown);
    setShown(status);
    setPlay((p) => ({ n: p.n + 1, mode: "enter" }));
    setStaggered(false);
  }

  // When the current play finishes; hover is ignored until then so a
  // replay never cuts into a running signature.
  const busyUntil = useRef(0);
  useEffect(() => {
    if (play.mode === "still") {
      busyUntil.current = 0;
      return;
    }
    const icon = getStatusConfig(shown).icon;
    const mode = play.mode === "replay" ? "replay" : "enter";
    busyUntil.current =
      performance.now() + (stagger + PLAY_DURATION[icon][mode]) * TIME_SCALE;
  }, [play, shown, stagger]);

  const replay = () => {
    if (prefersReducedMotion(ref.current)) return;
    if (performance.now() < busyUntil.current) return;
    setStaggered(false);
    setPlay((p) => ({ n: p.n + 1, mode: "replay" }));
  };

  // Group mode (opt-in via StatusBadgeGroup). "replay-all": every badge
  // replays at once; a badge still mid-animation restarts cleanly from its
  // hidden / start pose (an "enter" play with no stagger) instead of being
  // skipped or jumping into an erase. "play-one": this badge replays exactly
  // as on hover. "reset": back to the drawn rest pose with no motion.
  useEffect(() => {
    if (!group) return;
    return group.subscribe((command) => {
      if (prefersReducedMotion(ref.current)) return;
      if (command.type === "play-one" && command.status !== status) return;
      if (command.type === "reset") {
        setStaggered(false);
        setPlay((p) => ({ n: p.n + 1, mode: "still" }));
        return;
      }
      // play-one is always a hover-style replay. Only replay-all falls back
      // to "enter" (a clean restart) for a badge that is mid-animation.
      const busy = performance.now() < busyUntil.current;
      const mode = command.type === "replay-all" && busy ? "enter" : "replay";
      setStaggered(false);
      setPlay((p) => ({ n: p.n + 1, mode }));
    });
  }, [group, status]);

  const onEnter = () => (group ? group.hover() : replay());

  // Width morph. width: auto can't transition, so measure: start from the
  // previous width, find the new natural width, then animate between pixels.
  const lastWidth = useRef(0);
  const prevShown = useRef(shown);
  const frame = useRef(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || prevShown.current === shown) return; // first mount: no morph
    prevShown.current = shown;
    cancelAnimationFrame(frame.current);

    if (prefersReducedMotion(el)) {
      el.style.width = "";
      delete el.dataset.morphing;
      return;
    }

    // Mid-morph, the inline width is live: start from where it is now.
    const from = el.style.width ? el.getBoundingClientRect().width : lastWidth.current;
    el.style.width = "";
    const to = el.getBoundingClientRect().width;
    if (!from || Math.abs(from - to) < 0.5) {
      delete el.dataset.morphing;
      return;
    }

    // Clip the label only while the width moves; at rest the badge has no
    // overflow clipping (a rounded clip on a promoted layer can draw a seam)
    el.dataset.morphing = "";
    el.style.width = `${from}px`;
    void el.offsetWidth; // commit the start width before retargeting
    frame.current = requestAnimationFrame(() => {
      el.style.width = `${to}px`;
    });
  }, [shown]);

  // Keep the resting width current (fonts loading, etc.).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      lastWidth.current = el.getBoundingClientRect().width;
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const onTransitionEnd = (e: TransitionEvent<HTMLSpanElement>) => {
    if (e.target === e.currentTarget && e.propertyName === "width") {
      e.currentTarget.style.width = ""; // hug content again
      delete e.currentTarget.dataset.morphing;
    }
  };

  const onExitEnd = (e: AnimationEvent<HTMLSpanElement>) => {
    if (e.target === e.currentTarget) setOutgoing(null);
  };

  const config = getStatusConfig(shown);
  const Icon = ICONS[config.icon];
  const out = outgoing ? getStatusConfig(outgoing) : null;
  const OutIcon = out ? ICONS[out.icon] : null;
  const enterClass = out ? styles.enter : undefined;

  return (
    <span
      ref={ref}
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      className={[styles.badge, STATUS_CLASS[shown], className].filter(Boolean).join(" ")}
      style={{ "--stagger": `${stagger}ms`, "--time-scale": TIME_SCALE } as CSSProperties}
      onMouseEnter={onEnter}
      onTransitionEnd={onTransitionEnd}
    >
      <span className={styles.iconCircle}>
        {out && OutIcon && (
          <span key={`out-${out.status}`} className={styles.exit}>
            <OutIcon play={{ n: 0, mode: "still" }} />
          </span>
        )}
        <span key={shown} className={enterClass}>
          <Icon play={play} />
        </span>
      </span>
      <span className={styles.label}>
        {out && (
          <span
            key={`out-${out.status}`}
            className={`${styles.exit} ${styles.exitLabel}`}
            aria-hidden="true"
            onAnimationEnd={onExitEnd}
          >
            {out.label}
          </span>
        )}
        <span key={shown} className={enterClass}>
          {config.label}
        </span>
      </span>
    </span>
  );
}

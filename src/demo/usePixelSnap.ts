import { useCallback } from "react";

/**
 * Keeps a centered demo grid on whole device pixels, so each badge's
 * translate lands on a whole pixel at rest and no layer is rasterized at a
 * fractional offset:
 * - every slot is widened to its badge's width rounded up (the badge sits at
 *   the slot's left edge), so rows are whole-pixel widths;
 * - each row is nudged by whatever fraction its centering left over.
 */
export function usePixelSnap() {
  // A callback ref: set up on attach, torn down by the returned cleanup
  return useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const snap = () => {
      const dpr = window.devicePixelRatio || 1;
      el.querySelectorAll<HTMLElement>("[data-slot]").forEach((slot) => {
        slot.style.width = "";
        const badge = slot.firstElementChild as HTMLElement | null;
        if (!badge) return;
        slot.style.width = `${Math.ceil(badge.getBoundingClientRect().width * dpr) / dpr}px`;
      });
      // Each row is centered on its own, so each gets its own nudge
      const rows = [...el.children] as HTMLElement[];
      rows.forEach((row) => {
        row.style.left = "";
        row.style.top = "";
      });
      rows.forEach((row) => {
        const r = row.getBoundingClientRect();
        const fx = (r.left * dpr) % 1;
        const fy = (r.top * dpr) % 1;
        row.style.left = fx ? `${-fx / dpr}px` : "";
        row.style.top = fy ? `${-fy / dpr}px` : "";
      });
    };
    snap();
    const ro = new ResizeObserver(snap);
    ro.observe(document.documentElement);
    document.fonts?.ready.then(snap);
    return () => ro.disconnect();
  }, []);
}

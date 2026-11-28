/** ?slow=1 multiplies every icon (and demo) duration and delay by 4, for tuning. */
export const TIME_SCALE =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("slow") === "1"
    ? 4
    : 1;

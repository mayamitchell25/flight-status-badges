export type FlightStatus =
  | "on-time"
  | "boarding"
  | "delayed"
  | "departed"
  | "arrived";

export type StatusBadgeProps = {
  status: FlightStatus;
  /** 0-based index in a row; used as staggerIndex * 80ms on load. */
  staggerIndex?: number;
  className?: string;
  "aria-label"?: string;
};

export const STATUS_CONFIG = [
  {
    status: "on-time",
    label: "On time",
    colors: { icon: "#169a62", track: "#e7f5ed", text: "#3eab78" },
    icon: "check",
    animation: "check-draw",
  },
  {
    status: "boarding",
    label: "Boarding",
    colors: { icon: "#2c6be8", track: "#e7effc", text: "#5a86dc" },
    icon: "boarding-pass",
    animation: "barcode-scan",
  },
  {
    status: "delayed",
    label: "Delayed",
    colors: { icon: "#d8900f", track: "#f7f0dc", text: "#c08a22" },
    icon: "clock",
    animation: "hour-advance",
  },
  {
    status: "departed",
    label: "Departed",
    colors: { icon: "#3d4ed0", track: "#e8eaf9", text: "#6572c8" },
    icon: "plane-outline-up",
    animation: "tail-to-nose-draw",
  },
  {
    status: "arrived",
    label: "Arrived",
    colors: { icon: "#0e8f82", track: "#e6f3f2", text: "#3aa89c" },
    icon: "plane-outline-down",
    animation: "tail-to-nose-draw",
  },
] as const;

export type StatusConfig = (typeof STATUS_CONFIG)[number];
export type IconKey = StatusConfig["icon"];

export function getStatusConfig(status: FlightStatus): StatusConfig {
  return STATUS_CONFIG.find((c) => c.status === status)!;
}

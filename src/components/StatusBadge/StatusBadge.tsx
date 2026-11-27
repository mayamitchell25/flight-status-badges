import type { FlightStatus, StatusBadgeProps } from "./config";
import { getStatusConfig } from "./config";
import { ICONS } from "./icons";
import styles from "./StatusBadge.module.css";
import "./tokens.css";

const STATUS_CLASS: Record<FlightStatus, string> = {
  "on-time": styles.onTime,
  boarding: styles.boarding,
  delayed: styles.delayed,
  departed: styles.departed,
  arrived: styles.arrived,
};

export function StatusBadge({
  status,
  className,
  "aria-label": ariaLabel,
}: StatusBadgeProps) {
  const config = getStatusConfig(status);
  const Icon = ICONS[config.icon];

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={ariaLabel}
      className={[styles.badge, STATUS_CLASS[status], className].filter(Boolean).join(" ")}
    >
      <span className={styles.iconCircle}>
        <Icon />
      </span>
      <span className={styles.label}>
        <span>{config.label}</span>
      </span>
    </span>
  );
}

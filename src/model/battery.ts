/** What the browser tells about the battery. A computer without one reads as plugged in and full. */
export interface Battery {
  /** Percent, 0 to 100. */
  level: number;
  /** Plugged in, also when full. */
  charging: boolean;
  /** Seconds until full, or until empty; Infinity while the browser can't tell yet, or when it doesn't apply. */
  chargingTime: number;
  dischargingTime: number;
}

/** Percent from which the battery is low, while it isn't plugged in. */
const LOW = 20;

/** Plugged in, low, or neither. */
export type BatteryState = "charging" | "low" | "usual";

export const stateOf = ({ level, charging }: Battery): BatteryState =>
  charging ? "charging" : level <= LOW ? "low" : "usual";

/** "3h 12m" or "52m"; at least a minute. */
export function durationText(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

/** The line under the percent. */
export function batteryText(b: Battery) {
  if (b.charging) {
    if (b.level >= 100) return "Full";
    return Number.isFinite(b.chargingTime) && b.chargingTime > 0
      ? `Full in ${durationText(b.chargingTime)}`
      : "Charging";
  }
  return Number.isFinite(b.dischargingTime) && b.dischargingTime > 0
    ? `${durationText(b.dischargingTime)} left`
    : "On battery";
}

/** How many of `count` parts are lit: none only when empty. */
export const litParts = (level: number, count: number) =>
  level > 0 ? Math.max(1, Math.round((level * count) / 100)) : 0;

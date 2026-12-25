import { useEffect, useState } from "preact/hooks";

import type { Battery } from "@/components/widgets/battery/model";
import { watchBattery } from "@/services/platform";

/** The battery, kept up to date as it charges or is unplugged. null until it is known; "none" where the browser doesn't tell. */
export function useBattery() {
  const [battery, setBattery] = useState<Battery | "none" | null>(null);
  useEffect(() => watchBattery(setBattery), []);
  return battery;
}

import { describe, expect, it } from "vitest";

import type { Battery } from "./battery";
import { batteryText, durationText, litParts, stateOf } from "./battery";

const battery = (b: Partial<Battery>): Battery => ({
  level: 64,
  charging: false,
  chargingTime: Infinity,
  dischargingTime: Infinity,
  ...b,
});

describe("battery", () => {
  it("writes hours and minutes, at least a minute", () => {
    expect(durationText(3 * 3600 + 12 * 60)).toBe("3h 12m");
    expect(durationText(52 * 60 + 10)).toBe("52m");
    expect(durationText(3600)).toBe("1h 0m");
    expect(durationText(5)).toBe("1m");
  });

  it("says how long is left, or only what it is doing when the browser can't tell", () => {
    expect(batteryText(battery({ dischargingTime: 11520 }))).toBe(
      "3h 12m left",
    );
    expect(batteryText(battery({}))).toBe("On battery");
    expect(batteryText(battery({ charging: true, chargingTime: 3120 }))).toBe(
      "Full in 52m",
    );
    expect(batteryText(battery({ charging: true }))).toBe("Charging");
    expect(
      batteryText(battery({ charging: true, level: 100, chargingTime: 0 })),
    ).toBe("Full");
  });

  it("is green while plugged in, also when low, and red from 20% down otherwise", () => {
    expect(stateOf(battery({ charging: true, level: 5 }))).toBe("charging");
    expect(stateOf(battery({ level: 20 }))).toBe("low");
    expect(stateOf(battery({ level: 21 }))).toBe("usual");
  });

  it("lights at least one part until empty", () => {
    expect(litParts(64, 10)).toBe(6);
    expect(litParts(3, 10)).toBe(1);
    expect(litParts(0, 10)).toBe(0);
    expect(litParts(100, 5)).toBe(5);
  });
});

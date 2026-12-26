import { describe, expect, it } from "vitest";

import { DEFAULT_DATA } from "@/model/constants";
import type { City } from "@/model/types";
import { HOUR } from "@/utils/date";
import {
  cityTime,
  dayAround,
  dialsLayout,
  isSameCity,
  isZone,
  mapDots,
  shiftAt,
  shiftText,
  sunHeight,
  zoneOffset,
} from "./model";

const at = Date.parse("2026-12-25T03:20:00Z");
const summer = Date.parse("2026-07-01T03:20:00Z");
const [hanoi, tokyo, london, newYork] = DEFAULT_DATA["world-clock"].cities;
const delhi: City = {
  id: "delhi",
  name: "Delhi",
  zone: "Asia/Kolkata",
  lat: 28.6,
  lon: 77.2,
};

it("tells the same city by its place, not by its name or zone", () => {
  const found = { ...hanoi, name: "Hà Nội", lat: 21.0245, lon: 105.84117 };
  expect(isSameCity(hanoi, found)).toBe(true);
  // Both in Asia/Ho_Chi_Minh.
  const haiphong = { ...hanoi, name: "Haiphong", lat: 20.86, lon: 106.68 };
  expect(isSameCity(hanoi, haiphong)).toBe(false);
});

it("time zones: known ones, and their hours in winter and summer", () => {
  expect(isZone("Asia/Tokyo")).toBe(true);
  expect(isZone("Asia/Nowhere")).toBe(false);
  expect(isZone("")).toBe(false);
  expect(isZone(7)).toBe(false);
  expect(zoneOffset("Europe/London", at)).toBe(0);
  expect(zoneOffset("Europe/London", summer)).toBe(HOUR);
  expect(zoneOffset("America/New_York", at)).toBe(-5 * HOUR);
  expect(zoneOffset("Asia/Kolkata", at)).toBe(5.5 * HOUR);
});

describe("cityTime", () => {
  const here = 7 * HOUR;
  const text = (city: City) => {
    const { time, ahead, weekday, isDay } = cityTime(city, at, here);
    return [time, ahead, weekday, isDay];
  };

  it("the time there, how far ahead it is, and whether it is day", () => {
    expect(text(hanoi)).toEqual(["10:20", "+0h", "", true]);
    expect(text(tokyo)).toEqual(["12:20", "+2h", "", true]);
    expect(text(london)).toEqual(["03:20", "−7h", "", false]);
    expect(text(delhi)).toEqual(["08:50", "−1:30h", "", true]);
  });

  it("names the weekday when it is another day there", () => {
    expect(text(newYork)).toEqual(["22:20", "−12h", "Thu", false]);
  });
});

it("sunHeight: known noons, and the midnight sun", () => {
  // At the equator on an equinox, the sun is overhead at noon.
  expect(sunHeight(Date.parse("2026-03-20T12:07:00Z"), 0, 0)).toBeGreaterThan(
    88,
  );
  // London in winter: 90 - 51.5 - 23.4.
  expect(sunHeight(Date.parse("2026-12-21T12:00:00Z"), 51.5, 0)).toBeCloseTo(
    15.1,
    0,
  );
  expect(sunHeight(Date.parse("2026-06-21T00:00:00Z"), 78, 0)).toBeGreaterThan(
    0,
  );
});

describe("dayAround", () => {
  it("is 24 hours, cut at midnight, without gaps", () => {
    for (const city of [hanoi, tokyo, london, newYork, delhi]) {
      const pieces = dayAround(city, at);
      expect(pieces.reduce((sum, p) => sum + p.length, 0)).toBe(24 * HOUR);
      const midnight = at - 12 * HOUR + pieces[0].length;
      expect((midnight + zoneOffset(city.zone, at)) % (24 * HOUR)).toBe(0);
      for (const { spans } of pieces) {
        expect(spans[0].from).toBe(0);
        expect(spans.at(-1)?.to).toBe(100);
        spans.slice(1).forEach((s, i) => {
          expect(s.from).toBe(spans[i].to);
          expect(s.light).not.toBe(spans[i].light);
        });
      }
    }
  });

  it("is cut at midnight on the days the clocks change", () => {
    const cut = (now: string) => {
      const at = Date.parse(now);
      return new Date(at - 12 * HOUR + dayAround(newYork, at)[0].length);
    };
    expect(cut("2026-11-01T05:00-05:00")).toEqual(
      new Date("2026-11-01T00:00-04:00"),
    );
    expect(cut("2026-03-08T10:00-04:00")).toEqual(
      new Date("2026-03-08T00:00-05:00"),
    );
  });

  it("is one piece when it is noon there", () => {
    const noon = Date.parse("2026-12-25T12:00:00Z");
    expect(dayAround(london, noon)).toHaveLength(1);
  });
});

it("shiftAt: quarters of an hour, no farther than the band", () => {
  expect([0, 0.25, 0.5, 0.504, 1, 2, -1].map(shiftAt)).toEqual([
    -720, -360, 0, 0, 720, 720, -720,
  ]);
});

it("shiftText", () => {
  expect([0, 360, 75, -15].map(shiftText)).toEqual([
    "Now",
    "In 6h",
    "In 1h 15m",
    "15m ago",
  ]);
});

it("mapDots: every light at once, and room for the cities", () => {
  const count = (paths: string[]) => paths.join("").split("M").length;
  const paths = mapDots([], at);
  expect(paths.every(Boolean)).toBe(true);
  expect(count(mapDots([hanoi], at))).toBeLessThan(count(paths));
});

describe("dialsLayout", () => {
  const layout = (count: number, W: number, H: number) =>
    dialsLayout(count, W, H, 10, 10, 1);

  it("one row on a wide card, two on a narrow one", () => {
    expect(layout(4, 326, 182)).toEqual({ cols: 4, dial: 74, three: true });
    expect(layout(4, 200, 182)).toEqual({ cols: 2, dial: 40, three: false });
  });

  it("always fits, unless the card scrolls", () => {
    for (let count = 1; count <= 12; count++)
      for (let W = 60; W <= 900; W += 70)
        for (let H = 40; H <= 500; H += 46) {
          const { cols, dial, three } = layout(count, W, H);
          const rows = Math.ceil(count / cols);
          expect(cols * dial + (cols - 1) * 10).toBeLessThanOrEqual(W);
          const height = rows * (dial + (three ? 65 : 46)) + (rows - 1) * 10;
          if (dial > 36) expect(height).toBeLessThanOrEqual(H);
        }
  });
});

import type { City } from "@/model/types";
import { clamp, two } from "@/utils";
import { HOUR } from "@/utils/date";
import { LAND } from "./land";

export const MINUTE = 60_000;
const DAY = 24 * HOUR;

/** Whether the browser knows a time zone, e.g. "Asia/Tokyo". */
export function isZone(zone: unknown): zone is string {
  if (typeof zone !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Whether two cities are the same one, whatever they are called: "Hà Nội" is Hanoi. They are about 10 km apart at most, as the default ones are rounded. */
export const isSameCity = (a: Omit<City, "id">, b: Omit<City, "id">) =>
  Math.abs(a.lat - b.lat) < 0.1 && Math.abs(a.lon - b.lon) < 0.1;

/** By zone: making one is slow. */
const formats = new Map<string, Intl.DateTimeFormat>();

/** How far a zone's clocks are ahead of UTC, in ms. */
export function zoneOffset(zone: string, at: number): number {
  let format = formats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      timeZoneName: "longOffset",
    });
    formats.set(zone, format);
  }
  // "GMT+05:30".
  const name = format.format(at);
  const [, sign, h, m] = /GMT([+-])(\d+):(\d+)/.exec(name) ?? [];
  return sign
    ? Number(`${sign}1`) * (Number(h) * HOUR + Number(m) * MINUTE)
    : 0;
}

const RAD = Math.PI / 180;

/** How high the sun is over a place, in degrees: below 0 at night. Right to about a degree. */
export function sunHeight(at: number, lat: number, lon: number): number {
  // Days since noon of January 1, 2000.
  const days = at / DAY - 10957.5;
  const anomaly = (357.529 + 0.98560028 * days) * RAD;
  const path =
    (280.459 +
      0.98564736 * days +
      1.915 * Math.sin(anomaly) +
      0.02 * Math.sin(2 * anomaly)) *
    RAD;
  const tilt = 23.439 * RAD;
  const north = Math.asin(Math.sin(tilt) * Math.sin(path));
  const east = Math.atan2(Math.cos(tilt) * Math.sin(path), Math.cos(path));
  // How far the earth has turned since the sun was over the place.
  const turn = (280.46062 + 360.98564737 * days + lon) * RAD - east;
  return (
    Math.asin(
      Math.sin(lat * RAD) * Math.sin(north) +
        Math.cos(lat * RAD) * Math.cos(north) * Math.cos(turn),
    ) / RAD
  );
}

/** Night, dawn or dusk, low sun, day. */
type Light = 0 | 1 | 2 | 3;

function lightOf(height: number): Light {
  if (height < -6) return 0;
  if (height < 0) return 1;
  return height < 8 ? 2 : 3;
}

export interface CityTime {
  hours: number;
  minutes: number;
  /** "09:05". */
  time: string;
  /** From the clock of this computer: "+2h", "−5:30h". */
  ahead: string;
  /** "Thu", when it is another day there. */
  weekday: string;
  isDay: boolean;
}

/** `here`: how far this computer's clock is ahead of UTC, in ms. */
export function cityTime(city: City, at: number, here: number): CityTime {
  const offset = zoneOffset(city.zone, at);
  const local = new Date(at + offset);
  const [hours, minutes] = [local.getUTCHours(), local.getUTCMinutes()];
  const apart = Math.abs(offset - here) / MINUTE;
  const rest = apart % 60;
  const sign = offset < here ? "−" : "+";
  const sameDay =
    Math.floor((at + offset) / DAY) === Math.floor((at + here) / DAY);
  return {
    hours,
    minutes,
    time: `${two(hours)}:${two(minutes)}`,
    ahead: `${sign}${Math.floor(apart / 60)}${rest ? `:${two(rest)}` : ""}h`,
    weekday: sameDay
      ? ""
      : local.toLocaleDateString("en-US", {
          weekday: "short",
          timeZone: "UTC",
        }),
    isDay: sunHeight(at, city.lat, city.lon) > 0,
  };
}

/** Part of a day with the same light. from, to: % of the piece it is in. */
interface LightSpan {
  light: Light;
  from: number;
  to: number;
}
/** What a city's band shows of one date. */
export interface DayPiece {
  /** In ms. */
  length: number;
  spans: LightSpan[];
}

const STEP = 5 * MINUTE;

/** The light in a city from 12 hours before `now` to 12 hours after, cut at midnight there. */
export function dayAround(city: City, now: number): DayPiece[] {
  const [start, end] = [now - DAY / 2, now + DAY / 2];
  const offset = zoneOffset(city.zone, now);
  const near = Math.ceil((start + offset) / DAY) * DAY - offset;
  // The clocks may change between then and now.
  const midnight = clamp(
    near + offset - zoneOffset(city.zone, near),
    start,
    end,
  );
  return [
    [start, midnight],
    [midnight, end],
  ]
    .filter(([from, to]) => to > from)
    .map(([from, to]) => {
      const length = to - from;
      const spans: LightSpan[] = [];
      for (let at = from; at < to; at += STEP) {
        const light = lightOf(sunHeight(at, city.lat, city.lon));
        const last = spans.at(-1);
        const until = (Math.min(at + STEP, to) - from) / length;
        if (last?.light === light) last.to = until * 100;
        else spans.push({ light, from: last?.to ?? 0, to: until * 100 });
      }
      return { length, spans };
    });
}

/** Farthest from now that the bands show, in minutes. */
export const MAX_SHIFT = 12 * 60;
/** Minutes from now for a point of the bands, from 0 at their start to 1, by quarters of an hour. */
export const shiftAt = (part: number) =>
  clamp(Math.round((part - 0.5) * 96) * 15, -MAX_SHIFT, MAX_SHIFT);

/** "Now", "In 6h", "1h 15m ago". */
export function shiftText(minutes: number): string {
  if (!minutes) return "Now";
  const [h, m] = [Math.floor(Math.abs(minutes) / 60), Math.abs(minutes) % 60];
  const length = [h && `${h}h`, m && `${m}m`].filter(Boolean).join(" ");
  return minutes > 0 ? `In ${length}` : `${length} ago`;
}

/** Size of the map, in cells of 4 degrees. */
export const MAP = { w: 90, h: LAND.length };
/** Place on the map. */
export const onMap = ({ lat, lon }: Pick<City, "lat" | "lon">) => ({
  x: (lon + 180) / 4,
  y: (76 - lat) / 4,
});

/** The land as a path of dots for each light, without those a city's own dot would touch. */
export function mapDots(cities: City[], at: number): string[] {
  const paths = ["", "", "", ""];
  const taken = cities.map(onMap);
  LAND.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      const [x, y] = [c + 0.5, r + 0.5];
      if (row[c] !== "#") continue;
      if (taken.some((t) => Math.hypot(t.x - x, t.y - y) < 2.1)) continue;
      const light = lightOf(sunHeight(at, 76 - 4 * y, 4 * x - 180));
      paths[light] += `M${x} ${y}h0`;
    }
  });
  return paths;
}

/** Room for the texts under a dial, px: its name and time, and how far ahead it is. */
const TWO_LINES = 46;
const THREE_LINES = 65;
/** Dials smaller than this leave out the third line. */
const MIN_THREE = 56;
const MIN_DIAL = 36;
const MAX_DIAL = 100;
/** Narrowest column, px: most names fit. */
const MIN_COLUMN = 70;

interface DialsLayout {
  cols: number;
  /** Side of a dial, px. */
  dial: number;
  /** Whether the line with how far ahead a city is shows. */
  three: boolean;
}

/** The columns that make the dials largest. `scale`: of the card's text. When they don't fit at their smallest, the card scrolls. */
export function dialsLayout(
  count: number,
  W: number,
  H: number,
  gapX: number,
  gapY: number,
  scale: number,
): DialsLayout {
  const best = (lines: number) => {
    let found = { cols: 1, dial: 0 };
    for (let cols = 1; cols <= count; cols++) {
      const w = (W - (cols - 1) * gapX) / cols;
      if (cols > 1 && w < MIN_COLUMN * scale) break;
      const rows = Math.ceil(count / cols);
      const h = (H - (rows - 1) * gapY) / rows - lines * scale;
      const dial = Math.floor(Math.min(w, h, MAX_DIAL * scale));
      if (dial > found.dial) found = { cols, dial };
    }
    return found;
  };
  const three = best(THREE_LINES);
  if (three.dial >= MIN_THREE * scale) return { ...three, three: true };
  const two = best(TWO_LINES);
  const least = MIN_DIAL * scale;
  if (two.dial >= least) return { ...two, three: false };
  const cols = Math.floor((W + gapX) / (MIN_COLUMN * scale + gapX));
  return {
    cols: clamp(cols, 1, Math.max(1, count)),
    dial: Math.floor(Math.min(least, W)),
    three: false,
  };
}

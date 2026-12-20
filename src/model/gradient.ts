import type { Stop } from "./types";

export const sortStops = (stops: Stop[]) =>
  stops.toSorted((a, b) => a.at - b.at);

/** Stops for a gradient that goes around and meets itself: squeezed to leave room at the end for going back to the first color. */
export function loopStops(stops: Stop[]): Stop[] {
  const sorted = sortStops(stops);
  const k = (stops.length - 1) / stops.length;
  return [
    ...sorted.map((s) => ({ ...s, at: s.at * k })),
    { ...sorted[0], at: 100 },
  ];
}

/** Adds a stop in the middle of the widest gap, with the color already shown there, so the gradient looks the same. */
export function addStop(stops: Stop[]): Stop[] {
  const sorted = sortStops(stops);
  const gaps = sorted.slice(1).map((s, i) => s.at - sorted[i].at);
  const i = gaps.indexOf(Math.max(...gaps));
  const [a, b] = [sorted[i], sorted[i + 1]];
  // Like CSS, a more transparent stop contributes less to the color.
  const total = a.opacity + b.opacity;
  const share = total ? b.opacity / total : 0.5;
  const channel = (from: number) => {
    const [p, q] = [a, b].map((s) =>
      parseInt(s.color.slice(from, from + 2), 16),
    );
    return Math.round(p + (q - p) * share)
      .toString(16)
      .padStart(2, "0");
  };
  return [
    ...stops,
    {
      color: `#${channel(1)}${channel(3)}${channel(5)}`,
      opacity: total / 2,
      at: (a.at + b.at) / 2,
    },
  ];
}

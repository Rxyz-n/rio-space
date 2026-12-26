/** Colors are saved as "#rrggbb", or "#rrggbbaa" when see-through. Hex, RGB, HSL and HSB only show them in the picker. */

import { clamp } from "@/utils";

type Three = [number, number, number];

/** Accepts "#rgb", "#rrggbb" and "#rrggbbaa", also without "#"; returns "RRGGBB" or "RRGGBBAA". */
export function readHex(text: string): string | null {
  const hex = text.trim().replace(/^#/, "").toUpperCase();
  if (/^[\dA-F]{6}([\dA-F]{2})?$/.test(hex)) return hex;
  return /^[\dA-F]{3}$/.test(hex) ? [...hex].map((c) => c + c).join("") : null;
}

/** "#rrggbb" or "#rrggbbaa" → "#rrggbb" and its opacity, 0–100, unrounded so it goes back to the same two digits. */
export function splitAlpha(c: string) {
  const a = c.length > 7 ? parseInt(c.slice(7, 9), 16) : 255;
  return { hex: c.slice(0, 7), alpha: a / 2.55 };
}

/** "#rrggbb" at `alpha` %: no alpha digits at 100. */
export function joinAlpha(hex: string, alpha: number) {
  const a = Math.round(clamp(alpha, 0, 100) * 2.55);
  return a >= 255 ? hex : hex + a.toString(16).padStart(2, "0");
}

/** A color as typed, at `alpha` % unless it has an opacity of its own. */
export function typedColor(c: string, alpha: number) {
  const own = splitAlpha(c);
  return joinAlpha(own.hex, c.length > 7 ? own.alpha : alpha);
}

/** The color at `percent` % of its own opacity. */
export function withAlpha(c: string, percent: number) {
  const { hex, alpha } = splitAlpha(c);
  return joinAlpha(hex, (alpha * percent) / 100);
}

/** A secondary text color as it shows: "", for Auto, is the text color at 70%. */
export const secondaryOf = (secondary: string, text: string) =>
  secondary || withAlpha(text, 70);

/** For a color whose opacity is saved apart from it, as in fills and shadows: rounded to the whole %. */
export function colorAndOpacity(c: string) {
  const { hex, alpha } = splitAlpha(c);
  return { color: hex, opacity: Math.round(alpha) };
}

export const toRgb = (hex: string): Three =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Three;

/** Whether a color is closer to black, so it is meant for light cards. */
export function isDark(hex: string) {
  const [r, g, b] = toRgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 128;
}

export const fromRgb = (rgb: number[]) =>
  `#${rgb
    .map((n) =>
      Math.round(clamp(n, 0, 255))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/** Hue 0–360; saturation and brightness 0–100. A gray has hue 0. */
function rgbToHsb([r, g, b]: number[]): Three {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B);
  const d = max - Math.min(R, G, B);
  const h =
    d === 0
      ? 0
      : max === R
        ? ((G - B) / d) % 6
        : max === G
          ? (B - R) / d + 2
          : (R - G) / d + 4;
  return [(h * 60 + 360) % 360, max ? (d / max) * 100 : 0, max * 100];
}

function hsbToRgb([h, s, v]: number[]): Three {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (
      (v / 100) * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1))) * 255
    );
  };
  return [f(5), f(3), f(1)];
}

function rgbToHsl(rgb: number[]): Three {
  const [h, s, v] = rgbToHsb(rgb);
  const l = (v / 100) * (1 - s / 200);
  const sl = l === 0 || l === 1 ? 0 : (v / 100 - l) / Math.min(l, 1 - l);
  return [h, sl * 100, l * 100];
}

function hslToRgb([h, s, l]: number[]): Three {
  const L = l / 100;
  const v = L + (s / 100) * Math.min(L, 1 - L);
  return hsbToRgb([h, v ? 200 * (1 - L / v) : 0, v * 100]);
}

/** The ways the picker can write a color besides hex: names and highest value of the three numbers. */
export const FORMATS = {
  rgb: {
    names: ["Red", "Green", "Blue"],
    max: [255, 255, 255],
    from: toRgb,
    to: fromRgb,
  },
  hsl: {
    names: ["Hue", "Saturation", "Lightness"],
    max: [360, 100, 100],
    from: (hex: string) => rgbToHsl(toRgb(hex)),
    to: (n: number[]) => fromRgb(hslToRgb(n)),
  },
  hsb: {
    names: ["Hue", "Saturation", "Brightness"],
    max: [360, 100, 100],
    from: (hex: string) => rgbToHsb(toRgb(hex)),
    to: (n: number[]) => fromRgb(hsbToRgb(n)),
  },
};

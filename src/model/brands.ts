import { svgFileName } from "@/utils";

/** A brand's logo, read from its file. */
export interface Brand {
  /** Name of its file. Saved in cards. */
  id: string;
  name: string;
  color: string;
  /** Color of the drawing and the thin line around a tile of that color: near white, unless the file has another one. */
  ink: string;
  /** Its sites, as "host" or "host/path". */
  sites: string[];
  /** The drawing, 24 × 24. fill: for parts with a color of their own on a tile, "" for the others. */
  paths: { d: string; fill: string }[];
}

/** The logos, as SVG text by path. */
const FILES = import.meta.glob<string>("../assets/brand-marks/*.svg", {
  eager: true,
  query: "?raw",
  import: "default",
});

/** Every logo in assets/brand-marks. */
export const BRANDS: Brand[] = Object.entries(FILES).map(([file, svg]) => {
  const read = (part: RegExp) => svg.match(part)?.[1] ?? "";
  return {
    id: svgFileName(file),
    name: read(/<title>([^<]+)/),
    color: read(/ fill="([^"]+)/),
    ink: read(/ color="([^"]+)/) || "#fbfcfe",
    sites: read(/ data-sites="([^"]+)/).split(" "),
    paths: [...svg.matchAll(/<path(?: fill="([^"]+)")? d="([^"]+)"/g)].map(
      ([, fill = "", d]) => ({ d, fill }),
    ),
  };
});

/** Id → name of every logo, by name. */
export const LOGO_NAMES: Record<string, string> = Object.fromEntries(
  BRANDS.map((b) => [b.id, b.name]).sort(([, a], [, b]) =>
    a.localeCompare(b, "en"),
  ),
);

export const brandById = (id: string) => BRANDS.find((b) => b.id === id);

/** The brand an address from safeUrl belongs to. The longest match wins: "google.com/maps" is Maps, not Google. */
export function brandOf(url: string): Brand | null {
  if (!/^https?:/.test(url)) return null;
  const { hostname, pathname } = new URL(url);
  let best: Brand | null = null;
  let length = 0;
  for (const brand of BRANDS)
    for (const site of brand.sites) {
      const [host, ...path] = site.split("/");
      if (
        site.length > length &&
        // With a dot and a slash around, so that "notgoogle.com" isn't Google.
        `.${hostname}`.endsWith(`.${host}`) &&
        `${pathname}/`.startsWith(["", ...path, ""].join("/"))
      ) {
        best = brand;
        length = site.length;
      }
    }
  return best;
}

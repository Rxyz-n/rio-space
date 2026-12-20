/** The logos, as SVG text by path. */
const FILES = import.meta.glob<string>("../assets/brand-logos/*.svg", {
  eager: true,
  query: "?raw",
  import: "default",
});
/** The logos by the name of their file. */
const LOGOS = Object.fromEntries(
  Object.entries(FILES).map(([path, svg]) => [
    path.split("/").at(-1)!.replace(".svg", ""),
    svg,
  ]),
);

/** Names of the icons a search box can have: the magnifier, and every logo in assets/brand-logos by the title in its file. */
export const SEARCH_ICONS: Record<string, string> = {
  magnifier: "Magnifier",
  ...Object.fromEntries(
    Object.entries(LOGOS).map(([id, svg]) => [
      id,
      svg.match(/<title>([^<]+)/)?.[1] ?? id,
    ]),
  ),
};

/** Address of a logo, for an image. */
export const logoUrl = (icon: string) =>
  `data:image/svg+xml,${encodeURIComponent(LOGOS[icon])}`;

/** Without accents, capitals and spaces: "coccoc" finds "Cốc Cốc". */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\p{M}\s]/gu, "")
    .toLowerCase();

/** The icons whose name has this text in it; all of them for "". */
export const findIcons = (text: string) =>
  Object.keys(SEARCH_ICONS).filter((icon) =>
    plain(SEARCH_ICONS[icon]).includes(plain(text)),
  );

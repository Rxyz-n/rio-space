import type { LinkLook, Size } from "./types";

/** Side of an icon, px. Any smaller, and the card drops the names or scrolls instead. */
const MIN_ICON = 28;
const MAX_ICON = 56;
/** Narrowest room for a name, px. */
const MIN_NAME = 56;

interface Room extends Size {
  /** px, null when automatic. */
  gapX: number | null;
  gapY: number | null;
}

interface SitesLayout {
  cols: number;
  /** Side of an icon, px. */
  icon: number;
  /** Width of a column, px, when the columns don't share the whole card. */
  cell: number;
  gapX: number;
  gapY: number;
  names: boolean;
}

/** Places the icons of a card with several sites, as large as they fit. `name`: height of a name with the room above it, 0 to show none. `scale`: of the card's text. */
export function sitesLayout(
  look: Exclude<LinkLook, "list">,
  count: number,
  { W, H, ...gaps }: Room,
  name: number,
  scale: number,
): SitesLayout {
  const min = MIN_ICON * scale;
  const max = MAX_ICON * scale;
  const place = (cols: number, height: number) => {
    const gapX = gaps.gapX ?? (height ? 8 : 12);
    const gapY = gaps.gapY ?? (height ? 14 : 12);
    const rows = Math.ceil(count / cols);
    const cell = (W - (cols - 1) * gapX) / cols;
    const room = (H - (rows - 1) * gapY) / rows - height;
    const fits = !height || cell >= MIN_NAME * scale;
    // With names, the icons are apart by more than the gap.
    const icon = fits ? Math.min(height ? cell * 0.65 : cell, room, max) : 0;
    const names = height > 0;
    return { cols, icon, cell, room, gapX, gapY, names };
  };
  type Place = ReturnType<typeof place>;
  const done = ({ room: _, ...l }: Place): SitesLayout => {
    const icon = Math.floor(l.icon);
    const cell = l.names ? Math.max(icon / 0.65, MIN_NAME * scale) : icon;
    return { ...l, icon, cell: Math.min(cell, l.cell) };
  };
  /** Larger icons; as large, the one whose icons are farther apart. */
  const better = (a: Place, b: Place) =>
    a.icon - b.icon || Math.min(a.cell, a.room) - Math.min(b.cell, b.room);
  if (look === "dock") {
    const line = place(W >= H ? count : 1, 0);
    if (line.icon >= min) return done(line);
  }
  for (const height of look === "grid" && name ? [name, 0] : [0]) {
    let best = place(1, height);
    for (let cols = 2; cols <= count; cols++) {
      const next = place(cols, height);
      if (better(next, best) > 0) best = next;
    }
    if (best.icon >= min) return done(best);
  }
  // Too many: the card scrolls.
  const icon = Math.max(1, Math.floor(Math.min(min, W, H)));
  const { gapX } = place(1, 0);
  const cols = Math.floor((W + gapX) / (icon + gapX));
  const line = place(Math.max(1, Math.min(count, cols)), 0);
  return done({ ...line, icon, cell: icon });
}

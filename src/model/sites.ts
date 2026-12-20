import type { Size } from "./types";

/** Side of an icon, px. Any smaller, and the card drops the names or scrolls instead. */
const MIN_ICON = 28;
const MAX_ICON = 56;
/** Narrowest room for a name, px. */
const MIN_NAME = 56;
/** Widest an icon is in a column with names, when the gap is automatic. */
const ICON_SHARE = 0.65;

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
  /** Between the columns, px: 0 when it is part of their width. */
  gapX: number;
  gapY: number;
  names: boolean;
}

/** Places the icons of a card with several sites, as large as they fit. `name`: height of a name with the room above it, 0 to show none. `scale`: of the card's text. */
export function sitesLayout(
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
    // A gap that was typed is kept between the icons; the names share it.
    const exact = height > 0 && gaps.gapX !== null && cols > 1;
    const cell = exact ? W / cols : (W - (cols - 1) * gapX) / cols;
    const room = (H - (rows - 1) * gapY) / rows - height;
    const wide = exact ? cell - gapX : height ? cell * ICON_SHARE : cell;
    const icon = Math.min(wide, room, max);
    const fits = exact
      ? icon + gapX >= MIN_NAME * ICON_SHARE * scale
      : !height || cell >= MIN_NAME * scale;
    const names = height > 0;
    return {
      cols,
      icon: fits ? icon : 0,
      cell,
      room,
      gapX,
      gapY,
      names,
      exact,
    };
  };
  type Place = ReturnType<typeof place>;
  const done = ({ room: _, exact, ...l }: Place): SitesLayout => {
    const icon = Math.floor(l.icon);
    if (exact) return { ...l, icon, cell: icon + l.gapX, gapX: 0 };
    const cell = l.names ? Math.max(icon / ICON_SHARE, MIN_NAME * scale) : icon;
    return { ...l, icon, cell: Math.min(cell, l.cell) };
  };
  /** Larger icons; as large, the one whose icons are farther apart. */
  const better = (a: Place, b: Place) =>
    a.icon - b.icon || Math.min(a.cell, a.room) - Math.min(b.cell, b.room);
  for (const height of name ? [name, 0] : [0]) {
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

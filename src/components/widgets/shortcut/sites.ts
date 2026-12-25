import type { Size } from "@/model/types";

/** Side of an icon, px. Any smaller, and the card drops the names or scrolls instead. */
const MIN_ICON = 22;
const MAX_ICON = 56;
/** Narrowest key with a name, px. */
const MIN_NAME = 56;
/** Between the keys while the gap is automatic, px. */
const GAP = 6;
/** Most of a key's width and height that its icon takes. */
const SHARE = 0.72;
/** Above and below the icon and its name together, px. */
const INSET = 4;

interface Room extends Size {
  /** px, null when automatic. */
  gapX: number | null;
  gapY: number | null;
}

interface SitesLayout {
  cols: number;
  /** Side of an icon, px. */
  icon: number;
  /** Least height of a row, px: 0 when the rows share the card's height. */
  row: number;
  gapX: number;
  gapY: number;
  names: boolean;
}

/** Divides a card into a key for each site, with the icons as large as they fit. `name`: height of a name with the room above it, 0 to show none. `scale`: of the card's text. */
export function sitesLayout(
  count: number,
  { W, H, ...gaps }: Room,
  name: number,
  scale: number,
): SitesLayout {
  const gapX = gaps.gapX ?? GAP;
  const gapY = gaps.gapY ?? GAP;
  const min = MIN_ICON * scale;
  for (const height of name ? [name, 0] : [0]) {
    let best = { cols: 1, icon: 0, side: 0 };
    for (let cols = 1; cols <= count; cols++) {
      const rows = Math.ceil(count / cols);
      const w = (W - (cols - 1) * gapX) / cols;
      const h = (H - (rows - 1) * gapY) / rows;
      if (height && w < MIN_NAME * scale) break;
      const room = height ? h - height - 2 * INSET : h * SHARE;
      const icon = Math.min(w * SHARE, room, MAX_ICON * scale);
      const side = Math.min(w, h);
      // As large, the one whose keys are closer to a square.
      if (icon > best.icon || (icon === best.icon && side > best.side))
        best = { cols, icon, side };
    }
    if (best.icon >= min)
      return {
        cols: best.cols,
        icon: Math.floor(best.icon),
        row: 0,
        gapX,
        gapY,
        names: height > 0,
      };
  }
  // Too many: the card scrolls. Rows are never taller than the card, so a low one shows them whole.
  const row = Math.max(2, Math.floor(Math.min(min / SHARE, W, H)));
  const icon = Math.floor(row * SHARE);
  const cols = Math.floor((W + gapX) / (row + gapX));
  return {
    cols: Math.max(1, Math.min(count, cols)),
    icon,
    row,
    gapX,
    gapY,
    names: false,
  };
}

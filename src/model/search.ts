import { SEARCH_ICONS } from "./constants";
import type { SearchIcon } from "./types";

/** Without accents, capitals and spaces: "coccoc" finds "Cốc Cốc". */
const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\p{M}\s]/gu, "")
    .toLowerCase();

/** The icons whose name has this text in it; all of them for "". */
export const findIcons = (text: string) =>
  (Object.keys(SEARCH_ICONS) as SearchIcon[]).filter((icon) =>
    plain(SEARCH_ICONS[icon]).includes(plain(text)),
  );

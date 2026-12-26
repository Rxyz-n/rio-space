import type { Game } from "@/components/widgets/games/model";
import { parseGames } from "@/components/widgets/games/model";
import { HOUR } from "@/utils/date";
import { loadUi, saveUi } from "./platform";

/** How long a list is used before downloading a new one, in ms. */
const FRESH = 6 * HOUR;

/** `at`: when the list was downloaded, in ms. Shared by every card and tab. */
const loadSaved = () =>
  loadUi<{ at: number; games: Game[] }>("games", { at: 0, games: [] });

/** The last list downloaded, maybe an old one. */
export const savedGames = () => loadSaved().games;

/** Downloads the games being given away, unless the saved list is recent. */
export async function loadGames(): Promise<Game[]> {
  const saved = loadSaved();
  if (Date.now() - saved.at < FRESH) return saved.games;
  const response = await fetch(
    "https://www.gamerpower.com/api/giveaways?type=game",
  );
  if (!response.ok) throw new Error(`GamerPower: ${response.status}`);
  const games = parseGames(await response.json());
  saveUi("games", { at: Date.now(), games });
  return games;
}

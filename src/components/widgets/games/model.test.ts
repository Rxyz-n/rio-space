import { describe, expect, it } from "vitest";

import type { Game } from "./model";
import { leftText, offers, parseGames, splitTitle } from "./model";

const raw = {
  id: 3895,
  title: "PlateUp! (Epic Games) Giveaway",
  worth: "$19.99",
  image: "https://www.gamerpower.com/offers/1b/6b255922cf6b2.jpg",
  open_giveaway_url:
    "https://www.gamerpower.com/open/plateup-epic-games-giveaway",
  end_date: "2026-12-19 23:59:00",
};
const plateUp: Game = {
  id: 3895,
  title: "PlateUp!",
  shop: "Epic Games",
  worth: "$19.99",
  image: raw.image,
  url: raw.open_giveaway_url,
  end: "2026-12-19",
};

it("splits the shop from the title", () => {
  const titles: [string, string, string][] = [
    ["PlateUp! (Epic Games) Giveaway", "PlateUp!", "Epic Games"],
    ["Breathedge (Steam) Key Giveaway", "Breathedge", "Steam"],
    ["Prey (2017) (GOG) Giveaway", "Prey (2017)", "GOG"],
    ["Circle Empires Steam Key Giveaway", "Circle Empires Steam", ""],
    ["Prey (2017)", "Prey (2017)", ""],
  ];
  for (const [text, title, shop] of titles)
    expect(splitTitle(text)).toEqual([title, shop]);
});

describe("parseGames", () => {
  it("reads a game", () => {
    expect(parseGames([raw])).toEqual([plateUp]);
  });

  it("skips games without an end date, or with broken data", () => {
    const broken = [
      { ...raw, end_date: "N/A" },
      { ...raw, end_date: "2026-02-30 23:59:00" },
      { ...raw, id: "1" },
      { ...raw, title: null },
      { ...raw, title: " Giveaway" },
      { ...raw, open_giveaway_url: "javascript:alert(1)" },
      null,
    ];
    expect(parseGames(broken)).toEqual([]);
    // What GamerPower answers when there are no games.
    expect(parseGames({ status: 0 })).toEqual([]);
  });

  it("keeps a game without a price or a picture", () => {
    const [game] = parseGames([{ ...raw, worth: "N/A", image: "data:x" }]);
    expect(game).toEqual({ ...plateUp, worth: "", image: "" });
  });
});

it("puts the games ending soonest first, until the end of their last day", () => {
  const ends = ["2026-12-25", "2026-12-18", "2026-12-19", "2026-12-20"];
  const games = ends.map((end) => ({ ...plateUp, end }));
  expect(offers(games, "2026-12-19").map((g) => leftText(g.days))).toEqual([
    "Ends today",
    "1 day left",
    "6 days left",
  ]);
});

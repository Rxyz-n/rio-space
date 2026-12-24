import { describe, expect, it } from "vitest";

import { without } from "@/utils";
import { topPieces } from "@/utils/cut";
import { solid } from "./constants";
import type { Cat, Ledge, PetMap } from "./pet";
import { petMap, petMind } from "./pet";
import { ACTS, BELOW, FRAMES, H, W } from "./pet-frames";
import { createCard } from "./templates";
import type { Card, CardType, Style } from "./types";

const PAGE = { W: 1920, H: 991 };
type Box = [x: number, y: number, w: number, h: number];
const card = (
  id: string,
  [x, y, w, h]: Box,
  style: Partial<Style> = {},
  type: CardType = "note",
) => {
  const made = createCard(type, { x, y, w, h });
  return { ...made, id, style: { ...made.style, ...style } } as Card;
};
const bedAt = (box: Box) => card("pet", box, {}, "pet");
/** Rows of cards close together, as most pages are. */
const FULL = [
  bedAt([968, 650, 336, 246]),
  ...(
    [
      [200, 96, 400, 200],
      [200, 312, 400, 150],
      [200, 478, 400, 418],
      [616, 96, 688, 330],
      [616, 442, 688, 56],
      [616, 514, 688, 120],
      [616, 650, 336, 246],
      [1320, 96, 400, 240],
      [1320, 352, 400, 120],
      [1320, 488, 400, 408],
    ] as Box[]
  ).map((box, i) => card(`c${i}`, box)),
];
/** One that no jumps lead to. */
const APART = [bedAt([200, 700, 400, 150]), card("far", [1200, 150, 400, 150])];
const mapOf = (cards: Card[]) => petMap(cards, cards[0], PAGE, 3);
const find = (map: PetMap, key: string) =>
  map.ledges.find((l) => l.key === key);

/** Numbers as from Math.random, the same each time for a seed. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

it("without: takes gaps out of spans", () => {
  expect(without([[0, 10]], [[3, 5], [9, 20]])).toEqual([[0, 3], [5, 9]]); // biome-ignore format: short
  expect(without([[0, 10]], [[-5, 20]])).toEqual([]);
});

it("topPieces: leaves out corners and dents", () => {
  const notch = { type: "notch", side: "top", at: 50, width: 20, depth: 5 };
  expect(
    topPieces([notch as Style["cuts"][number]], [10, 0, 0, 0], 100, 60),
  ).toEqual([
    [10, 40],
    [60, 100],
  ]);
});

describe("petMap", () => {
  it("has the top of each card, in from its corners, and the bottom of the page", () => {
    const map = mapOf([
      bedAt([0, 700, 240, 120]),
      card("a", [500, 300, 400, 100], { radius: [20, 0, 0, 0] }),
    ]);
    expect(map.ledges.map((l) => l.key)).toEqual([
      "pet/bed",
      "pet/0",
      "a/0",
      "floor",
    ]);
    expect(find(map, "a/0")).toMatchObject({ x1: 544, x2: 876, y: 300 });
    expect(map.floor.y).toBe(991);
  });

  it("leaves out what it can't stand on, or where it would be out of sight", () => {
    const map = mapOf([
      bedAt([0, 700, 240, 120]),
      card("sticker", [500, 300, 160, 120], {}, "sticker"),
      card("words", [500, 300, 400, 100], { fills: [], borders: [] }),
      card("high", [500, 12, 400, 100]),
      card("thin", [1000, 300, 40, 100]),
      card("below", [500, 1200, 400, 100]),
    ]);
    expect(map.ledges.map((l) => l.key)).toEqual(["pet/bed", "pet/0", "floor"]);
  });

  it("stands the bed on the bottom of its card, in the middle", () => {
    const { bed } = mapOf([bedAt([100, 700, 240, 120])]);
    expect(bed.x).toBe(220);
    expect(bed.ledge.y).toBe(820);
    expect(bed.y).toBe(820 - 12);
  });

  it("stands the bed lower when it is at the top and the card has a label", () => {
    const style = createCard("pet", { x: 0, y: 0, w: 0, h: 0 }).style;
    const text = { ...style.text, valign: "start" as const };
    const plain = card("pet", [100, 500, 240, 300], { text }, "pet");
    const labeled = { ...plain, label: { title: "RIO", tag: "" } };
    const y = (c: Card) => mapOf([c]).bed.y;
    expect(y(labeled) - y(plain)).toBe(32);
  });

  it("has room only where no card is behind", () => {
    const map = mapOf([
      bedAt([0, 700, 240, 120]),
      card("a", [500, 300, 400, 100]),
      card("b", [500, 200, 200, 90], { fills: [solid("#112233")] }),
    ]);
    // Right of b and half the cat, up to the rounded corner.
    expect(find(map, "a/0")?.roomy).toEqual([[736, 860]]);
  });
});

/** Many tabs in a row, each open for 5 to 20 s. Returns what it did in each. */
function live(cards: Card[], seed: number, tabs = 500) {
  const map = mapOf(cards);
  const rng = seeded(seed);
  const mind = petMind(rng, map);
  const { bed } = map;
  const me: Cat = {
    x: bed.x,
    here: bed.ledge,
    inBed: true,
    cameFrom: null,
    did: "",
    awake: 0,
    fresh: true,
    last: {},
  };
  let now = 0;
  const go = (x: number, ledge: Ledge) => {
    now += (Math.abs(x - me.x) / 48) * 1000 + 900;
    if (ledge !== me.here) me.cameFrom = me.here;
    Object.assign(me, { x, here: ledge, inBed: false });
    expect(x).toBeGreaterThanOrEqual(ledge.x1);
    expect(x).toBeLessThanOrEqual(ledge.x2);
  };
  const doMove = (deed: ReturnType<typeof mind.move>) => {
    switch (deed) {
      case "stroll":
        return go(mind.stroll(me), me.here);
      case "stalk":
        return go(mind.stalk(me), me.here);
      case "run":
        return go(me.here.x2, me.here);
      case "bed":
        go(bed.x, bed.ledge);
        me.inBed = true;
        return;
      case "fly": {
        const to = mind.far(me);
        go(mind.spot(to), to);
        me.cameFrom = null;
        return;
      }
      case "roam": {
        const to = mind.roam(me);
        if (to) return go(mind.leap(me.here, to, me.x)!.land, to);
        me.cameFrom = null;
        return go(mind.spot(me.here), me.here);
      }
    }
  };
  return Array.from({ length: tabs }, () => {
    now += 10e3 + rng() * 600e3;
    const opened = now;
    const closes = now + 5e3 + rng() * 15e3;
    Object.assign(me, { fresh: true, awake: 0, cameFrom: null });
    const rests: string[] = [];
    const moves: string[] = [];
    while (now < closes) {
      const rest = me.fresh ? "sit" : mind.rest(me, now);
      rests.push(rest);
      if (!me.fresh) expect(rest).not.toBe(me.did);
      if (rest === "nap") expect(now - opened).toBeGreaterThan(20e3);
      me.last[rest] = now;
      me.did = rest;
      me.awake = rest === "nap" ? 0 : me.awake + 1;
      now += rest === "sit" ? mind.sitting(me) : 3500;
      const move = mind.move(me, now);
      moves.push(move);
      if (move === "fly")
        expect(now - (me.last.fly ?? -Infinity)).toBeGreaterThan(300e3);
      me.last[move] = now;
      doMove(move);
      me.fresh = false;
    }
    return { rests, moves };
  });
}

describe("petMind", () => {
  it.each([
    ["cards close together", FULL],
    ["a card far from the others", APART],
    ["only its own card", [bedAt([800, 400, 240, 120])]],
    ["a card too small for the bed", [bedAt([800, 400, 24, 24])]],
  ])("keeps to its ledges and its rests, with %s", (_, cards) => {
    live(cards, 7);
  });

  it("does the same for the same numbers", () => {
    expect(live(FULL, 3, 50)).toEqual(live(FULL, 3, 50));
    expect(live(FULL, 3, 50)).not.toEqual(live(FULL, 4, 50));
  });

  it("does not rest the same way in tab after tab", () => {
    const seconds = live(FULL, 7).flatMap(({ rests }) => rests[1] ?? []);
    const most = Math.max(
      ...[...new Set(seconds)].map(
        (rest) => seconds.filter((r) => r === rest).length,
      ),
    );
    expect(most / seconds.length).toBeLessThan(0.5);
  });

  it("flies only where no jumps lead", () => {
    const flies = (cards: Card[]) =>
      live(cards, 7).some(({ moves }) => moves.includes("fly"));
    expect(flies(FULL)).toBe(false);
    expect(flies(APART)).toBe(true);
  });

  it("jumps no farther up or across than it can", () => {
    const [bed, low, high, away] = [
      bedAt([200, 700, 240, 120]),
      card("low", [200, 400, 240, 100]),
      card("high", [200, 300, 240, 50]),
      card("away", [700, 700, 240, 100]),
    ];
    const map = mapOf([bed, low, high, away]);
    const mind = petMind(seeded(1), map);
    const own = find(map, "pet/0")!;
    expect(mind.leap(own, find(map, "low/0")!, 300)).not.toBeNull();
    expect(mind.leap(own, find(map, "high/0")!, 300)).toBeNull();
    expect(mind.nextTo(own, find(map, "high/0")!)?.key).toBe("low/0");
    expect(mind.leap(own, find(map, "away/0")!, 300)).toBeNull();
    // Down is always possible.
    expect(mind.leap(find(map, "high/0")!, map.floor, 300)).not.toBeNull();
  });
});

describe("the drawings", () => {
  it("are all of one size, in colors that are set", () => {
    for (const rows of Object.values(FRAMES)) {
      expect(rows).toHaveLength(H + BELOW);
      for (const row of rows) {
        expect(row).toHaveLength(W);
        expect(row).toMatch(/^[.obsapekuv]+$/);
      }
    }
  });

  it("are all shown in some act", () => {
    const shown = new Set<string>(Object.values(ACTS).flatMap(([f]) => f));
    expect([...shown].sort()).toEqual(Object.keys(FRAMES).sort());
  });
});

import { describe, expect, it } from "vitest";

import { solid } from "@/model/constants";
import { createCard } from "@/model/templates";
import type { Card, CardType, PetMood, Style } from "@/model/types";
import { without } from "@/utils";
import { topPieces } from "@/utils/cut";
import type { Cat, Ledge, PetMap } from "./model";
import { petMap, petMind } from "./model";
import { ACTS, BED_SEAT, BED_W, BEDS, BELOW, FRAMES, H, W } from "./pet-frames";

const PAGE = { x: 0, y: 0, w: 1920, h: 991 };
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
const mapOf = (cards: Card[], view = PAGE) => petMap(cards, cards[0], view, 3);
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
  expect(
    without(
      [[0, 10]],
      [
        [3, 5],
        [9, 20],
      ],
    ),
  ).toEqual([
    [0, 3],
    [5, 9],
  ]); // biome-ignore format: short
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

  it("has only what is in sight of a page that scrolls", () => {
    const cards = [
      bedAt([0, 700, 240, 120]),
      card("a", [500, 300, 400, 100]),
      card("b", [500, 1200, 400, 100]),
      card("wide", [1800, 1300, 400, 100]),
    ];
    const keys = (y: number) =>
      mapOf(cards, { ...PAGE, y }).ledges.map((l) => l.key);
    expect(keys(0)).toEqual(["pet/bed", "pet/0", "a/0", "floor"]);
    expect(keys(900)).toEqual(["b/0", "wide/0", "floor"]);
    const map = mapOf(cards, { ...PAGE, y: 900 });
    expect(map.floor.y).toBe(1891);
    expect(find(map, "wide/0")?.x2).toBe(1920 - 24);
    // It is still drawn there.
    expect(map.bed.x).toBe(120);
  });

  it("leaves out a bed that another card covers", () => {
    const bed = bedAt([100, 700, 240, 120]);
    const has = (...cards: Card[]) => {
      const map = petMap(cards, bed, PAGE, 3);
      return map.ledges.includes(map.bed.ledge);
    };
    const over = card("over", [180, 750, 200, 100]);
    expect(has(bed, over)).toBe(false);
    expect(has(over, bed)).toBe(true);
    // Only what the cat would sit behind.
    expect(has(bed, card("aside", [300, 750, 200, 100]))).toBe(true);
    expect(has(bed, { ...over, style: { ...over.style, opacity: 0 } })).toBe(
      true,
    );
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
    const labeled = { ...plain, label: { ...plain.label, title: "RIO" } };
    const y = (c: Card) => mapOf([c]).bed.y;
    expect(y(labeled) - y(plain)).toBe(32);
  });

  it("has nothing to walk on beside a bed that is not on the bottom", () => {
    const at = (valign: "start" | "center" | "end", h: number) => {
      const c = bedAt([100, 500, 600, h]);
      c.style = { ...c.style, text: { ...c.style.text, valign } };
      const { bed } = mapOf([c]);
      return [bed.raised, bed.ledge.x2 - bed.ledge.x1, bed.ledge.y];
    };
    const [, whole] = at("end", 300);
    expect(at("end", 300)).toEqual([false, whole, 800]);
    // Below its padding, with room for the cat's head.
    expect(at("start", 300)).toEqual([true, 0, 500 + 12 + 23 * 3]);
    expect(at("center", 300)[0]).toBe(true);
    // No room to be anywhere else.
    expect(at("start", 60)).toEqual([false, whole, 560]);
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
function live(
  cards: Card[],
  seed: number,
  tabs = 500,
  open = [5e3, 20e3],
  mood: PetMood = "normal",
) {
  const map = mapOf(cards);
  const rng = seeded(seed);
  const mind = petMind(rng, map, mood);
  const { bed } = map;
  const me: Cat = {
    x: bed.x,
    here: bed.ledge,
    inBed: true,
    cameFrom: null,
    facing: 1,
    trail: [],
    did: "",
    opened: "",
    awake: 0,
    fresh: true,
    last: {},
  };
  let now = 0;
  const go = (x: number, ledge: Ledge) => {
    now += (Math.abs(x - me.x) / 48) * 1000 + 900;
    if (ledge !== me.here)
      Object.assign(me, { cameFrom: me.here, trail: mind.trail(me, ledge) });
    if (x !== me.x) me.facing = Math.sign(x - me.x);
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
      case "bounce": {
        const to = mind.bounce(me);
        const [a, z] = mind.roomAt(me)!;
        for (const x of to) {
          expect(x).toBeGreaterThanOrEqual(a);
          expect(x).toBeLessThanOrEqual(z);
          go(x, me.here);
        }
        return;
      }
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
        const to = mind.roam(me, now);
        if (to) return go(mind.leap(me.here, to, me.x, me.facing)!.land, to);
        me.cameFrom = null;
        return go(mind.spot(me.here), me.here);
      }
    }
  };
  return Array.from({ length: tabs }, () => {
    now += 10e3 + rng() * 600e3;
    const opened = now;
    const closes = now + open[0] + rng() * (open[1] - open[0]);
    Object.assign(me, { fresh: true, awake: 0, cameFrom: null });
    const rests: string[] = [];
    const moves: string[] = [];
    let left = mind.rests(me);
    const opening = mind.opening(me, now);
    expect(opening).not.toBe(me.opened);
    me.opened = opening;
    while (now < closes) {
      const found = opening === "wake" ? "stretch" : opening;
      const rest = !me.fresh
        ? mind.rest(me, now)
        : found === "walk"
          ? null
          : found;
      if (!rest) {
        moves.push(mind.move(me, now));
        doMove(moves[0] as ReturnType<typeof mind.move>);
        me.fresh = false;
        left = mind.rests(me);
        continue;
      }
      rests.push(rest);
      if (!me.fresh) expect(rest).not.toBe(me.did);
      if (rest === "nap") expect(now - opened).toBeGreaterThan(20e3);
      me.last[rest] = now;
      me.did = rest;
      me.awake = rest === "nap" ? 0 : me.awake + 1;
      now += rest === "sit" ? mind.sitting(me) : 3500;
      if (--left > 0) {
        me.fresh = false;
        continue;
      }
      const move = mind.move(me, now);
      moves.push(move);
      if (move === "fly")
        expect(now - (me.last.fly ?? -Infinity)).toBeGreaterThan(300e3);
      me.last[move] = now;
      doMove(move);
      me.fresh = false;
      left = mind.rests(me);
    }
    return { opening, rests, moves };
  });
}

/** Share of the one that is there most. */
const mostOf = (list: string[]) =>
  Math.max(
    ...[...new Set(list)].map((one) => list.filter((l) => l === one).length),
  ) / list.length;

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
    expect(mostOf(seconds)).toBeLessThan(0.5);
  });

  it("is found in the middle of something else in each tab", () => {
    const openings = live(FULL, 7).map(({ opening }) => opening);
    expect(new Set(openings).size).toBe(9);
    expect(mostOf(openings)).toBeLessThan(0.3);
  });

  it("does more than sit and look about", () => {
    const rests = live(FULL, 7, 20, [600e3, 600e3]).flatMap((t) => t.rests);
    const idle = rests.filter((r) => r === "sit" || r === "look");
    expect(idle.length / rests.length).toBeLessThan(0.45);
  });

  it("stays in its bed for a few rests, and now and then for two elsewhere", () => {
    const map = mapOf(FULL);
    const mind = petMind(seeded(1), map);
    const [bed, card] = [map.bed.ledge, find(map, "c3/0")!];
    const rests = (me: Partial<Cat>) =>
      Array.from({ length: 300 }, () => mind.rests(me as Cat));
    const inBed = { x: map.bed.x, here: bed, inBed: true };
    expect(new Set(rests(inBed))).toEqual(new Set([3, 4, 5]));
    const on = { x: mind.spot(card), here: card, inBed: false };
    const twice = rests(on).filter((n) => n === 2).length / 300;
    expect(twice).toBeGreaterThan(0.3);
    expect(twice).toBeLessThan(0.5);
    // Over another card, or in a page that has just opened, only once.
    expect(new Set(rests({ ...on, here: { ...card, roomy: [] } }))).toEqual(
      new Set([1]),
    );
    expect(new Set(rests({ ...inBed, fresh: true }))).toEqual(new Set([1]));
  });

  it.each([
    ["cards close together", FULL],
    ["a card far from the others", APART],
  ])("moves about more the more playful it is, with %s", (_, cards) => {
    const did = (["lazy", "normal", "playful"] as const).map((mood) => {
      const tabs = live(cards, 7, 20, [600e3, 600e3], mood);
      const count = (list: string[], names: string[]) =>
        list.filter((n) => names.includes(n)).length;
      const [rests, moves] = [
        tabs.flatMap((t) => t.rests),
        tabs.flatMap((t) => t.moves),
      ];
      return {
        roams: count(moves, ["roam"]),
        wild: count(moves, ["run", "stalk"]),
        bounces: count(moves, ["bounce"]),
        naps: count(rests, ["nap"]),
      };
    });
    const [lazy, normal, playful] = did;
    expect(lazy.roams).toBeLessThan(normal.roams * 0.75);
    expect(lazy.wild).toBeLessThan(normal.wild / 2);
    expect(playful.wild).toBeGreaterThan(normal.wild * 2);
    expect([lazy.bounces, normal.bounces]).toEqual([0, 0]);
    expect(playful.bounces).toBeGreaterThan(20);
    expect(lazy.naps).toBeGreaterThan(normal.naps);
    expect(playful.naps).toBeLessThan(normal.naps);
  });

  it("is in no hurry to leave its bed in a new tab when it is lazy", () => {
    const map = mapOf(FULL);
    const me = { inBed: true, fresh: true } as Cat;
    const rests = (mood: PetMood) => petMind(seeded(1), map, mood).rests(me);
    expect(rests("lazy")).toBeGreaterThan(5);
    expect([rests("normal"), rests("playful")]).toEqual([1, 1]);
  });

  it("flies only where no jumps lead", () => {
    const flies = (cards: Card[]) =>
      live(cards, 7).some(({ moves }) => moves.includes("fly"));
    expect(flies(FULL)).toBe(false);
    expect(flies(APART)).toBe(true);
  });

  it("stays a while on a card it can only leave by a long way down", () => {
    const map = mapOf(APART);
    const mind = petMind(seeded(1), map);
    const here = find(map, "far/0")!;
    expect(mind.isDrop(here, map.floor)).toBe(true);
    const me = {
      x: 1400,
      here,
      cameFrom: null,
      trail: [],
      last: { fly: 0 },
    } as unknown as Cat;
    const goes = (now: number) =>
      new Set(Array.from({ length: 100 }, () => mind.roam(me, now)));
    expect(goes(60e3)).toEqual(new Set([null]));
    expect(goes(90e3)).toEqual(new Set([null, map.floor]));
  });

  it("sleeps where there is room when its bed is out of sight", () => {
    const cards = [
      bedAt([200, 100, 240, 120]),
      card("behind", [200, 1300, 700, 400]),
      card("full", [200, 1500, 400, 200]),
      card("open", [700, 1250, 400, 100]),
    ];
    const map = mapOf(cards, { ...PAGE, y: 900 });
    const mind = petMind(seeded(1), map);
    const here = find(map, "full/0")!;
    expect(here.roomy).toEqual([]);
    const me = { x: 300, here, inBed: false, cameFrom: null } as Cat;
    const to = mind.shelter(me);
    expect(to.roomy.length).toBeGreaterThan(0);
    expect(mind.shelter({ ...me, here: to })).toBe(to);
  });

  it("jumps on the way it is going, and takes no run-up back", () => {
    const [bed, wide, narrow, aside] = [
      bedAt([0, 850, 240, 120]),
      card("wide", [400, 400, 800, 100]),
      card("narrow", [700, 250, 120, 50]),
      card("aside", [1300, 400, 300, 100]),
    ];
    const map = mapOf([bed, wide, narrow, aside]);
    const mind = petMind(seeded(1), map);
    const from = find(map, "wide/0")!;
    const leap = (to: Ledge, x: number, facing: number) => {
      const { off, land } = mind.leap(from, to, x, facing)!;
      // To the take-off and then on, never one way and then the other.
      expect((off - x) * (land - off)).toBeGreaterThanOrEqual(0);
      return Math.sign(land - x);
    };
    for (let i = 0; i < 100; i++) {
      expect(leap(map.floor, 800, 1)).toBe(1);
      expect(leap(map.floor, 800, -1)).toBe(-1);
      // Not off the end of it.
      expect(leap(find(map, "narrow/0")!, 790, 1)).toBe(-1);
      expect(leap(find(map, "aside/0")!, 1000, -1)).toBe(1);
    }
  });

  it("does not keep to the same few cards", () => {
    const map = mapOf(FULL);
    const mind = petMind(seeded(1), map);
    const me = {
      x: 800,
      here: find(map, "c5/0")!,
      cameFrom: null,
      facing: 1,
      trail: ["c4/0"],
      last: {},
    } as unknown as Cat;
    const to = Array.from({ length: 300 }, () => mind.roam(me, 0)?.key);
    const share = (key: string) => to.filter((k) => k === key).length / 300;
    expect(to).toContain("c4/0");
    expect(share("c4/0")).toBeLessThan(0.2);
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
    for (const draw of Object.values(FRAMES)) {
      const rows = draw();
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

it("every bed is as wide and as high as the cat takes it to be", () => {
  for (const { back, front } of Object.values(BEDS)) {
    for (const row of [...back, ...front]) expect(row).toMatch(/^[.kuv]+$/);
    expect(new Set([...back, ...front].map((r) => r.length))).toEqual(
      new Set([BED_W]),
    );
    // No gap between the two.
    expect(front.length).toBeGreaterThanOrEqual(BED_SEAT);
  }
});

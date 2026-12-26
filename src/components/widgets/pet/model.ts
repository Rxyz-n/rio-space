import { overlaps } from "@/layout/place";
import type { Align, Card, PetMood, Rect } from "@/model/types";
import { clamp, without } from "@/utils";
import { topPieces } from "@/utils/cut";
import { slantedBand } from "@/utils/slant";
import { borderRoom, labelRoom } from "@/utils/style";
import { BED_SEAT, BED_W } from "./pet-frames";

// Where the cat can go and what it does next: no drawing, no clock and no chance of its own, so that a test can run it over and over.

/** How far it can jump, px: up, and across. Most jumps are low ones, up or down; the others are for now and then, or when there is no other way. */
const UP = 350;
const LOW = 180;
const HIGH_CHANCE = 0.1;
/** The same once it has just been everywhere the low ones lead. */
const HIGH_CHANCE_AGAIN = 0.25;
const ACROSS = 200;
const RESTS_BEFORE_NAP = 6;
/** Where the only way on is farther down than it could jump up, it stays this long after it flew there, ms, and then leaves only now and then. */
const STAY = 75e3;
const LEAVE_CHANCE = 0.3;
/** How many of the ledges it was last on it would rather not go to again. */
const TRAIL = 5;

type Span = [from: number, to: number];

/** Something to walk along, from x1 to x2, px. key: the same after its card has moved. roomy: where nothing is behind it but the page, so it may stay. */
export interface Ledge {
  key: string;
  x1: number;
  x2: number;
  y: number;
  roomy: Span[];
}
/** view: the part of the page in sight, and ledges: those in it; its bottom is the last one. bed: where the cat sits in it; it stands on a ledge of its own, inside its card, which is not in `ledges` while the cat could not be seen there. raised: not on the bottom of the card, so there is nothing to walk on beside it, and that ledge is a single point. */
export interface PetMap {
  view: Rect;
  ledges: Ledge[];
  floor: Ledge;
  bed: { ledge: Ledge; x: number; y: number; raised: boolean };
}

/** Whether the card has a box to stand on: many show only their words. */
const isSolid = ({ style: { opacity, fills, borders, blur } }: Card) =>
  opacity > 0 && (blur > 0 || [...fills, ...borders].some((l) => l.visible));

const ALONG: Record<Align, number> = { start: 0, center: 0.5, end: 1 };

/** The ledges in `view`, and the bed in the card `pet`. cell: size of a pixel of the drawings, px. */
export function petMap(
  cards: Card[],
  pet: Card,
  view: Rect,
  cell: number,
): PetMap {
  const tall = 19 * cell;
  const half = 12 * cell;
  const [viewRight, viewBottom] = [view.x + view.w, view.y + view.h];
  /** Not so high either that the cat would be out of sight. */
  const inSight = (y: number) => y >= view.y + tall && y <= viewBottom;
  const boxes = cards.filter((c) => c.type !== "sticker");
  const ledge = (
    key: string,
    x1: number,
    x2: number,
    y: number,
    behind = boxes,
  ): Ledge => ({
    key,
    x1,
    x2,
    y,
    roomy: without(
      [[x1, x2]],
      behind
        .filter((c) => c.y < y && c.y + c.h > y - tall)
        .map((c): Span => [c.x - half, c.x + c.w + half]),
    ),
  });

  const ledges = boxes.flatMap((c) => {
    const { cuts, radius } = c.style;
    const slanted =
      c.type === "marquee" && slantedBand(c.data.slant, c.style, c.w, c.h);
    if (!isSolid(c) || slanted || !inSight(c.y)) return [];
    return topPieces(cuts, radius, c.w, c.h).flatMap(([from, to], i) => {
      const x1 = Math.max(c.x + from, view.x) + 8 * cell;
      const x2 = Math.min(c.x + to, viewRight) - 8 * cell;
      return x2 > x1 ? [ledge(`${c.id}/${i}`, x1, x2, c.y)] : [];
    });
  });

  const { padding, borders, text } = pet.style;
  const room = borderRoom(borders).map((b, i) => b + padding[i]);
  const [top, right] = [
    pet.y + room[0] + labelRoom(pet),
    pet.x + pet.w - room[1],
  ];
  const [bottom, left] = [pet.y + pet.h - room[2], pet.x + room[3]];
  const wide = BED_W * cell;
  // With the cat in it. A card lower than that has it on its bottom.
  const high = tall + BED_SEAT * cell;
  const x = left + wide / 2 + (right - left - wide) * ALONG[text.align];
  const y =
    bottom - Math.max(0, bottom - top - high) * (1 - ALONG[text.valign]);
  const raised = y < pet.y + pet.h - borderRoom(borders)[2] - 2 * cell;
  const own = ledge(
    `${pet.id}/bed`,
    clamp(raised ? x : Math.min(x, pet.x + 8 * cell), view.x, viewRight),
    clamp(
      raised ? x : Math.max(x, pet.x + pet.w - 8 * cell),
      view.x,
      viewRight,
    ),
    y,
    boxes.filter((c) => c !== pet),
  );
  // Not in front of its own bed.
  own.roomy = without(own.roomy, [[x - 29 * cell, x + 29 * cell]]);

  const start = view.x + 40;
  const floor = ledge(
    "floor",
    start,
    Math.max(start, viewRight - 40),
    viewBottom,
  );
  const seat = { x: x - half, y: y - tall, w: 2 * half, h: tall };
  const covered = boxes
    .slice(boxes.findIndex((c) => c.id === pet.id) + 1)
    .some((c) => isSolid(c) && overlaps(c, seat));
  const bedInSight = inSight(y) && x >= view.x && x <= viewRight && !covered;
  return {
    view,
    ledges: [...(bedInSight ? [own] : []), ...ledges, floor],
    floor,
    bed: { ledge: own, x, y: y - BED_SEAT * cell, raised },
  };
}

/** The cat. facing: 1 right, -1 left. trail: keys of the ledges it was last on, the latest first. did: how it last rested. opened: how it was last found, see OPENINGS. awake: rests since a nap. fresh: the page has just opened, and may be looked at for a few seconds only. last: when it did each thing, by the clock. */
export interface Cat {
  x: number;
  here: Ledge;
  inBed: boolean;
  /** Where it last jumped from: it does not go straight back. */
  cameFrom: Ledge | null;
  facing: number;
  trail: string[];
  did: string;
  opened: string;
  awake: number;
  fresh: boolean;
  last: Partial<Record<string, number>>;
}

/** room: the stretch it can stay on, where it stands. */
interface At extends Cat {
  room: Span | undefined;
  roomy: boolean;
  onCard: boolean;
  easyHome: boolean;
  cutOff: boolean;
}
interface Way {
  odds: number;
  /** The odds while it is in its bed, where they differ. */
  inBed?: number;
  /** Least time before it does the same once more, ms, also over tabs. */
  again?: number;
  when?: (at: At) => boolean;
}

/** All it does by itself. It rests, then moves, and so on: which of each is drawn by `odds` from those that can be done now. */
const RESTS = {
  sit: { odds: 2 },
  look: { odds: 2 },
  lick: { odds: 2, again: 45e3 },
  scratch: { odds: 3, again: 45e3 },
  yawn: { odds: 2, again: 75e3 },
  stretch: { odds: 3, again: 45e3 },
  // With its legs over the edge.
  perch: { odds: 4, again: 30e3, when: (at) => !!at.room && at.onCard },
  // Not until it has rested in other ways: a cat asleep each time a tab opens looks as if it never moves.
  nap: {
    odds: 1,
    inBed: 6,
    when: (at) => at.roomy && at.awake >= RESTS_BEFORE_NAP,
  },
} satisfies Record<string, Way>;
const MOVES = {
  stroll: { odds: 40, when: (at) => !!at.room },
  roam: { odds: 48 },
  // Flying to get home is for the night, and so is jumping high, but for a lazy one.
  bed: { odds: 12, when: (at) => !at.fresh && at.easyHome },
  // To a card that no jumps lead to.
  fly: { odds: 12, again: 300e3, when: (at) => !at.fresh && at.cutOff },
  // From one end to the other and back, for no reason.
  run: {
    odds: 10,
    again: 180e3,
    when: (at) => !at.fresh && !at.inBed && at.here.x2 - at.here.x1 > 350,
  },
  stalk: {
    odds: 6,
    again: 60e3,
    when: (at) => !at.fresh && !!at.room && at.room[1] - at.room[0] > 350,
  },
  // A few small jumps in a row, for the fun of it: only a playful one does.
  bounce: {
    odds: 0,
    again: 15e3,
    when: (at) => !!at.room && at.room[1] - at.room[0] > 200,
  },
} satisfies Record<string, Way>;
/** bedRests: how many times it rests in its bed before it leaves; one of these. rests: the same elsewhere, where there is room. goesOn: how often it jumps on from where it has just landed, if that is the way it is going. paces: how far it goes at a walk, and at a trot, px; farther, it lopes. slow: how long it sits, times the usual; it naps no shorter than that. moves: where they differ. */
const MOODS: Record<
  PetMood,
  {
    bedRests: number[];
    rests: number[];
    goesOn: number;
    paces: [walk: number, trot: number];
    slow: number;
    moves: Record<keyof typeof MOVES, Way>;
  }
> = {
  lazy: {
    bedRests: [10, 12, 14],
    rests: [2, 3, 4],
    goesOn: 0,
    paces: [520, Infinity],
    slow: 2,
    moves: {
      ...MOVES,
      roam: { ...MOVES.roam, odds: 24 },
      bed: { ...MOVES.bed, odds: 48 },
      run: { ...MOVES.run, odds: 2, again: 900e3 },
      stalk: { ...MOVES.stalk, odds: 2, again: 240e3 },
    },
  },
  normal: {
    bedRests: [3, 4, 5],
    rests: [1, 1, 1, 2, 2],
    goesOn: 0,
    paces: [260, 520],
    slow: 1,
    moves: MOVES,
  },
  playful: {
    bedRests: [1, 2],
    rests: [1],
    goesOn: 0.4,
    paces: [30, 200],
    slow: 0.6,
    moves: {
      ...MOVES,
      stroll: { ...MOVES.stroll, odds: 20 },
      bed: { ...MOVES.bed, odds: 5 },
      run: { ...MOVES.run, odds: 40, again: 30e3 },
      stalk: { ...MOVES.stalk, odds: 40, again: 20e3 },
      bounce: { ...MOVES.bounce, odds: 40 },
    },
  },
};
/** What it is in the middle of when a page opens: many are looked at for a few seconds only, and would all start alike. walk: on its way. wake: at the end of a nap. */
const OPENINGS = {
  walk: { odds: 4 },
  sit: { odds: 1 },
  look: { odds: 2 },
  lick: { ...RESTS.lick, odds: 2 },
  scratch: { ...RESTS.scratch, odds: 2 },
  yawn: { ...RESTS.yawn, odds: 1 },
  stretch: { ...RESTS.stretch, odds: 2 },
  perch: { ...RESTS.perch, odds: 2 },
  wake: { odds: 2, when: (at) => at.roomy },
} satisfies Record<string, Way>;
export type Opening = keyof typeof OPENINGS;
export type Rest = keyof typeof RESTS;
export type Move = keyof typeof MOVES;

/** `rng`: as Math.random. */
export function petMind(
  rng: () => number,
  { ledges, floor, bed }: PetMap,
  mood: PetMood = "normal",
) {
  const { bedRests, rests, goesOn, paces, slow, moves } = MOODS[mood];
  const random = (a: number, b: number) => a + rng() * (b - a);
  const pick = <T>(list: T[]): T => list[Math.floor(rng() * list.length)];

  /** Where to take off from one ledge and come down on another, close to `x`: on ahead the way it is `facing`, if there is room, and never back past `x` for a run-up. Null when it is too far. */
  function leap(from: Ledge, to: Ledge, x: number, facing = 1) {
    const gap = Math.max(to.x1 - from.x2, from.x1 - to.x2, 0);
    if (from === to || gap > ACROSS || from.y - to.y > UP) return null;
    const near = clamp(x, to.x1, to.x2);
    const ahead = facing > 0 ? to.x2 - x : x - to.x1;
    const side =
      Math.sign(near - x) ||
      (ahead > Math.min(90, (to.x2 - to.x1) / 2) ? facing : -facing);
    const by = Math.max(Math.abs(near - x) + random(20, 90), random(100, 160));
    const land = clamp(x + side * by, to.x1, to.x2);
    const run = Math.max(0, Math.abs(land - x) - 90);
    return { off: clamp(x + side * run, from.x1, from.x2), land };
  }
  const isLow = (from: Ledge, to: Ledge) => Math.abs(from.y - to.y) <= LOW;
  /** Too far down to jump: it takes its umbrella. */
  const isDrop = (from: Ledge, to: Ledge) => to.y - from.y > UP;
  /** The next ledge on the way with the fewest jumps from one to another; null when no jumps, or no low ones, lead there. */
  function nextTo(from: Ledge, to: Ledge, low = false): Ledge | null {
    const first = new Map<Ledge, Ledge | null>([[from, null]]);
    // Those added on the way get their turn too.
    for (const [l, step] of first)
      for (const next of ledges)
        if (!first.has(next) && leap(l, next, 0) && (!low || isLow(l, next)))
          first.set(next, step ?? next);
    return first.get(to) ?? null;
  }
  const spot = (l: Ledge) =>
    l.roomy.length ? random(...pick(l.roomy)) : random(l.x1, l.x2);
  const roomAt = (me: Cat) =>
    me.inBed
      ? undefined
      : me.here.roomy.find(([a, z]) => me.x >= a && me.x <= z);
  const hasRoom = (me: Cat) => me.inBed || !!roomAt(me);
  /** Cards it can stay on, other than this one. */
  const cards = (me: Cat) =>
    ledges.filter((l) => l !== me.here && l !== floor && l.roomy.length);
  /** More often a card it can stay on, and most of all one it has not been on for a while. */
  const liking = (l: Ledge, me: Cat) =>
    l === floor || !l.roomy.length ? 1 : me.trail.includes(l.key) ? 2 : 8;
  const cutOff = (me: Cat) => cards(me).filter((l) => !nextTo(me.here, l));

  function choose<T extends string>(
    ways: Record<T, Way>,
    me: Cat,
    now: number,
  ): T {
    const room = roomAt(me);
    const at: At = {
      ...me,
      room,
      roomy: hasRoom(me),
      onCard: me.here !== floor && me.here !== bed.ledge,
      easyHome:
        !me.inBed &&
        (me.here === bed.ledge ||
          ![null, me.cameFrom].includes(
            nextTo(me.here, bed.ledge, mood !== "lazy"),
          )),
      cutOff: cutOff(me).length > 0,
    };
    const can = (Object.entries(ways) as [T, Way][]).filter(
      ([name, { again = 0, when }]) =>
        name !== me.did &&
        // A clock set back must not hold it up.
        Math.abs(now - (me.last[name] ?? -Infinity)) >= again &&
        (!when || when(at)),
    );
    // Each as often in the hat as its odds.
    return pick(
      can.flatMap(([name, { odds, inBed = odds }]) =>
        Array<T>(me.inBed ? inBed : odds).fill(name),
      ),
    );
  }

  return {
    random,
    pick,
    leap,
    nextTo,
    spot,
    isLow,
    isDrop,
    /** Not as in the tab before. */
    opening: (me: Cat, now: number) =>
      choose<Opening>(OPENINGS, { ...me, did: me.opened }, now),
    rest: (me: Cat, now: number) => choose<Rest>(RESTS, me, now),
    move: (me: Cat, now: number) => choose<Move>(moves, me, now),
    /** Least time between two pounces, ms. */
    pounceAgain: moves.stalk.again!,
    goesOn: () => rng() < goesOn,
    paces,
    roomAt,
    hasRoom,
    canNap: (me: Cat) => hasRoom(me) && me.awake >= RESTS_BEFORE_NAP,
    /** How many times it rests before it moves on: more in its bed, or it would only drop by. */
    rests: (me: Cat) => {
      // One that is lazy is not up and away as soon as a page opens.
      if (me.fresh && mood !== "lazy") return 1;
      if (me.inBed) return pick(bedRests);
      return hasRoom(me) ? pick(rests) : 1;
    },
    /** Where to sleep while its bed is out of sight: here, or on a card it can jump to, if there is room. */
    shelter(me: Cat): Ledge {
      const open = ledges.filter(
        (l) => l.roomy.length && (l === me.here || nextTo(me.here, l)),
      );
      return open.includes(me.here) ? me.here : (open[0] ?? me.here);
    },
    /** How long it sits, ms. Over another card it is only a moment, or it would jump on and on where every card is like this. */
    sitting: (me: Cat) =>
      me.fresh
        ? random(1000, 2500)
        : hasRoom(me)
          ? random(4000, 8000) * slow
          : random(2000, 4000) * Math.min(1, slow),
    /** How long it naps, ms. */
    napping: () => random(6000, 10e3) * Math.max(1, slow),
    /** The trail once it is on `l`. */
    trail: (me: Cat, l: Ledge) =>
      [l.key, ...me.trail.filter((key) => key !== l.key)].slice(0, TRAIL),
    /** The ledge to jump to; null when it had better stay here for now. */
    roam(me: Cat, now: number): Ledge | null {
      const ways = ledges.filter(
        (l) => leap(me.here, l, me.x) && !(l === bed.ledge && bed.raised),
      );
      // Not down to where no jumps lead home from, nor further down than it could jump up, while there is another way.
      const easy = ways.filter(
        (l) => !isDrop(me.here, l) && (l === bed.ledge || nextTo(l, bed.ledge)),
      );
      const near = ways.filter((l) => !isDrop(me.here, l));
      const drops = ways.filter((l) => isDrop(me.here, l));
      const leaves =
        Math.abs(now - (me.last.fly ?? -Infinity)) > STAY &&
        rng() < LEAVE_CHANCE;
      const [first, second] = leaves ? [drops, near] : [near, drops];
      const hard = first.length || me.here.roomy.length ? first : second;
      const open = easy.length ? easy : hard;
      const low = open.filter((l) => isLow(me.here, l));
      const high = open.filter((l) => !isLow(me.here, l));
      const chance = low.every((l) => me.trail.includes(l.key))
        ? HIGH_CHANCE_AGAIN
        : HIGH_CHANCE;
      const options =
        low.length && (!high.length || rng() > chance) ? low : high;
      // Not straight back.
      const others = options.filter((l) => l !== me.cameFrom);
      if (!others.length && me.here.roomy.length) return null;
      const list = others.length ? others : options;
      return (
        pick(list.flatMap((l) => Array<Ledge>(liking(l, me)).fill(l))) ?? null
      );
    },
    /** Where to fly for fun. */
    far: (me: Cat) => pick(cutOff(me)),
    /** A little way along, and the other way when it is already at the end. */
    stroll(me: Cat) {
      const by = pick([-1, 1]) * random(60, 220);
      const to = (by: number) => clamp(me.x + by, ...roomAt(me)!);
      return Math.abs(to(by) - me.x) < 30 ? to(-by) : to(by);
    },
    /** Where each of its small jumps ends, all one way: the way it is facing, if there is room. */
    bounce(me: Cat) {
      const [a, z] = roomAt(me)!;
      const ahead = me.facing > 0 ? z - me.x : me.x - a;
      const side = ahead > 200 ? me.facing : z - me.x > me.x - a ? 1 : -1;
      const by = random(45, 65);
      return Array.from({ length: pick([2, 3]) }, (_, i) =>
        clamp(me.x + side * by * (i + 1), a, z),
      );
    },
    /** Towards the end that is farther. */
    stalk(me: Cat) {
      const [a, z] = roomAt(me)!;
      const side = z - me.x > me.x - a ? 1 : -1;
      return clamp(me.x + side * random(170, 280), a, z);
    },
  };
}

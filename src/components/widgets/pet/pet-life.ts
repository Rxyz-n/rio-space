import type { PetMood } from "@/model/types";
import { loadUi, saveUi } from "@/services/platform";
import { clamp } from "@/utils";
import type { Cat, Ledge, Move, PetMap, Rest } from "./model";
import { petMind } from "./model";
import type { Act, FrameName } from "./pet-frames";
import { ACTS, FRAMES, W } from "./pet-frames";

/** px a second, and px a second². */
const FLY = 130;
const GRAVITY = 2400;
/** Pixels of the drawings a second. One that is faster needs its frames faster by as much, or its feet slide. */
const GAITS = { walk: 16, trot: 32, lope: 65, run: 105, creep: 11 };
type Gait = keyof typeof GAITS;
/** Before it stops it slows down to each of these, so far from there, in pixels of the drawings. */
const SLOWING: [Gait, number][] = [
  ["lope", 50],
  ["trot", 28],
  ["walk", 10],
];

/** At night it goes to bed this long after the first page was opened, or it was clicked. */
const UP_AT_NIGHT = 60e3;
/** A pointer that has stopped this long may be pounced on. */
const POINTER_STILL = 500;

const NAMES = Object.keys(FRAMES);

/** The elements it is drawn with, each inside the one before; `heart` and `zed` in `sway`. */
export interface PetElements {
  cat: HTMLElement;
  lift: HTMLElement;
  sway: HTMLElement;
  /** Every frame, side by side. */
  strip: SVGElement;
  /** All that is drawn in `strip`, to mirror. */
  flip: SVGElement;
  heart: SVGElement;
  zed: SVGElement;
}
/** The page around it. dots, dense: pixels of the screen in one of the drawings, and in one px of the page. */
export interface PetScene {
  map: PetMap;
  mood: PetMood;
  scroller: HTMLElement;
  dots: number;
  dense: number;
  editing: boolean;
}

/** One thing it does until `done`; `end` makes it so at once. air: it is off the ground, so it lands first. idle: it can turn to the pointer. goesOn: a scroll does not come between it and the next step. */
interface Step {
  done: Promise<unknown>;
  end: () => void;
  air?: boolean;
  idle?: boolean;
  goesOn?: boolean;
}
type Deed = Generator<Step, void, void>;

/** For the next tab. along: how far along its ledge, 0 to 1. upUntil: by the clock, or most tabs would be closed before its bedtime. */
const NOWHERE = {
  ledge: "",
  along: 0,
  inBed: true,
  facing: 1,
  did: "",
  opened: "",
  last: {} as Cat["last"],
  trail: [] as string[],
  upUntil: 0,
};

/** Without a time, until something comes up. */
function wait(ms?: number): Step {
  let end = () => {};
  const done = new Promise<void>((resolve) => {
    const timer = ms === undefined ? undefined : setTimeout(resolve, ms);
    end = () => {
      clearTimeout(timer);
      resolve();
    };
  });
  return { done, end };
}

const isNight = () => {
  const hour = new Date().getHours();
  return hour >= 23 || hour < 6;
};
/** When the night it is now began. */
const nightfall = () => {
  const date = new Date();
  if (date.getHours() < 23) date.setDate(date.getDate() - 1);
  return date.setHours(23, 0, 0, 0);
};

/** Brings the cat of the card `id` to life. Everything it does is a generator of steps, and only `act` stops one: none of them asks whether something else has come up. */
export function startPet(id: string, el: PetElements, first: PetScene) {
  let scene = first;
  let mind = petMind(Math.random, scene.map, scene.mood);
  /** The page has changed: used from the next thing it does. */
  let changed: PetScene | null = null;

  const saved = loadUi(`pet.${id}`, NOWHERE);
  let y = 0;
  /** 1 right, -1 left. */
  let facing = saved.facing;
  let { x, ledge: here } = scene.map.bed;
  let inBed = true;
  let cameFrom: Ledge | null = null;
  let { did, opened, last, trail } = saved;
  let awake = 0;
  /** Where it was is out of sight, or gone: it has yet to come back. */
  let lost = false;
  let fresh = true;
  let upUntil =
    saved.upUntil >= nightfall() ? saved.upUntil : Date.now() + UP_AT_NIGHT;
  const isBedtime = () => isNight() && Date.now() > upUntil;
  const me = (): Cat => ({
    x,
    here,
    inBed,
    cameFrom,
    facing,
    trail,
    did,
    opened,
    awake,
    fresh,
    last,
  });

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const mustStayHome = () => scene.editing || calm.matches;

  // Drawing

  const cell = () => scene.dots / scene.dense;
  /** To whole pixels of the screen, or edges would blur. */
  const snap = (n: number) => Math.round(n * scene.dense) / scene.dense;
  /** On the floor it stays with the window, which the page is scrolled under: its place on the page is then that of the last map. */
  const onFloor = () => !inBed && here === scene.map.floor;
  /** From a place on the page to one to draw it at. */
  const drawnX = (x: number) => x - (onFloor() ? scene.map.view.x : 0);
  const drawnY = (y: number) => y - (onFloor() ? scene.map.view.y : 0);
  const put = () => {
    // By CSS, not by following the scrolling, which would come a moment late.
    el.cat.style.position = onFloor() ? "sticky" : "absolute";
    el.cat.style.transform = `translateX(${snap(drawnX(x))}px)`;
    el.lift.style.transform = `translateY(${snap(drawnY(y))}px)`;
    // In its bed it is behind the front of it, and elsewhere over every card.
    el.cat.style.zIndex = `var(${inBed ? "--bed-z" : "--cat-z"})`;
  };
  const turnTo = (to: number, from = x) => {
    const was = facing;
    if (Math.abs(to - from) > 1) facing = Math.sign(to - from);
    // Mirrored in the drawing: an element that is mirrored blurs now and then as it moves.
    el.flip.setAttribute(
      "transform",
      facing > 0 ? "" : `translate(${NAMES.length * W} 0) scale(-1 1)`,
    );
    if (facing === was || !sprite) return;
    // The frames are now in the opposite order. It goes on where it was in them.
    const { currentTime } = sprite;
    play(acting);
    sprite.currentTime = currentTime;
  };
  let sprite: Animation | undefined;
  let acting: Act = "sit";
  /** Shows an act over and over. Returns how long one round of it takes, ms. */
  function play(act: Act): number {
    const [names, ms]: [FrameName[], number] = ACTS[act];
    acting = act;
    sprite?.cancel();
    const nth = (name: FrameName) =>
      facing > 0 ? NAMES.indexOf(name) : NAMES.length - 1 - NAMES.indexOf(name);
    // The last one twice: an animation is at its end only for a moment.
    const frames = [...names, names[names.length - 1]].map((name) => ({
      transform: `translateX(${-nth(name) * W * scene.dots}px)`,
      easing: "step-end",
    }));
    const duration = names.length * ms;
    sprite = el.strip.animate(frames, { duration, iterations: Infinity });
    return duration;
  }
  const at = (x: number, y: number) =>
    `translate(${x * scene.dots}px, ${y * scene.dots}px)`;
  const showHeart = () =>
    el.heart.animate(
      [
        { transform: at(0, 4), opacity: 1 },
        { opacity: 1, offset: 0.6 },
        { transform: at(0, -9), opacity: 0 },
      ],
      { duration: 1100, easing: "cubic-bezier(.23, 1, .32, 1)" },
    );
  const showZed = () =>
    el.zed.animate(
      [
        { transform: at(10 * facing, 0), opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.6 },
        { transform: at(16 * facing, -13), opacity: 0 },
      ],
      2400,
    );

  // Where it is

  const along = () => clamp((x - here.x1) / (here.x2 - here.x1 || 1), 0, 1);
  const find = (key: string) => scene.map.ledges.find((l) => l.key === key);
  const spotOn = ({ x1, x2 }: Ledge, along: number) => x1 + along * (x2 - x1);
  const seesBed = ({ ledges, bed }: PetMap) => ledges.includes(bed.ledge);
  const hasScrolled = ({ map: { view } }: PetScene) =>
    view.x !== scene.map.view.x || view.y !== scene.map.view.y;
  /** How far the page has been scrolled since the last map. */
  const slip = () => ({
    dx: scene.scroller.scrollLeft - scene.map.view.x,
    dy: scene.scroller.scrollTop - scene.map.view.y,
  });
  const hasSlipped = () => {
    const { dx, dy } = slip();
    return dx !== 0 || dy !== 0;
  };
  /** Whether it is in sight on `map` right where it is. */
  function canStay({ ledges, bed, floor, view }: PetMap) {
    if (inBed) return ledges.includes(bed.ledge);
    const isOn = ({ x1, x2 }: Ledge, x: number) => x >= x1 && x <= x2;
    return onFloor()
      ? isOn(floor, x + view.x - scene.map.view.x)
      : ledges.some((l) => l.key === here.key && l.y === here.y && isOn(l, x));
  }
  /** At once, without a jump. Without a ledge: in its bed. */
  function place(ledge?: Ledge, to = 0) {
    const { bed } = scene.map;
    inBed = !ledge;
    here = ledge ?? bed.ledge;
    x = ledge ? to : bed.x;
    y = ledge ? ledge.y : bed.y;
    cameFrom = null;
    put();
  }
  /** Not how long it has been awake: it would soon lie down there. In the air it is already where it lands. */
  const remember = () =>
    saveUi(`pet.${id}`, {
      ledge: here.key,
      along: along(),
      inBed,
      facing,
      did,
      opened,
      last,
      trail,
      upUntil,
    });

  const isLeft = () => x < scene.map.view.x + scene.map.view.w / 2;

  // Steps

  let step: Step | null = null;
  let called = false;
  let stopped = false;
  let wish: Deed | null = null;
  /** Something else has come up: what it is doing stops here, and it looks again at what to do. `now`: also in the air. */
  function call(now = false) {
    called = true;
    if (!step?.air || now) step?.end();
    else if (scene.editing || changed?.editing) {
      // Fades where it is, before it is put in its bed.
      const { end } = step;
      el.cat.style.opacity = "0";
      setTimeout(end, 150);
    }
  }
  async function act(deed: Deed) {
    called = false;
    // After a scroll it ends what it is at, and then looks where it can go now.
    let goesOn = false;
    while (!called && (!changed || goesOn)) {
      const { value, done } = deed.next();
      if (done) return;
      step = value;
      goesOn = !!value.goesOn;
      eyePointer();
      await step.done;
      step = null;
    }
    // Tidies up: runs what is in its `finally`.
    deed.return();
  }

  function* walk(to: number, act: Gait, goesOn = false): Deed {
    const from = x;
    const far = Math.abs(to - from);
    if (far < 2) return;
    turnTo(to);
    play(act);
    // In steps of whole pixels of the screen, or the drawing blurs on its way.
    const move = el.cat.animate(
      [from, to].map((x) => ({
        transform: `translateX(${snap(drawnX(x))}px)`,
      })),
      {
        duration: (far / (GAITS[act] * cell())) * 1000,
        easing: `steps(${Math.max(1, Math.round(Math.abs(snap(to) - snap(from)) * scene.dense))})`,
      },
    );
    const stop = () => {
      x = from + (to - from) * (move.effect?.getComputedTiming().progress ?? 1);
      put();
      move.cancel();
    };
    try {
      yield { done: move.finished.catch(() => {}), end: stop, goesOn };
    } finally {
      // Not a second time: it is then taken to have come all the way.
      if (move.playState !== "idle") stop();
    }
  }
  const gaitTo = (to: number): Gait => {
    const far = Math.abs(to - x);
    const [walk, trot] = mind.paces;
    return far > trot ? "lope" : far > walk ? "trot" : "walk";
  };
  /** On its way to a jump, or out of sight. */
  const go = (to: number, gait = gaitTo(to)) => walk(to, gait);
  /** To a place where it stays. */
  function* goAndStop(to: number, gait = gaitTo(to)): Deed {
    const side = Math.sign(to - x);
    for (const [slower, left] of SLOWING) {
      if (GAITS[slower] >= GAITS[gait]) continue;
      const from = to - side * left * cell();
      if ((from - x) * side > 0) yield* walk(from, gait, true);
      gait = slower;
    }
    yield* walk(to, gait);
  }

  /** From here to there through the air. It counts as there from the start. */
  function* air(
    to: number,
    ledge: Ledge,
    bed: boolean,
    animate: () => Animation[],
  ): Deed {
    if (ledge !== here) {
      cameFrom = here;
      trail = mind.trail(me(), ledge);
    }
    here = ledge;
    x = to;
    y = bed ? scene.map.bed.y : ledge.y;
    // Over the front of the bed until it has landed, but for a hop in it.
    inBed &&= bed;
    const flying = animate();
    put();
    inBed = bed;
    try {
      yield {
        air: true,
        done: Promise.all(flying.map((a) => a.finished)),
        end: () => {
          for (const a of flying) a.finish();
        },
      };
    } finally {
      el.cat.style.opacity = "";
      put();
    }
  }

  /** Before it goes down to the floor: from its place on the page to that in the window. */
  function leavePage(to: Ledge) {
    const { floor } = scene.map;
    if (here === floor || to !== floor) return;
    const { dx, dy } = slip();
    x -= dx;
    y -= dy;
  }

  /** Along the curve of something thrown: evenly across, slowing down on the way up. rise: how far over the higher end, px. */
  function* jump(to: number, ledge = here, bed = false, rise = 26): Deed {
    turnTo(to);
    play("crouch");
    yield wait(170);
    // The card may be somewhere else by now.
    if (onFloor() && ledge !== here && hasSlipped()) return;
    leavePage(ledge);
    const [x0, y0] = [x, y];
    const y1 = bed ? scene.map.bed.y : ledge.y;
    const top = Math.min(y0, y1) - rise;
    const up = Math.sqrt((2 * (y0 - top)) / GRAVITY) * 1000;
    const time = up + Math.sqrt((2 * (y1 - top)) / GRAVITY) * 1000;
    play("up");
    const turn = setTimeout(() => play("down"), up);
    try {
      yield* air(to, ledge, bed, () => [
        el.cat.animate(
          [x0, to].map((x) => ({ transform: `translateX(${drawnX(x)}px)` })),
          time,
        ),
        el.lift.animate(
          [
            {
              transform: `translateY(${drawnY(y0)}px)`,
              easing: "cubic-bezier(.333, .667, .667, 1)",
            },
            {
              transform: `translateY(${drawnY(top)}px)`,
              offset: up / time,
              easing: "cubic-bezier(.333, 0, .667, .333)",
            },
            { transform: `translateY(${drawnY(y1)}px)` },
          ],
          time,
        ),
      ]);
    } finally {
      clearTimeout(turn);
    }
    play("crouch");
    yield wait(130);
  }
  function* jumpTo(ledge: Ledge): Deed {
    const way = mind.leap(here, ledge, x, facing);
    if (!way) return;
    // Not for a step or two.
    if (!inBed && Math.abs(way.off - x) > 16) yield* go(way.off);
    turnTo(way.land);
    // Now and then it looks first where it will come down, or thinks twice about a high one. It looks over the end of a card: elsewhere its head would be in it.
    const isHigh = !mind.isLow(here, ledge);
    const isAtEnd =
      !inBed && (facing > 0 ? here.x2 - x : x - here.x1) < 8 * cell();
    if (ledge.y > here.y && isAtEnd && Math.random() < (isHigh ? 0.7 : 0.3))
      yield wait(play("peek"));
    else if (isHigh && Math.random() < 0.5) yield wait(play("ready"));
    if (!mind.isDrop(here, ledge)) return yield* jump(way.land, ledge);
    play("crouch");
    yield wait(170);
    leavePage(ledge);
    yield* float(way.land, ledge, false, x, y);
  }

  /** Down under an umbrella, from x0, y0. */
  function* float(
    to: number,
    ledge: Ledge,
    bed: boolean,
    x0: number,
    y0: number,
  ): Deed {
    const y1 = bed ? scene.map.bed.y : ledge.y;
    const time = ((y1 - y0 + 50) / FLY) * 1000;
    turnTo(to, x0);
    play("float");
    // Swinging from side to side, and straight again by the time it lands.
    const sway = el.sway.animate(
      [0, 14, 0, -14, 0].map((d) => ({
        transform: `translateX(${d}px)`,
        easing: "ease-in-out",
      })),
      {
        duration: time / Math.max(1, Math.round(time / 2600)),
        iterations: Infinity,
      },
    );
    try {
      yield* air(to, ledge, bed, () => [
        el.cat.animate(
          [x0, to].map((x) => ({ transform: `translateX(${drawnX(x)}px)` })),
          { duration: time, easing: "ease-out" },
        ),
        el.lift.animate(
          [y0, y1].map((y) => ({ transform: `translateY(${drawnY(y)}px)` })),
          time,
        ),
      ]);
    } finally {
      sway.cancel();
    }
  }

  /** Out of sight by its nearest side, then down from above under an umbrella. */
  function* fly(ledge: Ledge, to: number, bed = false): Deed {
    const { view } = scene.map;
    const right = view.x + view.w;
    if (here !== scene.map.floor) yield* jumpTo(scene.map.floor);
    yield* go(isLeft() ? view.x - 60 : right + 60, "lope");
    yield wait(900);
    if (hasSlipped()) return;
    const x0 = clamp(
      to + mind.pick([-1, 1]) * mind.random(80, 200),
      view.x + 80,
      Math.max(view.x + 80, right - 80),
    );
    yield* float(to, ledge, bed, x0, view.y - 10);
    cameFrom = null;
  }

  /** Back into sight: down from where it hangs in the air, or else in from the nearest side. */
  function* comeBack(): Deed {
    const { view, floor } = scene.map;
    // Also when only its ears can be seen.
    const [half, tall] = [16 * cell(), 19 * cell()];
    const inView =
      x > view.x - half &&
      x < view.x + view.w + half &&
      y > view.y &&
      y < view.y + view.h + tall;
    const by = mind.random(60, 220);
    if (inView && !onFloor())
      yield* jump(clamp(x + facing * by, floor.x1, floor.x2), floor);
    else {
      const side = isLeft() ? 1 : -1;
      // It may have been on its way in.
      if (!onFloor())
        place(floor, side > 0 ? view.x - 60 : view.x + view.w + 60);
      const to = clamp(x + side * (120 + by), floor.x1, floor.x2);
      yield* goAndStop(to, "lope");
    }
    lost = false;
    fresh = false;
  }

  /** On a side from which it can go on the same way, or it would turn round at once. goal: where it goes next from x, facing that way. jumps: it can also go there right from its bed, and does when both sides are the wrong one, or there is nothing beside the bed. */
  function* outOfBed(
    goal: (x: number, facing: number) => number,
    jumps: boolean,
  ): Deed {
    const { ledge, x: middle, raised } = scene.map.bed;
    if (!inBed || raised) return;
    const beside = (side: number) =>
      clamp(middle + side * 90, ledge.x1, ledge.x2);
    const sides = [-1, 1];
    const good = sides.filter(
      (side) => (goal(beside(side), side) - beside(side)) * side > 0,
    );
    if (jumps && !good.length) return;
    yield* jump(beside(mind.pick(good.length ? good : sides)), ledge);
  }

  // What it does, by the names in model.ts

  /** For a moment, unless the page has just opened. */
  function* sitDown(): Deed {
    if (fresh) return;
    play("sit");
    yield { ...wait(mind.random(600, 1600)), idle: true };
  }
  function* small(act: Act, times = 1): Deed {
    yield* sitDown();
    yield wait(play(act) * times);
  }
  const RESTING: Record<Rest, () => Deed> = {
    *sit() {
      play("sit");
      yield { ...wait(mind.sitting(me())), idle: true };
    },
    // Two or three ways, in any order, each for as long as it likes.
    *look() {
      yield* sitDown();
      const ways = ["lookBack", "lookUp", "round"] as const;
      const first = mind.pick([0, 1, 2]);
      const by = mind.pick([1, 2]);
      const times = mind.pick([2, 3, 3]);
      for (let i = 0; i < times; i++) {
        const way = ways[(first + i * by) % 3];
        if (way === "round") turnTo(x - facing * 9);
        play(way === "round" ? "sit" : way);
        yield wait(mind.random(500, 1700));
        play(mind.pick(["blink", "sit"]));
        yield wait(mind.random(150, 400));
      }
    },
    lick: () => small("lick"),
    scratch: () => small("scratch"),
    stretch: () => small("stretch"),
    perch: () => small("perch", mind.pick([3, 4, 5])),
    *yawn() {
      yield* small("yawn");
      if (mind.canNap(me()) && Math.random() < 0.4) yield* rest("nap");
    },
    *nap() {
      yield* sitDown();
      play("nap");
      yield wait(mind.napping());
      yield* Math.random() < 0.6 ? rest("stretch") : sitDown();
    },
  };
  function* rest(deed: Rest): Deed {
    did = deed;
    last = { ...last, [deed]: Date.now() };
    awake = deed === "nap" ? 0 : awake + 1;
    yield* RESTING[deed]();
  }

  /** Low to the ground, then a leap to `to`. */
  function* stalk(to: number): Deed {
    last = { ...last, stalk: Date.now() };
    const side = Math.sign(to - x) || 1;
    const far = Math.abs(to - x);
    const leap = Math.min(far, 52 * cell());
    turnTo(to);
    yield* walk(to - side * leap, "creep");
    yield wait(play("ready"));
    yield* jump(to, here, false, 42);
    yield wait(250);
  }
  const MOVING: Record<Move, () => Deed> = {
    stroll: () => go(mind.stroll(me())),
    *roam() {
      const to = mind.roam(me(), Date.now());
      const spot = mind.spot(here);
      yield* outOfBed(
        (x, facing) =>
          to ? (mind.leap(here, to, x, facing)?.land ?? x) : spot,
        !!to,
      );
      if (to) {
        yield* jumpTo(to);
        while (mind.goesOn()) {
          const next = mind.roam(me(), Date.now());
          const way = next && mind.leap(here, next, x, facing);
          // Turning round at once looks as if it had missed.
          if (!way || (way.land - x) * facing <= 0) return;
          yield* jumpTo(next);
        }
        return;
      }
      // The only way on is back, or there is none: it stays a while first.
      cameFrom = null;
      yield* goAndStop(spot);
    },
    *bed() {
      const { bed } = scene.map;
      while (!inBed) {
        const next =
          here === bed.ledge
            ? null
            : (mind.nextTo(here, bed.ledge, true) ??
              mind.nextTo(here, bed.ledge));
        if (next) yield* jumpTo(next);
        else if (here === bed.ledge) {
          yield* go(clamp(x, bed.x - 80, bed.x + 80));
          yield* jump(bed.x, bed.ledge, true);
        } else yield* fly(bed.ledge, bed.x, true);
      }
    },
    *fly() {
      const to = mind.far(me());
      yield* outOfBed(() => (isLeft() ? -Infinity : Infinity), false);
      yield* fly(to, mind.spot(to));
    },
    *run() {
      const far = x - here.x1 > here.x2 - x ? here.x1 : here.x2;
      const back = here.x1 + here.x2 - far;
      for (const to of [far, back]) {
        turnTo(to);
        play("crouch");
        yield wait(300);
        yield* goAndStop(to, "run");
        play("crouch");
        yield wait(160);
        play("sit");
        yield wait(mind.random(500, 1200));
      }
    },
    stalk: () => stalk(mind.stalk(me())),
    *bounce() {
      for (const to of mind.bounce(me())) yield* jump(to, here, false, 16);
    },
  };

  /** Clicked again before it has landed, it goes on: it would never get off the ground. */
  let hopping = false;
  function* hop(): Deed {
    showHeart();
    hopping = true;
    try {
      yield* jump(x, here, inBed);
    } finally {
      hopping = false;
    }
    yield wait(play("happy"));
  }
  /** Into its bed at once, and it stays there: the page is being edited, or movement is turned down. */
  function* home(): Deed {
    if (!inBed && !calm.matches) {
      el.cat.style.opacity = "0";
      try {
        yield wait(150);
      } finally {
        el.cat.style.opacity = "";
      }
    }
    place();
    fresh = true;
    play("sit");
    // The first frame, held.
    sprite?.pause();
    yield wait();
  }
  function* night(): Deed {
    fresh = false;
    // It may have been up since the day: the next tab is not the first of the night.
    upUntil = Math.max(upUntil, nightfall());
    // It may have been asleep until the page was scrolled.
    if (!inBed && did !== "nap") yield* small("yawn");
    if (seesBed(scene.map)) yield* MOVING.bed();
    else if (!mind.hasRoom(me())) {
      const to = mind.shelter(me());
      while (here !== to) yield* jumpTo(mind.nextTo(here, to)!);
      yield* goAndStop(mind.spot(here));
    }
    // Not straight from a walk or a jump.
    if (acting !== "nap") {
      if (did !== "lick" && Math.random() < 0.4) yield* rest("lick");
      else {
        play("sit");
        yield { ...wait(mind.random(1000, 2000)), idle: true };
      }
    }
    did = "nap";
    // Or it would lie down again soon after a click.
    awake = 0;
    play("nap");
    let zed: Animation | undefined;
    try {
      while (isNight()) {
        zed = showZed();
        yield wait(2600);
      }
    } finally {
      zed?.cancel();
    }
  }
  function* open(): Deed {
    const how = mind.opening(me(), Date.now());
    opened = how;
    if (how === "walk") return;
    if (how !== "wake") return yield* rest(how);
    play("nap");
    yield wait(mind.random(1000, 2000));
    yield* rest("stretch");
  }
  function* day(): Deed {
    try {
      for (let left = mind.rests(me()); left > 0; left--) {
        yield* fresh ? open() : rest(mind.rest(me(), Date.now()));
        // Or it would leave its bed only to come back to it.
        if (isBedtime()) return;
        if (left > 1) fresh = false;
      }
      const deed = mind.move(me(), Date.now());
      last = { ...last, [deed]: Date.now() };
      yield* MOVING[deed]();
    } finally {
      // Also when it is called away: a page opens only once.
      fresh = false;
    }
  }
  function next(): Deed {
    const asked = wish;
    wish = null;
    if (changed) {
      const scrolled = hasScrolled(changed);
      const stays = canStay(changed.map);
      const wasOnFloor = onFloor();
      const { x: before, w, h } = scene.map.view;
      const { view } = changed.map;
      const resized = view.w !== w || view.h !== h;
      scene = changed;
      changed = null;
      mind = petMind(Math.random, scene.map, scene.mood);
      turnTo(x);
      if (wasOnFloor) {
        here = scene.map.floor;
        y = here.y;
        x += view.x - before;
      }
      const ledge = inBed ? undefined : find(here.key);
      // Its card is gone: into its bed. When it is only out of sight, it comes back by itself.
      const goesToBed = seesBed(scene.map) && (inBed || !resized);
      lost = scrolled ? !stays : !ledge && !goesToBed;
      if (!lost) place(ledge, ledge && clamp(x, ledge.x1, ledge.x2));
    }
    if (document.hidden) return forever();
    if (mustStayHome()) return home();
    if (lost) return comeBack();
    if (asked) return asked;
    return isBedtime() ? night() : day();
  }
  function* forever(): Deed {
    yield wait();
  }

  // What comes from outside

  // Nothing goes on while the page is out of sight, nor is it made up for afterwards.
  const onVisibility = () => {
    fresh = true;
    call(document.hidden);
    if (document.hidden) remember();
  };
  /** Where the pointer is on the screen, until it has been pounced on. */
  let pointer: { x: number; y: number } | null = null;
  let pointerTimer: ReturnType<typeof setTimeout> | undefined;
  /** From its feet to the pointer, in pixels of the drawings; null when too far away. */
  const toPointer = () => {
    if (!pointer) return null;
    const feet = el.lift.getBoundingClientRect();
    const dx = (pointer.x - feet.x) / cell();
    const dy = (pointer.y - feet.y) / cell();
    return Math.hypot(dx, dy) > 100 ? null : { dx, dy };
  };
  /** Pounces on the pointer once that has stopped near by, also when it did so before the cat sat down. */
  function eyePointer() {
    clearTimeout(pointerTimer);
    const by = step?.idle && toPointer();
    const room = mind.roomAt(me());
    if (!by || !room || Math.abs(by.dx) < 32 || by.dy < -50 || by.dy > 20)
      return;
    // Beside the pointer: on it, the cat would be in the way of a click. No further than there is room: not onto its bed, nor over another card.
    const beside = x + (by.dx - Math.sign(by.dx) * 12) * cell();
    const to = clamp(beside, ...room);
    if (Math.abs(to - x) < 20 * cell()) return;
    pointerTimer = setTimeout(() => {
      if (!step?.idle || Date.now() - (last.stalk ?? 0) < mind.pounceAgain)
        return;
      pointer = null;
      wish = stalk(to);
      call();
    }, POINTER_STILL);
  }
  const onPointer = (e: PointerEvent) => {
    pointer = e.buttons ? null : { x: e.clientX, y: e.clientY };
    const by = step?.idle && toPointer();
    // Not while the pointer is over it.
    if (by && Math.abs(by.dx) > 14) turnTo(x + by.dx * cell());
    eyePointer();
  };
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("pointermove", onPointer);

  /** Where it was in the last tab, or in its bed or on any card it can stay on. Past its bedtime already asleep, in its bed if that is in sight. */
  function start() {
    const { ledges, floor } = scene.map;
    if (mustStayHome()) return place();
    if (isBedtime()) {
      did = "nap";
      acting = "nap";
      if (seesBed(scene.map)) return place();
    }
    const ledge = saved.inBed ? undefined : find(saved.ledge);
    if (ledge) return place(ledge, spotOn(ledge, saved.along));
    const hasBed = seesBed(scene.map);
    if (saved.ledge && hasBed) return place();
    const cards = ledges.filter((l) => l !== floor && l.roomy.length);
    const all = [...(hasBed ? [undefined] : []), ...cards];
    const to = all.length ? mind.pick(all) : floor;
    place(to, to && mind.spot(to));
  }
  async function live() {
    while (!stopped) await act(next());
  }
  turnTo(x);
  start();
  live();

  return {
    /** Call when anything in the scene has changed. */
    update(to: PetScene) {
      // After a scroll it goes on with what it is doing, if it is still in sight. On its way in, nothing on the page is in its way.
      const scrolled = hasScrolled(to);
      const comesIn = lost && onFloor();
      const goesOn =
        to.editing === scene.editing &&
        (comesIn || (scrolled && canStay(to.map)));
      changed = to;
      // Nor is a jump cut short by it.
      if (!goesOn) call(!to.editing && !scrolled);
    },
    click() {
      upUntil = Date.now() + UP_AT_NIGHT;
      if (step?.air || hopping) return void showHeart();
      wish = hop();
      call();
    },
    stop() {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisibility);
      removeEventListener("pointermove", onPointer);
      clearTimeout(pointerTimer);
      remember();
      call(true);
    },
  };
}

import type { Cat, Ledge, Move, PetMap, Rest } from "@/model/pet";
import { petMind } from "@/model/pet";
import type { Act, FrameName } from "@/model/pet-frames";
import { ACTS, FRAMES, W } from "@/model/pet-frames";
import type { Size } from "@/model/types";
import { loadUi, saveUi } from "@/services/platform";
import { clamp } from "@/utils";

/** px a second, and px a second². */
const WALK = 48;
const RUN = 190;
const FLY = 130;
const GRAVITY = 2400;
/** Pixels of the drawings a second. */
const DASH = 105;
const CREEP = 11;

/** At night it goes to bed this long after the page was opened, or it was clicked. */
const UP_AT_NIGHT = 60e3;
/** A pointer that has stopped this long may be pounced on. */
const POINTER_STILL = 500;

const NAMES = Object.keys(FRAMES);

/** The elements it is drawn with, each inside the one before; `heart` and `zed` in `sway`. */
export interface PetElements {
  cat: HTMLElement;
  lift: HTMLElement;
  sway: HTMLElement;
  flip: HTMLElement;
  /** Every frame, side by side. */
  strip: SVGElement;
  heart: SVGElement;
  zed: SVGElement;
}
/** The page around it. dots, dense: pixels of the screen in one of the drawings, and in one px of the page. */
export interface PetScene {
  map: PetMap;
  size: Size;
  dots: number;
  dense: number;
  editing: boolean;
}

/** One thing it does until `done`; `end` makes it so at once. air: it is off the ground, so it lands first. idle: it can turn to the pointer. */
interface Step {
  done: Promise<unknown>;
  end: () => void;
  air?: boolean;
  idle?: boolean;
}
type Deed = Generator<Step, void, void>;

/** For the next tab. along: how far along its ledge, 0 to 1. */
const NOWHERE = {
  ledge: "",
  along: 0,
  inBed: true,
  facing: 1,
  did: "",
  last: {} as Cat["last"],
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

/** Brings the cat of the card `id` to life. Everything it does is a generator of steps, and only `act` stops one: none of them asks whether something else has come up. */
export function startPet(id: string, el: PetElements, first: PetScene) {
  let scene = first;
  let mind = petMind(Math.random, scene.map);
  /** The page has changed: used from the next thing it does. */
  let changed: PetScene | null = null;

  const saved = loadUi(`pet.${id}`, NOWHERE);
  let y = 0;
  /** 1 right, -1 left. */
  let facing = saved.facing;
  let { x, ledge: here } = scene.map.bed;
  let inBed = true;
  let cameFrom: Ledge | null = null;
  let { did, last } = saved;
  let awake = 0;
  let fresh = true;
  let upUntil = Date.now() + UP_AT_NIGHT;
  const me = (): Cat => ({ x, here, inBed, cameFrom, did, awake, fresh, last });

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const mustStayHome = () => scene.editing || calm.matches;

  // Drawing

  const cell = () => scene.dots / scene.dense;
  /** To whole pixels of the screen, or edges would blur. */
  const snap = (n: number) => Math.round(n * scene.dense) / scene.dense;
  const put = () => {
    el.cat.style.transform = `translateX(${snap(x)}px)`;
    el.lift.style.transform = `translateY(${snap(y)}px)`;
    // In its bed it is behind the front of it.
    el.cat.style.zIndex = inBed ? "1" : "2";
  };
  const turnTo = (to: number, from = x) => {
    if (Math.abs(to - from) > 1) facing = Math.sign(to - from);
    el.flip.style.transform = `scaleX(${facing})`;
  };
  let sprite: Animation | undefined;
  /** Shows an act over and over. Returns how long one round of it takes, ms. */
  function play(act: Act): number {
    const [names, ms]: [FrameName[], number] = ACTS[act];
    sprite?.cancel();
    // The last one twice: an animation is at its end only for a moment.
    const frames = [...names, names[names.length - 1]].map((name) => ({
      transform: `translateX(${-NAMES.indexOf(name) * W * scene.dots}px)`,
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
  /** At once, without a jump. In its bed when the ledge is gone. */
  function place(key: string, along: number, bed: boolean) {
    const { ledges, bed: home } = scene.map;
    const ledge = bed ? undefined : ledges.find((l) => l.key === key);
    inBed = !ledge;
    here = ledge ?? home.ledge;
    x = ledge ? ledge.x1 + along * (ledge.x2 - ledge.x1) : home.x;
    y = ledge ? ledge.y : home.y;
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
      last,
    });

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
    while (!called) {
      const { value, done } = deed.next();
      if (done) return;
      step = value;
      await step.done;
      step = null;
    }
    // Tidies up: runs what is in its `finally`.
    deed.return();
  }

  function* walk(to: number, act: Act, speed: number): Deed {
    const from = x;
    const far = Math.abs(to - from);
    if (far < 2) return;
    turnTo(to);
    play(act);
    // In steps of whole pixels of the screen, or the drawing blurs on its way.
    const move = el.cat.animate(
      [from, to].map((x) => ({ transform: `translateX(${snap(x)}px)` })),
      {
        duration: (far / speed) * 1000,
        easing: `steps(${Math.max(1, Math.round(far * scene.dense))})`,
      },
    );
    const stop = () => {
      x = from + (to - from) * (move.effect?.getComputedTiming().progress ?? 1);
      put();
      move.cancel();
    };
    yield { done: move.finished.catch(() => {}), end: stop };
    stop();
  }
  const go = (to: number, hurry = Math.abs(to - x) > 260) =>
    walk(to, hurry ? "hurry" : "walk", hurry ? RUN : WALK);

  /** From here to there through the air. It counts as there from the start. */
  function* air(
    to: number,
    ledge: Ledge,
    bed: boolean,
    animate: () => Animation[],
  ): Deed {
    if (ledge !== here) cameFrom = here;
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

  /** Along the curve of something thrown: evenly across, slowing down on the way up. rise: how far over the higher end, px. */
  function* jump(to: number, ledge = here, bed = false, rise = 26): Deed {
    turnTo(to);
    play("crouch");
    yield wait(170);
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
          [x0, to].map((x) => ({ transform: `translateX(${x}px)` })),
          time,
        ),
        el.lift.animate(
          [
            {
              transform: `translateY(${y0}px)`,
              easing: "cubic-bezier(.333, .667, .667, 1)",
            },
            {
              transform: `translateY(${top}px)`,
              offset: up / time,
              easing: "cubic-bezier(.333, 0, .667, .333)",
            },
            { transform: `translateY(${y1}px)` },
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
    const way = mind.leap(here, ledge, x);
    if (!way) return;
    yield* go(way.off);
    turnTo(way.land);
    // Now and then it thinks twice about a high one.
    if (!mind.isLow(here, ledge) && Math.random() < 0.5)
      yield wait(play("ready"));
    yield* jump(way.land, ledge);
  }

  /** Off the page by its nearest side, then down from above under an umbrella. */
  function* fly(ledge: Ledge, to: number, bed = false): Deed {
    const { W: wide } = scene.size;
    if (here !== scene.map.floor) yield* jumpTo(scene.map.floor);
    yield* go(x < wide / 2 ? -60 : wide + 60, true);
    yield wait(900);
    const y1 = bed ? scene.map.bed.y : ledge.y;
    const x0 = clamp(
      to + mind.pick([-1, 1]) * mind.random(80, 200),
      80,
      Math.max(80, wide - 80),
    );
    const time = ((y1 + 60) / FLY) * 1000;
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
          [x0, to].map((x) => ({ transform: `translateX(${x}px)` })),
          { duration: time, easing: "ease-out" },
        ),
        el.lift.animate(
          [-10, y1].map((y) => ({ transform: `translateY(${y}px)` })),
          time,
        ),
      ]);
    } finally {
      sway.cancel();
    }
    cameFrom = null;
  }

  function* outOfBed(): Deed {
    if (!inBed) return;
    const { ledge, x: middle } = scene.map.bed;
    const to = middle + mind.pick([-1, 1]) * 90;
    yield* jump(clamp(to, ledge.x1, ledge.x2), ledge);
  }

  // What it does, by the names in model/pet.ts

  /** Sits down first, for a moment. */
  function* small(act: Act, times = 1): Deed {
    play("sit");
    yield { ...wait(mind.random(600, 1600)), idle: true };
    yield wait(play(act) * times);
  }
  const RESTING: Record<Rest, () => Deed> = {
    *sit() {
      play("sit");
      yield { ...wait(mind.sitting(me())), idle: true };
    },
    look: () => small("look"),
    lick: () => small("lick"),
    scratch: () => small("scratch"),
    stretch: () => small("stretch"),
    perch: () => small("perch", mind.pick([3, 4, 5])),
    *yawn() {
      yield* small("yawn");
      if (mind.canNap(me()) && Math.random() < 0.4) yield* rest("nap");
    },
    *nap() {
      play("nap");
      yield wait(mind.random(6000, 10e3));
      if (Math.random() < 0.6) yield* rest("stretch");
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
    yield* walk(to - side * leap, "creep", CREEP * cell());
    yield wait(play("ready"));
    yield* jump(to, here, false, 42);
    yield wait(250);
  }
  const MOVING: Record<Move, () => Deed> = {
    stroll: () => go(mind.stroll(me())),
    *roam() {
      yield* outOfBed();
      const to = mind.roam(me());
      if (to) return yield* jumpTo(to);
      // The only way on is back, or there is none: it stays a while first.
      cameFrom = null;
      yield* go(mind.spot(here));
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
          const from = bed.x + (x < bed.x ? -80 : 80);
          yield* go(clamp(from, here.x1, here.x2));
          yield* jump(bed.x, bed.ledge, true);
        } else yield* fly(bed.ledge, bed.x, true);
      }
    },
    *fly() {
      const to = mind.far(me());
      yield* outOfBed();
      yield* fly(to, mind.spot(to));
    },
    *run() {
      const far = x - here.x1 > here.x2 - x ? here.x1 : here.x2;
      const back = here.x1 + here.x2 - far;
      for (const to of [far, back]) {
        turnTo(to);
        play("crouch");
        yield wait(300);
        yield* walk(to, "run", DASH * cell());
        play("crouch");
        yield wait(160);
        play("sit");
        yield wait(mind.random(500, 1200));
      }
    },
    stalk: () => stalk(mind.stalk(me())),
  };

  function* hop(): Deed {
    showHeart();
    yield* jump(x, here, inBed);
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
    place("", 0, true);
    fresh = true;
    play("sit");
    // The first frame, held.
    sprite?.pause();
    yield wait();
  }
  function* night(): Deed {
    if (!inBed) yield* small("yawn");
    yield* MOVING.bed();
    play("nap");
    while (isNight()) {
      showZed();
      yield wait(2600);
    }
  }
  function* day(): Deed {
    yield* rest(fresh ? "sit" : mind.rest(me(), Date.now()));
    const deed = mind.move(me(), Date.now());
    last = { ...last, [deed]: Date.now() };
    yield* MOVING[deed]();
    fresh = false;
  }
  function next(): Deed {
    const asked = wish;
    wish = null;
    if (changed) {
      const was = { key: here.key, along: along(), inBed };
      scene = changed;
      changed = null;
      mind = petMind(Math.random, scene.map);
      turnTo(x);
      place(was.key, was.along, was.inBed);
    }
    if (document.hidden) return forever();
    if (mustStayHome()) return home();
    if (asked) return asked;
    return isNight() && Date.now() > upUntil ? night() : day();
  }
  function* forever(): Deed {
    yield wait();
  }

  // What comes from outside

  // Nothing goes on while the page is out of sight, nor is it made up for afterwards.
  const onVisibility = () => {
    fresh = true;
    upUntil = Date.now() + UP_AT_NIGHT;
    call(document.hidden);
    if (document.hidden) remember();
  };
  let pointerTimer: ReturnType<typeof setTimeout> | undefined;
  const onPointer = (e: PointerEvent) => {
    clearTimeout(pointerTimer);
    if (!step?.idle) return;
    // Its feet, on the screen.
    const feet = el.lift.getBoundingClientRect();
    const dx = (e.clientX - feet.x) / cell();
    const dy = (e.clientY - feet.y) / cell();
    if (Math.hypot(dx, dy) > 100) return;
    // Not while the pointer is over it.
    if (Math.abs(dx) > 14) turnTo(x + dx);
    // Beside the pointer: on it, the cat would be in the way of a click.
    const to = x + (dx - Math.sign(dx) * 12) * cell();
    if (inBed || e.buttons || Math.abs(dx) < 32 || dy < -22 || dy > 6) return;
    pointerTimer = setTimeout(() => {
      const again = Date.now() - (last.stalk ?? 0) > 60e3;
      if (!step?.idle || !again || to < here.x1 || to > here.x2) return;
      wish = stalk(to);
      call();
    }, POINTER_STILL);
  };
  document.addEventListener("visibilitychange", onVisibility);
  addEventListener("pointermove", onPointer);

  /** By day where it was in the last tab, or in its bed or on any card it can stay on. */
  function start() {
    const { ledges, floor } = scene.map;
    if (mustStayHome()) return place("", 0, true);
    if (saved.ledge) return place(saved.ledge, saved.along, saved.inBed);
    const cards = ledges.filter((l) => l !== floor && l.roomy.length);
    const to = mind.pick([null, ...cards]);
    place(to?.key ?? "", 0, !to);
    if (to) {
      x = mind.spot(to);
      put();
    }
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
      changed = to;
      call(!to.editing);
    },
    click() {
      upUntil = Date.now() + UP_AT_NIGHT;
      if (step?.air) return void showHeart();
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

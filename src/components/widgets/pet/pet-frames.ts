import type { BedLook } from "@/model/types";

/** The cat, its bed and its umbrella, drawn as text: one letter a pixel, "." for none. o outline, b body, s shade, a accent, p blush, e eyes; of the umbrella, the bed and the heart: k outline, u main, v light. Colors are set where they are shown, see index.tsx. */
type Rows = string[];
/** Drawn on top of what is there: how far from the left, and how many rows between its last one and the ground. */
type Part = [rows: Rows, x: number, up: number];

// Parts are put on top of each other to make a frame. All frames are W wide, facing right, with H rows above the ground and BELOW under it, for what hangs over an edge.
export const W = 32;
export const H = 34;
export const BELOW = 9;

const HEAD = [
  ".oo.......oo.",
  ".oao.....oao.",
  ".oaaoooooaao.",
  ".obbbbbbbbbo.",
  "obbbbbbbbbbbo",
  "obbbbbbbbbbbo",
  "obbbbebbbebbo",
  "obbbbebbbebbo",
  "obbppbbabbppo",
  ".obbbbbbbbbo.",
  "..ooooooooo..",
];
const face = (rows: Record<number, string>): Rows =>
  HEAD.map((r, i) => rows[i] ?? r);
const HEAD_SLEEP = face({ 6: "obbbbbbbbbbbo", 7: "obbbeebbbeebo" });
const HEAD_HAPPY = face({ 6: "obbbebbbbbebo", 7: "obbebebbbebeo" });
const HEAD_WIDE = face({ 5: "obbbbebbbebbo" });

const BODY = [
  "..ooooooooooo..",
  ".obbbbbbbbbbbo.",
  "obbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbo",
  "obbsssssssssbbo",
  ".ooooooooooooo.",
];
const LEG = ["obbo", "obbo", "obbo", ".oo."];
const LEG_FAR = ["osso", "osso", "osso", ".oo."];
const LEG_UP = ["osso", ".oo."];
const TAIL_A = [".oo..", "obbo.", "obbo.", "obbo.", ".obbo", "..obb"];
const TAIL_B = ["oo...", "obbo.", ".obbo", ".obbo", ".obbo", "..obb"];

const SIT = [
  "..obbbbbbbbo..",
  ".obbbbbbbbbbo.",
  ".obbbbbbbbbbo.",
  "obbbbbbbbbbbbo",
  "obbbbbbbbbbbbo",
  "obssbbobbobbbo",
  ".oooooooooooo.",
];
const SIT_TAIL_A = ["......", ".oo...", "obbo..", "obbboo", ".obbbb", "..oooo"];
const SIT_TAIL_B = [".oo...", "obbo..", "obbo..", ".obboo", "..obbb", "...ooo"];

const PAW = [".ooo.", "obbbo", "obbbo", "obbbo", "obbbo", "obbo.", "bbbo."];
const TONGUE = ["aa", "aa"];

const CURL = [
  ".....oooooooo.....",
  "...oobbbbbbbboo...",
  "..obbbbbbbbbbbbo..",
  ".obbbbbbbbbbbbbbo.",
  "obbbbbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbbbbo",
  "obsbbbbbbbbbbbbbbo",
  "obbsssssssssssbbbo",
  ".oooooooooooooooo.",
];
const CURL_TAIL = ["..oooooooo", ".obbbbbbbb", ".obbbbbbbb", "..oooooooo"];

const LEAP = [
  "..oooooooooooo..",
  ".obbbbbbbbbbbbo.",
  "obbbbbbbbbbbbbbo",
  "obbbbbbbbbbbbbbo",
  "obbsssssssssbbo.",
  ".oooooooooooooo.",
];
const LEG_BACK = ["..obbbo", ".obbbo.", "obboo..", ".oo...."];
const LEG_FRONT = ["obboo..", ".obbboo", "..oobbo", "....oo."];
const TAIL_BACK = [
  "ooo.....",
  "obbooo..",
  ".oobbbooo",
  "...oobbbb",
  ".....oooo",
];
const TAIL_HIGH = ["..oo", ".obo", ".obo", "obbo", "obbo", "obbb"];

// Hanging from an umbrella, seen from the front.
const HANG = [
  "..obbbbbbbo..",
  "..obbbbbbbo..",
  "..obbbbbbbo..",
  "..obbbbbbbo..",
  "..obsbbbsbo..",
  "..obbooobbo..",
  "..obbo.obbo..",
  "...oo...oo...",
];
const ARM = [".oo.", "obbo", "obbo", "obbo", ".obb"];
const UMBRELLA = [
  "............k............",
  "..........kkukk..........",
  ".......kkkuuuuukkk.......",
  ".....kkuuuvuuuvuuukk.....",
  "...kkuuuuvuuuuuvuuuukk...",
  "..kuuuuuuvuuuuuvuuuuuuk..",
  ".kuuuuuuvuuuuuuuvuuuuuuk.",
  "kuuuuuuuvuuuuuuuvuuuuuuuk",
  "kukkuukkuukkukkuukkuukkuk",
  ".k..kk..kk..k..kk..kk..k.",
];
const POLE = Array(11).fill("k");

// Looking around, and a yawn.
const HEAD_BACK = face({
  6: "obebbbebbbbbo",
  7: "obebbbebbbbbo",
  8: "opbbabbppbbbo",
});
const HEAD_UP = face({
  5: "obbbbebbbebbo",
  7: "obbppbbabbppo",
  8: "obbbbbbbbbbbo",
});
const HEAD_YAWN = face({
  5: "obbbeebbbeebo",
  6: "obbbbbbbbbbbo",
  7: "obbbbbeeebbbo",
  8: "obbppbeeebppo",
});
const HEAD_YAWN_WIDE = face({
  4: "obbbeebbbeebo",
  6: "obbbbbeeebbbo",
  7: "obbbbeeeeebbo",
  8: "obbppeaaaeppo",
  9: ".obbbbeeebbo.",
});
const HEAD_YAWN_SMALL = face({
  6: "obbbeebbbeebo",
  7: "obbbbbbbbbbbo",
  8: "obbppbbebbppo",
});

// Rear up, chest down, paws out in front.
const STRETCH = [
  "..oooooo............",
  ".obbbbbboo..........",
  "obbbbbbbbboo........",
  "obbbbbbbbbbboo......",
  "obbbbbbbbbbbbboo....",
  "obbbbsbbbbbbbbbboo..",
  "obbbosssbbbbbbbbbbo.",
  "obbo.oosssbbbbbbbbbo",
  "obbo...ooosssbbbbbbo",
  ".oo.......ooooooooo.",
];
const PAWS_OUT = ["ooooooo.", "bbbbbbbo", "ooooooo."];
// Poses taken from other cats, redrawn at this one's size and with its head: the run from oneko.gif (public domain: Kenji Gotoh, Masayuki Koba, Tatsuya Kato) and the Pet Cats Pack by LuizMelo (CC0), the stalk from the latter, the scratch from guscatalano/PixelPet (MIT, Gus Catalano), sitting on an edge from Mochi of KJTang/DesktopPet (MIT, desktoppet contributors).
const RUN_LONG = [
  "ooo.......................",
  "obboo.....................",
  ".obbboo...................",
  "..oobbbo..................",
  "....obbboooooooo..........",
  "....obbbbbbbbbbbooooo.....",
  "....obbbbbbbbbbbbbbbbo....",
  "...obbbbbbbbbbbbbbbbbbo...",
  "..obbbbbbbbbbbbbbbbbbbo...",
  ".obbbbobbssssssbbbbbbbbo..",
  "obbboooooooooooooobbbbbbo.",
  "obbo..............oobbbbbo",
  ".oo.................oobbbo",
  "......................ooo.",
];
const RUN_LAND = [
  "oooo........................",
  "obbboo..ooooo...............",
  ".oobbboobbbbboo.............",
  "...oobbbbbbbbbbooo..........",
  ".....obbbbbbbbbbbbo.........",
  ".....obbbbbbbbbbbbbo........",
  ".....obbbobbbbbbbbbbo.......",
  "......obbbobssssbbbbbo......",
  "......obbbbooooooobbbbo.....",
  ".......obbbbo....oobbbbo....",
  ".......obbboo......obbbbo...",
  "........ooo.........oooo....",
];
const RUN_ROUND = [
  "........ooooooo.............",
  "......oobbbbbbboo...........",
  ".....obbbbbbbbbbboo.........",
  "oo..obbbbbbbbbbbbbbo........",
  "obooobbbbobbbbbbbbbo........",
  ".obbbbbbobbbbbbbbbbo........",
  "..oooobbobbbbbbobbbo........",
  ".....obbbobssssobbo.........",
  "......obbbooooobbbo.........",
  ".......obbbbooobbo..........",
  "........oobbbobbbo..........",
  "..........ooooooo...........",
];
const RUN_PUSH = [
  "oo..........oooooo..........",
  "obo.......oobbbbbbo.........",
  ".obooooooobbbbbbbbbo........",
  "..obbbbbbbbbbbbbbbbbo.......",
  "...ooobbbbbbbbbbbbbbo.......",
  ".....obbbbbbbbbbbbbbo.......",
  "....obbbobbbbbbbbobbo.......",
  "...obbbobbssssobbbobbo......",
  "..obbbooooooooooobbbbo......",
  ".obbbo...........oobbo......",
  "obbbo..............oo.......",
  ".ooo........................",
];

const BLANK = "obbbbbbbbbbbo";
// Seen from the side, the near hind leg swung up behind the head: over it, the paw would not be seen.
const SCRATCH = [
  ".........oooooooo..",
  ".......oobbbbbbbbo.",
  ".....oobbbbbbbbbbo.",
  "....obbbbbbbbbbbbo.",
  "...obbbbbbbbbbbbbo.",
  "...obbbbbbbbbobbbo.",
  "ooobbbbbbbbbbobobbo",
  "obbbbbbbbbbbbobobbo",
  "obbbbssssssbbobobbo",
  ".oooooooooooooooooo",
];
const HIND_LOW = [
  "....oooo",
  "..oobbbo",
  ".obbbbbo",
  ".obbooo.",
  "obbbo...",
  "obbbo...",
  "obbbbo..",
  ".obbbbo.",
];
const HIND_HIGH = [
  ".....ooo",
  "....obbo",
  "...obbbo",
  "..obbbo.",
  ".obbbo..",
  ".obbo...",
  "obbbo...",
  "obbbo...",
  "obbbo...",
  "obbbbo..",
  ".obbbbo.",
];

// Low to the ground, belly down, ears back.
const HEAD_LOW = [
  "ooo.......ooo",
  "oaaoooooooaao",
  ".obbbbbbbbbo.",
  "obbbbbbbbbbbo",
  "obbbbebbbebbo",
  "obbbbebbbebbo",
  "obbbbebbbebbo",
  "obbppbbabbppo",
  ".obbbbbbbbbo.",
  "..ooooooooo..",
];
const CREEP_A = [
  "...ooooo....ooo.....",
  ".oobbbbbooooobbboo..",
  "obbbbbbbbbbbbbbbbbo.",
  "obbbbobbbbbbbbbbbbbo",
  "obbbobbbbbbbbbbobbbo",
  "obbbobbsssssssobbboo",
  ".obbbooooooooooobbbo",
  "..oooo.........oooo.",
];
const CREEP_B = [
  "....oooo...oooo.....",
  ".ooobbbboooobbbboo..",
  "obbbbbbbbbbbbbbbbbo.",
  "obbbobbbbbbbbbbbbbbo",
  "obbobbbbbbbbbbobbbbo",
  "obbobbbssssssobbboo.",
  "obbbooooooooobbbo...",
  ".oooo.......oooo....",
];
// The same with its rear up, about to spring.
const READY = [
  "...oooo.............",
  ".oobbbboo..ooo......",
  "obbbbbbbbooobbboo...",
  "obbbbbbbbbbbbbbbbo..",
  "obbbbobbbbbbbbbbbbo.",
  "obbbobbbbbbbbbbbbbbo",
  "obbbobbssssssssobbbo",
  ".obbbooooooooooobbbo",
  "..oooo.........oooo.",
];
// Over the edge it stands on, looking down.
const HEAD_DOWN = face({
  5: BLANK,
  6: BLANK,
  7: "obbbbebbbebbo",
  8: "obbppebabeppo",
});
const TAIL_LOW_A = [
  "oo.....",
  "obo....",
  ".obooooo",
  "..obbbbb",
  "...ooooo",
].map((r) => r.padEnd(8, "."));
const TAIL_LOW_B = ["........", "........", ".ooooooo", "obbbbbbb", ".ooooooo"];

// Sitting on the edge of a card, seen from the front: the front paws on it, the hind legs over it, kicking in turn.
const HEAD_FRONT = face({
  6: "obbbebbbebbbo",
  7: "obbbebbbebbbo",
  8: "obppbbabbppbo",
});
const HEAD_FRONT_SHUT = face({
  6: BLANK,
  7: "obbeebbbeebbo",
  8: "obppbbabbppbo",
});
const FRONT_PAWS = [
  ".obbbbbbbbbo.",
  ".obbbbobbbbo.",
  "obbbbbobbbbbo",
  "obbbbbobbbbbo",
  "obbbbbobbbbbo",
  ".ooooo.ooooo.",
];
const LEG_OVER = ["obbbo", "obbbo", "obbbo", "obbbo", "obsbo", ".ooo."];
const KICK_HALF = [
  "...obbbo",
  "..obbbbo",
  ".obpbpbo",
  ".obbbbbo",
  ".obpppbo",
  "..obpbo.",
  "...ooo..",
];
const KICK = [
  "..ooo.obbb",
  ".obpbobbbo",
  "obpbbbbbbo",
  "obbppbbbo.",
  "obpbbbboo.",
  ".obpbbo...",
  "..oooo....",
];
const mirror = (rows: Rows): Rows => rows.map((r) => [...r].reverse().join(""));
const TAIL_OVER = [
  [
    "...ooo",
    ".oobbb",
    "obbbbb",
    "obboo.",
    "obbo..",
    "obbo..",
    "obbo..",
    ".obbo.",
    ".obbo.",
    "..obbo",
    "...oo.",
  ],
  [
    "...ooo",
    ".oobbb",
    "obbbbb",
    "obboo.",
    "obbo..",
    "obbo..",
    "obbo..",
    "obbo..",
    "obbo..",
    "obbo..",
    ".oo...",
  ],
  [
    "....ooooo",
    "..oobbbbb",
    ".obbbbbbb",
    ".obbooooo",
    "obbo.....",
    "obbo.....",
    "obbo.....",
    "obbo.....",
    "obbo.....",
    ".oo......",
  ],
];
/** Tail 0 to 2; the left and right leg, from hanging to up. */
const perch = (
  head: Rows,
  sway: number,
  tail: number,
  left: number,
  right: number,
) =>
  frame(
    [TAIL_OVER[tail], [5, 5, 2][tail], [-7, -7, -6][tail]],
    [[LEG_OVER, KICK_HALF, KICK][left], [12, 10, 8][left], [-6, -6, -5][left]],
    [
      mirror([LEG_OVER, KICK_HALF, KICK][right]),
      [18, 17, 18][right],
      [-6, -6, -5][right],
    ],
    [FRONT_PAWS, 11, 0],
    [head, 11 + sway, 5],
  );

/** Drawn when asked for: most pages have no cat. */
function frame(...parts: Part[]) {
  return (): Rows => {
    const grid = Array.from({ length: H + BELOW }, () =>
      Array<string>(W).fill("."),
    );
    for (const [part, x, up] of parts) {
      // `up`: rows between the part's last row and the ground.
      const top = H - part.length - up;
      part.forEach((row, j) => {
        [...row].forEach((c, i) => {
          if (c !== "." && grid[top + j]?.[x + i]) grid[top + j][x + i] = c;
        });
      });
    }
    return grid.map((r) => r.join(""));
  };
}

const walking = (legs: Part[], bob: number, tail: Rows) =>
  frame(
    [tail, 3, 8 + bob],
    ...legs,
    [BODY, 6, 3 + bob],
    ...legs.filter(([p]) => p === LEG),
    [HEAD, 14, 6 + bob],
  );
const sit = (head: Rows, tail: Rows) =>
  frame([tail, 3, 0], [SIT, 8, 0], [head, 9, 6]);
const doze = (up: number) =>
  frame(
    [CURL.toSpliced(4, 0, ...Array(up).fill(CURL[4])), 3, 0],
    [CURL_TAIL, 5, 0],
    [HEAD_SLEEP, 14, 0],
  );

export const FRAMES = {
  walk1: walking(
    [
      [LEG_FAR, 10, 0],
      [LEG_FAR, 15, 0],
      [LEG, 6, 0],
      [LEG, 18, 0],
    ],
    0,
    TAIL_A,
  ),
  walk2: walking(
    [
      [LEG_UP, 7, 2],
      [LEG_UP, 17, 2],
      [LEG, 8, 0],
      [LEG, 16, 0],
    ],
    1,
    TAIL_A,
  ),
  walk3: walking(
    [
      [LEG_FAR, 6, 0],
      [LEG_FAR, 18, 0],
      [LEG, 10, 0],
      [LEG, 15, 0],
    ],
    0,
    TAIL_B,
  ),
  walk4: walking(
    [
      [LEG_FAR, 8, 0],
      [LEG_FAR, 16, 0],
      [LEG, 7, 1],
      [LEG, 17, 1],
    ],
    1,
    TAIL_B,
  ),
  sit1: sit(HEAD, SIT_TAIL_A),
  sit2: sit(HEAD, SIT_TAIL_B),
  blink: sit(HEAD_SLEEP, SIT_TAIL_A),
  happy: sit(HEAD_HAPPY, SIT_TAIL_B),
  lick1: frame(
    [SIT_TAIL_A, 3, 0],
    [SIT, 8, 0],
    [HEAD_SLEEP, 9, 5],
    [PAW, 18, 1],
    [TONGUE, 17, 5],
  ),
  lick2: frame(
    [SIT_TAIL_A, 3, 0],
    [SIT, 8, 0],
    [HEAD_SLEEP, 9, 6],
    [PAW, 18, 2],
  ),
  sleep1: doze(0),
  sleep2: doze(1),
  crouch: frame(
    [TAIL_BACK, 0, 3],
    [LEG, 7, 0],
    [LEG, 17, 0],
    [BODY, 6, 1],
    [HEAD, 14, 2],
  ),
  up: frame(
    [TAIL_BACK, 0, 3],
    [LEG_BACK, 4, 1],
    [LEG_FRONT, 20, 5],
    [LEAP, 6, 4],
    [HEAD, 14, 8],
  ),
  down: frame(
    [LEG_BACK, 4, 6],
    [LEAP, 6, 5],
    [TAIL_HIGH, 7, 10],
    [LEG_FRONT, 19, 1],
    [HEAD_WIDE, 14, 4],
  ),
  float1: frame(
    [UMBRELLA, 4, 24],
    [POLE, 16, 14],
    [ARM, 7, 11],
    [mirror(ARM), 22, 11],
    [HANG, 10, 0],
    [HEAD, 10, 7],
  ),
  float2: frame(
    [UMBRELLA, 4, 24],
    [POLE, 16, 14],
    [ARM, 7, 11],
    [mirror(ARM), 22, 11],
    [HANG.with(5, "..obooobbbo..").with(6, "...oo..obbo.."), 10, 0],
    [HEAD_SLEEP, 10, 7],
  ),
  look1: frame([SIT_TAIL_A, 3, 0], [SIT, 8, 0], [HEAD_BACK, 8, 6]),
  look2: sit(HEAD_UP, SIT_TAIL_B),
  yawn1: sit(HEAD_YAWN_SMALL, SIT_TAIL_A),
  yawn2: sit(HEAD_YAWN, SIT_TAIL_A),
  yawn3: frame([SIT_TAIL_A, 3, 0], [SIT, 8, 0], [HEAD_YAWN_WIDE, 9, 7]),
  stretch1: frame(
    [TAIL_HIGH, 3, 9],
    [STRETCH, 2, 0],
    [PAWS_OUT, 20, 0],
    [HEAD_SLEEP, 13, 2],
  ),
  stretch2: frame(
    [TAIL_HIGH, 2, 9],
    [STRETCH, 2, 0],
    [PAWS_OUT, 21, 0],
    [HEAD_HAPPY, 13, 1],
  ),
  scratch1: frame(
    [SIT_TAIL_A, 1, 0],
    [SCRATCH, 5, 0],
    [HEAD_SLEEP, 15, 6],
    [HIND_LOW, 10, 7],
  ),
  scratch2: frame(
    [SIT_TAIL_A, 1, 0],
    [SCRATCH, 5, 0],
    [HEAD_SLEEP, 14, 5],
    [HIND_HIGH, 9, 7],
  ),
  perch1: perch(HEAD_FRONT, 0, 0, 0, 0),
  perch2: perch(HEAD_FRONT, 0, 0, 1, 0),
  perch3: perch(HEAD_FRONT, 1, 2, 2, 0),
  perch4: perch(HEAD_FRONT_SHUT, 0, 1, 1, 0),
  perch5: perch(HEAD_FRONT, 0, 0, 0, 1),
  perch6: perch(HEAD_FRONT, -1, 1, 0, 2),
  creep1: frame([TAIL_LOW_A, 0, 1], [CREEP_A, 6, 0], [HEAD_LOW, 18, 1]),
  creep2: frame([TAIL_LOW_B, 0, 1], [CREEP_B, 6, 0], [HEAD_LOW, 18, 1]),
  ready1: frame([TAIL_LOW_A, 0, 3], [READY, 5, 0], [HEAD_LOW, 18, 0]),
  ready2: frame([TAIL_LOW_B, 1, 3], [READY, 6, 0], [HEAD_LOW, 18, 0]),
  peek1: frame([TAIL_HIGH, 4, 7], [READY, 5, 0], [HEAD_DOWN, 18, -3]),
  peek2: frame([TAIL_HIGH, 3, 7], [READY, 5, 0], [HEAD_DOWN, 19, -5]),
  run1: frame([RUN_LONG, 0, 2], [HEAD, 18, 7]),
  run2: frame([RUN_LAND, 0, 0], [HEAD, 18, 4]),
  run3: frame([RUN_ROUND, 1, 0], [HEAD, 18, 4]),
  run4: frame([RUN_PUSH, 0, 0], [HEAD, 18, 7]),
};

export type FrameName = keyof typeof FRAMES;

const many = (names: FrameName[], n: number) =>
  Array.from({ length: n }, () => names).flat();

/** What it can be seen doing: the frames in turn, over and over, and how long each is shown, ms. */
export const ACTS = {
  sit: [
    [
      ...many(["sit1"], 9),
      ...many(["sit2"], 2),
      "sit1",
      ...many(["sit2"], 2),
      ...many(["sit1"], 8),
      "blink",
      ...many(["sit1"], 12),
      "blink",
    ],
    220,
  ],
  walk: [["walk1", "walk2", "walk3", "walk4"], 130],
  // Its feet keep up with how fast it goes, see GAITS in pet-life.ts.
  trot: [["walk1", "walk2", "walk3", "walk4"], 65],
  lope: [["run1", "run2", "run3", "run4"], 120],
  crouch: [["crouch"], 1000],
  up: [["up"], 1000],
  down: [["down"], 1000],
  float: [["float1", "float1", "float2", "float2"], 350],
  happy: [["happy", "happy", "happy", "sit1"], 400],
  // Once over its paw.
  lick: [
    ["sit1", "sit1", ...many(["lick1", "lick2"], 4), "sit1", "blink", "sit1"],
    220,
  ],
  nap: [["sleep1", "sleep2"], 1100],
  // Held for as long as it looks there.
  lookBack: [["look1"], 1000],
  lookUp: [["look2"], 1000],
  blink: [["blink"], 1000],
  peek: [["peek1", "peek2", "peek2", "peek2", "peek1", "peek2", "peek2"], 170],
  yawn: [
    [
      "sit1",
      "sit1",
      "yawn1",
      "yawn2",
      "yawn3",
      "yawn3",
      "yawn3",
      "yawn3",
      "yawn2",
      "yawn1",
      "blink",
      "sit1",
    ],
    170,
  ],
  stretch: [
    [
      "crouch",
      "stretch1",
      "stretch1",
      "stretch2",
      "stretch2",
      "stretch2",
      "stretch1",
      "crouch",
    ],
    260,
  ],
  scratch: [
    [
      "sit1",
      "sit1",
      "sit1",
      ...many(["scratch1", "scratch2"], 8),
      "scratch1",
      "scratch1",
      "scratch1",
      "sit1",
      "blink",
      "sit1",
    ],
    75,
  ],
  perch: [
    [
      "perch1",
      "perch2",
      "perch3",
      "perch4",
      "perch1",
      "perch5",
      "perch6",
      "perch5",
    ],
    180,
  ],
  creep: [["creep1", "creep2"], 260],
  ready: [
    [
      "ready1",
      "ready1",
      "ready1",
      "ready2",
      "ready1",
      "ready2",
      "ready1",
      "ready2",
      "ready1",
    ],
    90,
  ],
  run: [["run1", "run2", "run3", "run4"], 75],
} satisfies Record<string, [FrameName[], number]>;
export type Act = keyof typeof ACTS;

export const HEART = [
  ".kk.kk.",
  "kuukuuk",
  "kuvuuuk",
  "kuuuuuk",
  ".kuuuk.",
  "..kuk..",
  "...k...",
];
export const ZED = ["kkkk", "..k.", ".k..", "kkkk"];

/** Of each, the back goes behind the cat, and the front over its feet. Both are BED_W wide; the cat sits BED_SEAT rows up, where the back begins. */
export const BED_W = 34;
export const BED_SEAT = 4;
export const BEDS: Record<BedLook, { back: Rows; front: Rows }> = {
  basket: {
    back: [
      "....kkkkkkkkkkkkkkkkkkkkkkkkkk....",
      "..kkuuuuuuuuuuuuuuuuuuuuuuuuuukk..",
      ".kuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuk.",
      "kuuuvvvvvvvvvvvvvvvvvvvvvvvvvvuuuk",
      "kuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvuuk",
      "kuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvuuk",
      "kuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvuuk",
      "kuuvvvvvvvvvvvvvvvvvvvvvvvvvvvvuuk",
    ],
    front: [
      ".kk............................kk.",
      "kuukk........................kkuuk",
      "kuuuukkkkkkkkkkkkkkkkkkkkkkkkuuuuk",
      "kuuuuuuuuuuuuuvvuuvvuuuuuuuuuuuuuk",
      "kuuuuuuuuuuuuuvvvvvvuuuuuuuuuuuuuk",
      "kuuuuuuuuuuuuuuvvvvuuuuuuuuuuuuuuk",
      ".kuuuuuuuuuuuuuuvvuuuuuuuuuuuuuuk.",
      "..kkkkkkkkkkkkkkkkkkkkkkkkkkkkkk..",
    ],
  },
  box: {
    back: [
      ".....kkkkkkkkkkkkkkkkkkkkkkkk.....",
      "....kvvvvvvvvvvvvvvvvvvvvvvvvk....",
      "....kvvvvvvvvvvvvvvvvvvvvvvvvk....",
      "....kvvvvvvvvvvvvvvvvvvvvvvvvk....",
      "....kvvvvvvvvvvvvvvvvvvvvvvvvk....",
      "....kvvvvvvvvvvvvvvvvvvvvvvvvk....",
      "....kvvvvvvvvvvvvvvvvvvvvvvvvk....",
    ],
    front: [
      "....kkkkkkkkkkkkkkkkkkkkkkkkkk....",
      "..kkkuuuuuuuuuuuuuuuuuuuuuuuukkk..",
      ".kuukuuuuuuuuuvvvvvvuuuuuuuuukuuk.",
      "kuukkuuuuuuuuuvvvvvvuuuuuuuuukkuuk",
      "kkk.kuuuuuuuuuuuuuuuuuuuuuuuuk.kkk",
      "....kkkkkkkkkkkkkkkkkkkkkkkkkk....",
    ],
  },
  cushion: {
    back: [
      "...kkkkkkkkkkkkkkkkkkkkkkkkkkkk...",
      ".kkuuuuuuuuuuuuuuuuuuuuuuuuuuuukk.",
      "kuuuvvvvvvvvvvvvvvvvvvvvvvvvvvuuuk",
      "kuuuuvvvvvvvvvvvvvvvvvvvvvvvvuuuuk",
    ],
    front: [
      "kuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuuk",
      "kuuuuuvvuuuuuuuvvuuuuuuuvvuuuuuuuk",
      ".kkuuuuuuuuuuuuuuuuuuuuuuuuuuuukk.",
      "...kkkkkkkkkkkkkkkkkkkkkkkkkkkk...",
    ],
  },
};

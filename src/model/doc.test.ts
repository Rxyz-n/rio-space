import { describe, expect, it } from "vitest";

import {
  BUILT_IN,
  DARK,
  DEFAULT_BEVEL,
  DEFAULT_BORDER,
  DEFAULT_DATA,
  DEFAULT_EFFECT,
  DEFAULT_FRAME,
  DEFAULT_PALETTE,
  DEFAULT_SIZE,
  DEFAULT_STYLE,
  LIGHT,
  MAX_BORDERS,
  MAX_EFFECT_SPEED,
  MAX_FILLS,
  MAX_HOLD,
  MAX_MARQUEE_SPEED,
  MAX_OUTLINE,
  MAX_SHADOWS,
  MAX_STOPS,
  newPicture,
  solid,
} from "./constants";
import { imageIds, lookImageIds, parseDoc, shownFrames, toSaved } from "./doc";
import { blankPage, createCard } from "./templates";
import type { CardData, CardOf, CardType, Doc } from "./types";

/** A page with one card of every type. */
const fullPage = (): Doc => ({
  ...blankPage(),
  cards: (Object.keys(DEFAULT_SIZE) as CardType[]).map((type, i) =>
    createCard(type, { x: i * 20, y: 0, ...DEFAULT_SIZE[type] }),
  ),
});

describe("parseDoc", () => {
  it("keeps a valid layout unchanged", () => {
    const doc = fullPage();
    doc.cards[0] = {
      ...doc.cards[0],
      x: -30.5,
      y: 12,
      w: 300,
      h: 200,
    };
    doc.frame = {
      ...doc.frame,
      fills: [
        ...doc.frame.fills,
        {
          type: "gradient",
          shape: "radial",
          angle: 90,
          stops: [
            { color: "#112233", opacity: 30, at: 80 },
            { color: "#445566", opacity: 100, at: 10 },
            { color: "#778899", opacity: 0, at: 45 },
          ],
          opacity: 40,
          visible: false,
        },
        {
          type: "image",
          image: "abc-123",
          fit: "tile",
          x: 0,
          y: 80,
          blur: 12,
          scale: 150,
          contrast: 60,
          opacity: 70,
          visible: true,
        },
        {
          type: "pattern",
          pattern: "grain",
          color: "#abcdef",
          scale: 40,
          opacity: 30,
          visible: true,
        },
      ],
    };
    expect(parseDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  it.each([
    null,
    undefined,
    1,
    "x",
    [],
    {},
    { version: 1, widgets: [] },
    { version: 5 },
    { version: 4, cards: [] },
  ])("rejects %j", (v) => expect(parseDoc(v)).toBeNull());

  it("falls back to defaults when everything is missing", () => {
    const doc = parseDoc({ version: 5, cards: [{ type: "clock" }] })!;
    expect(doc.frame).toEqual(DEFAULT_FRAME);
    expect(doc.cards[0].style).toEqual(DEFAULT_STYLE);
    expect(doc.palette).toEqual(DEFAULT_PALETTE);
  });

  it("repairs broken values instead of crashing", () => {
    const doc = parseDoc({
      version: 5,
      frame: {
        padding: [5, -1, "x"],
        gapX: NaN,
        fills: [
          null,
          { type: "nope" },
          { type: "color", color: "red", opacity: 900 },
        ],
      },
      cards: [
        {
          type: "clock",
          id: "a",
          x: -5,
          y: 1e9,
          w: 0,
          h: NaN,
          style: {
            border: 7,
            radius: "x",
            cuts: [
              { type: "corner", corner: "middle", size: -4 },
              { type: "notch", side: "top", at: 150, width: 52 },
              { type: "hole" },
              null,
            ],
            text: { align: "weird", size: -1, lineHeight: 900 },
          },
        },
        { type: "note", id: "a", data: { text: 5 } },
        { type: "constructor" },
        { type: "nope" },
        null,
      ],
    })!;
    expect(doc.frame).toMatchObject({
      padding: [5, 0, 12, 12],
      gapX: 12,
    });
    expect(doc.frame.fills).toEqual([
      { type: "color", color: DARK, opacity: 100, visible: true },
    ]);
    expect(doc.cards).toHaveLength(2);
    expect(doc.cards[0]).toMatchObject({ x: -5, y: 20000, w: 24, h: 252 });
    expect(doc.cards[0].style.borders).toEqual([]);
    expect(doc.cards[0].style.cuts).toEqual([
      { type: "corner", corner: "topLeft", size: 0 },
      { type: "notch", side: "top", at: 100, width: 52, depth: 6 },
    ]);
    expect(doc.cards[0].style.text).toMatchObject({
      align: "start",
      size: 10,
      lineHeight: 300,
    });
    expect(new Set(doc.cards.map((c) => c.id)).size).toBe(2);
    expect(doc.cards[1].data).toEqual({ html: "" });
  });

  it("keeps empty cards, without leftover content", () => {
    const doc = parseDoc({
      version: 5,
      cards: [{ type: "empty", id: "a", data: { text: "old" } }],
    })!;
    expect(doc.cards[0]).toMatchObject({ type: "empty", id: "a" });
    expect(doc.cards[0].data).toEqual({});
  });

  const cpuRams = (...data: object[]) =>
    parseDoc({
      version: 5,
      cards: data.map((d) => ({ type: "cpu-ram", data: d })),
    })!.cards.map((c) => (c as CardOf<"cpu-ram">).data);

  it("cpu-ram: keeps a known look, and stays a graph without one", () => {
    expect(cpuRams({}, { look: "cores" }, { look: "bars" })).toEqual([
      { look: "graph" },
      { look: "cores" },
      { look: "graph" },
    ]);
  });

  it("battery: keeps a known look, and is a cell without one", () => {
    const looks = parseDoc({
      version: 5,
      cards: [{}, { look: "hp" }, { look: "water" }].map((data) => ({
        type: "battery",
        data,
      })),
    })!.cards.map((c) => (c as CardOf<"battery">).data);
    expect(looks).toEqual([{ look: "cell" }, { look: "hp" }, { look: "cell" }]);
  });

  it("search box: keeps the icon and the placeholder, repairs the rest", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        { icon: "", logo: "bing", image: "", placeholder: "Hi" },
        { icon: "bing", logo: "", image: "", placeholder: 5 },
        { icon: "", logo: "", image: "i-1", placeholder: "" },
        { icon: 5, logo: "nobody", image: "../x", glyph: 5, placeholder: "" },
        { glyph: "gamepad" },
      ].map((data) => ({ type: "search", data })),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { ...DEFAULT_DATA.search, logo: "bing", placeholder: "Hi" },
      { ...DEFAULT_DATA.search, icon: "bing" },
      { ...DEFAULT_DATA.search, image: "i-1" },
      DEFAULT_DATA.search,
      { ...DEFAULT_DATA.search, glyph: "gamepad" },
    ]);
    expect(imageIds(doc)).toEqual(["i-1"]);
  });

  it("marquee: repairs phrases, and has the default ones without", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        { speed: 9999, slant: "sideways" },
        {
          separator: "",
          phrases: [
            { id: "p-1", text: "Hi", color: "#eceef2", outline: 2 },
            { text: 5, color: "red", outline: -3, outlineColor: "#111215" },
          ],
        },
      ].map((data) => ({ type: "marquee", data })),
    })!;
    const [lines, repaired] = doc.cards.map((c) =>
      c.type === "marquee" ? c.data : null,
    );
    expect(lines!.phrases).toEqual(DEFAULT_DATA.marquee.phrases);
    expect(lines!.speed).toBe(MAX_MARQUEE_SPEED);
    expect(lines!.slant).toBe("flat");
    expect(lines!.separator).toBe("／");
    expect(repaired!.separator).toBe("");
    expect(repaired!.phrases).toEqual([
      { id: "p-1", text: "Hi", color: "#eceef2", outline: 2, outlineColor: "" },
      {
        id: expect.any(String),
        text: "",
        color: "",
        outline: 0,
        outlineColor: "#111215",
      },
    ]);
  });

  it("led-board: repairs its numbers and choices, and drops outlines", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        { speed: 0, hold: 999, effect: "blink", direction: "up" },
        {
          effect: "open",
          hold: 5,
          phrases: [
            { id: "p-1", text: "GG", outline: 3, outlineColor: "#111215" },
          ],
        },
      ].map((data) => ({ type: "led-board", data })),
    })!;
    const [fixed, kept] = doc.cards.map((c) =>
      c.type === "led-board" ? c.data : null,
    );
    expect(fixed).toEqual({
      ...DEFAULT_DATA["led-board"],
      speed: 1,
      hold: MAX_HOLD,
    });
    expect(kept!.effect).toBe("open");
    expect(kept!.hold).toBe(5);
    expect(kept!.phrases).toEqual([
      { id: "p-1", text: "GG", color: "", outline: 0, outlineColor: "" },
    ]);
  });

  it("sticker: keeps a known file, an image and colors of a file, repairs the rest", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          file: "cat-ears",
          image: "i-1",
          rotate: -30,
          colors: { "#fff7f9": "#112233", "#e4b1c5": "#11223380" },
        },
        {
          file: "../cat-ears",
          image: "../x",
          rotate: 999,
          colors: { "#FFF7F9": "#112233", red: "#112233", "#e4b1c5": "red" },
        },
        { colors: [] },
      ].map((data) => ({ type: "sticker", data })),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      {
        file: "cat-ears",
        image: "i-1",
        rotate: -30,
        colors: { "#fff7f9": "#112233", "#e4b1c5": "#11223380" },
        lock: null,
      },
      { ...DEFAULT_DATA.sticker, rotate: 180 },
      DEFAULT_DATA.sticker,
    ]);
    expect(imageIds(doc)).toEqual(["i-1"]);
  });

  it("sticker: stays stuck to a card that is there, on it; comes unstuck from one that isn't", () => {
    const sticker = (lock: unknown) => ({
      type: "sticker",
      x: 0,
      y: 0,
      w: 80,
      h: 60,
      data: { lock },
    });
    const doc = parseDoc({
      version: 5,
      cards: [
        { id: "card-1", type: "clock", x: 100, y: 100, w: 300, h: 200 },
        sticker({ card: "card-1", ax: 1, ay: 0.3, dx: -10, dy: 5 }),
        sticker({ card: "gone-1", ax: 0, ay: 0, dx: 0, dy: 0 }),
      ],
    })!;
    const [, stuck, lone] = doc.cards;
    // A point that isn't one of the nine becomes the corner.
    expect(stuck).toMatchObject({
      x: 350,
      y: 75,
      data: { lock: { card: "card-1", ax: 1, ay: 0, dx: -10, dy: 5 } },
    });
    expect(lone).toMatchObject({ x: 0, data: { lock: null } });
  });

  it("group: keeps cards in a Group that is there, takes out the others", () => {
    const inside = (type: string, group: unknown) => ({ type, group, x: 5 });
    const { cards } = parseDoc({
      version: 5,
      cards: [
        { id: "group-1", type: "group", x: 100 },
        inside("clock", "group-1"),
        inside("sticker", "group-1"),
        inside("clock", "gone-1"),
        inside("clock", 7),
      ],
    })!;
    expect(cards.map((c) => [c.group, c.x])).toEqual([
      [null, 100],
      ["group-1", 5],
      [null, 105],
      [null, 5],
      [null, 5],
    ]);
  });

  it("text colors: keeps Auto and valid ones, repairs broken ones", () => {
    const read = (text: object) =>
      parseDoc({ version: 5, cards: [{ type: "clock", style: { text } }] })!
        .cards[0].style.text;
    expect(read({ color: "", secondary: "", accent: "" })).toMatchObject({
      color: "",
      secondary: "",
      accent: "",
    });
    const own = { color: "#112233", secondary: "#445566", accent: "#3ddc97" };
    expect(read(own)).toMatchObject(own);
    // See-through: with two alpha digits.
    const seeThrough = { color: "#112233b3", outlineColor: "#11121500" };
    expect(read(seeThrough)).toMatchObject(seeThrough);
    expect(read({ color: "#1122334" }).color).toBe(DEFAULT_STYLE.text.color);
    expect(
      read({ color: "red", secondary: "red", accent: "red" }),
    ).toMatchObject({
      color: DEFAULT_STYLE.text.color,
      secondary: "",
      accent: DEFAULT_STYLE.text.accent,
    });
  });

  it("palette: the default one when missing, repairs broken colors", () => {
    expect(parseDoc({ version: 5, cards: [] })!.palette).toEqual(
      DEFAULT_PALETTE,
    );
    const palette = {
      ...DEFAULT_PALETTE,
      accent: "#e5243b",
      secondary: "#a0a4ae",
    };
    expect(parseDoc({ version: 5, palette, cards: [] })!.palette).toEqual(
      palette,
    );
    expect(
      parseDoc({
        version: 5,
        palette: { text: "red", secondary: 3 },
        cards: [],
      })!.palette,
    ).toEqual(DEFAULT_PALETTE);
  });

  it("solid fills: Auto only on cards, not on the frame", () => {
    const fills = [{ type: "color", color: "" }];
    const doc = parseDoc({
      version: 5,
      frame: { fills },
      cards: [{ type: "clock", style: { fills } }],
    })!;
    expect(doc.frame.fills).toEqual([solid(DARK)]);
    expect(doc.cards[0].style.fills).toEqual([solid("")]);
  });

  it("effect: none when missing, keeps a valid one, repairs a broken one", () => {
    const read = (effect?: object) =>
      parseDoc({
        version: 5,
        frame: { effect },
        cards: [{ type: "clock", style: { effect } }],
      })!;
    const none = read();
    expect(none.frame.effect).toEqual(DEFAULT_EFFECT);
    expect(none.cards[0].style.effect).toEqual(DEFAULT_EFFECT);
    const valid = {
      type: "sakura",
      color: "#ffd36e",
      amount: "many",
      speed: 250,
      over: true,
    };
    expect(read(valid).frame.effect).toEqual(valid);
    expect(read(valid).cards[0].style.effect).toEqual(valid);
    expect(
      read({
        type: "lava",
        color: "pink",
        amount: 9,
        speed: "fast",
        over: "yes",
      }).frame.effect,
    ).toEqual(DEFAULT_EFFECT);
    expect(read({ type: "snow", speed: 9999 }).frame.effect.speed).toBe(
      MAX_EFFECT_SPEED,
    );
  });

  it("text outline: none when missing, keeps a valid one, repairs a broken one", () => {
    const read = (text: object) =>
      parseDoc({ version: 5, cards: [{ type: "clock", style: { text } }] })!
        .cards[0].style.text;
    expect(read({})).toMatchObject({ outline: 0, outlineColor: DARK });
    expect(read({ outline: 2, outlineColor: "#e5243b" })).toMatchObject({
      outline: 2,
      outlineColor: "#e5243b",
    });
    expect(read({ outline: 999, outlineColor: "red" })).toMatchObject({
      outline: MAX_OUTLINE,
      outlineColor: DARK,
    });
  });

  it("todo: repairs tasks, and drops the ones without a title", () => {
    const good = {
      id: "t1",
      title: "Renew",
      priority: 3,
      due: "2027-01-01",
      done: true,
    };
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          type: "todo",
          data: {
            tasks: [
              good,
              { id: "t2", title: "Reply", priority: 9, due: "soon", done: 1 },
              { title: " " },
              null,
            ],
            filter: "nope",
            showTitle: false,
          },
        },
        { type: "todo", data: { tasks: "x" } },
      ],
    })!;
    expect(doc.cards[0].data).toEqual({
      tasks: [
        good,
        { id: "t2", title: "Reply", priority: 0, due: "", done: false },
      ],
      filter: "all",
      showTitle: false,
    });
    expect(doc.cards[1].data).toEqual({
      tasks: [],
      filter: "all",
      showTitle: true,
    });
  });

  it("progress: repairs items, and drops the ones without a title", () => {
    const good = { id: "p1", title: "Frieren", done: 8, total: 28 };
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          type: "progress",
          data: {
            look: "next",
            items: [
              good,
              { id: "p2", title: "Dandadan", done: 14, total: 12 },
              { id: "p3", title: "One Piece", done: 1135, total: "?" },
              { id: "p4", title: "Persona 5", done: -1.5 },
              { title: " " },
              null,
            ],
            current: "p1",
            showTitle: false,
          },
        },
        {
          type: "progress",
          data: { look: "bars", items: "x", current: 5 },
        },
      ],
    })!;
    expect(doc.cards[0].data).toEqual({
      look: "next",
      items: [
        good,
        { id: "p2", title: "Dandadan", done: 12, total: 12 },
        { id: "p3", title: "One Piece", done: 1135, total: 0 },
        { id: "p4", title: "Persona 5", done: 0, total: 0 },
      ],
      current: "p1",
      showTitle: false,
    });
    expect(doc.cards[1].data).toEqual({
      look: "episodes",
      items: [],
      current: "",
      showTitle: true,
    });
  });

  it("habits: repairs habits and their days, and drops the ones without a title", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          type: "habits",
          data: {
            look: "garden",
            habits: [
              {
                id: "h1",
                title: "Run",
                days: [
                  "2026-12-24",
                  "2026-12-23",
                  "2026-12-24",
                  "2026-02-30",
                  5,
                ],
              },
              { id: "h2", title: "Read", days: "x" },
              { title: " " },
              null,
            ],
            current: "h2",
            showTitle: false,
          },
        },
        { type: "habits", data: { look: "rows", habits: "x", current: 5 } },
      ],
    })!;
    expect(doc.cards[0].data).toEqual({
      look: "garden",
      habits: [
        { id: "h1", title: "Run", days: ["2026-12-23", "2026-12-24"] },
        { id: "h2", title: "Read", days: [] },
      ],
      current: "h2",
      showTitle: false,
    });
    expect(doc.cards[1].data).toEqual({
      look: "chain",
      habits: [],
      current: "",
      showTitle: true,
    });
  });

  it("world clock: drops cities without a name or a known time zone", () => {
    const tokyo = {
      id: "c1",
      name: "Tokyo",
      zone: "Asia/Tokyo",
      lat: 35.7,
      lon: 139.7,
    };
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          look: "map",
          showTitle: false,
          cities: [
            tokyo,
            { ...tokyo, id: "c2", lat: 999, lon: "x" },
            { ...tokyo, zone: "Asia/Nowhere" },
            { ...tokyo, name: " " },
            null,
          ],
        },
        { look: "globe", cities: [] },
        {},
      ].map((data) => ({ type: "world-clock", data })),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      {
        look: "map",
        showTitle: false,
        cities: [tokyo, { ...tokyo, id: "c2", lat: 90, lon: 0 }],
      },
      { ...DEFAULT_DATA["world-clock"], cities: [] },
      DEFAULT_DATA["world-clock"],
    ]);
  });

  it("stamina: repairs games, and doesn't let one start in the future", () => {
    const game = {
      id: "g1",
      game: "star-rail",
      name: "",
      max: 240,
      minutes: 6,
      shape: "blossom",
      amount: 260,
      at: 1_700_000_000_000,
    };
    const own = { ...game, id: "g2", game: "custom", name: "Blue Archive" };
    const before = Date.now();
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          look: "list",
          showTitle: false,
          games: [
            { ...game, name: "Mine" },
            own,
            { id: "g3", game: "genshin", max: 0, amount: -5, at: Infinity },
            { ...own, id: "g4", game: "chess", minutes: 0, at: before * 2 },
          ],
        },
        { look: "flask" },
      ].map((data) => ({ type: "stamina", data })),
    })!;
    const { games } = doc.cards[0].data as CardData["stamina"];
    expect(games.slice(0, 2)).toEqual([{ ...game, name: "Mine" }, own]);
    expect(games[2]).toMatchObject({
      name: "",
      max: 1,
      minutes: 8,
      shape: "crystal",
      amount: 0,
    });
    expect(games[3]).toMatchObject({ game: "custom", minutes: 1 });
    for (const { at } of games.slice(2)) {
      expect(at).toBeGreaterThanOrEqual(before);
      expect(at).toBeLessThanOrEqual(Date.now());
    }
    expect(doc.cards[1].data).toEqual(DEFAULT_DATA.stamina);
  });

  it("music: repairs songs, drops those without a file, and keeps their files", () => {
    const wave = Array(60).fill(20);
    const song = {
      id: "s-1",
      name: "Rain",
      artist: "Mochi",
      length: 95.5,
      cover: "c-1",
      wave,
    };
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          type: "music",
          data: {
            look: "spectrum",
            resume: false,
            background: false,
            songs: [
              song,
              song,
              { id: "s-2", name: " ", length: -4, cover: 5, wave: [1, 2] },
              { name: "No file" },
              null,
            ],
          },
        },
        { type: "music", data: { look: "cassette", songs: "x" } },
      ],
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      {
        look: "spectrum",
        resume: false,
        background: false,
        songs: [
          song,
          {
            id: "s-2",
            name: "Song",
            artist: "",
            length: 1,
            cover: "",
            wave: Array(60).fill(50),
          },
        ],
      },
      { look: "record", songs: [], resume: true, background: true },
    ]);
    expect(imageIds(doc)).toEqual(["s-1", "c-1", "s-2"]);
  });

  it("games: keeps a known look and the title", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        { type: "games", data: { look: "covers", showTitle: false } },
        { type: "games", data: { look: "days" } },
      ],
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { look: "covers", showTitle: false },
      { look: "list", showTitle: true },
    ]);
  });

  it("airing: keeps known choices and filters, in their own order", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          look: "next",
          showTitle: false,
          countries: ["KR", "JP", "JP", "US"],
          formats: [],
          fans: "5k",
        },
        { look: "list", showTitle: "no", countries: "JP", fans: 5000 },
      ].map((data) => ({ type: "airing", data })),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      {
        ...DEFAULT_DATA.airing,
        look: "next",
        showTitle: false,
        countries: ["JP", "KR"],
        formats: [],
        fans: "5k",
      },
      DEFAULT_DATA.airing,
    ]);
  });

  it("focus: keeps lengths between 1 and 99 minutes, and 1 to 9 rounds", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          type: "focus",
          data: { look: "water", work: 50, rest: 0, longRest: 500, rounds: 12 },
        },
        { type: "focus", data: { look: "ring", work: "x", rest: 7.6 } },
      ],
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { look: "water", work: 50, rest: 1, longRest: 99, rounds: 9 },
      { look: "digits", work: 25, rest: 8, longRest: 15, rounds: 4 },
    ]);
  });

  it("pictures: keeps each image once, and lists them among the images in use", () => {
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          type: "pictures",
          style: { fills: [{ type: "image", image: "fill" }] },
          data: {
            look: "grid",
            images: [
              newPicture("a-1"),
              { image: "b-2", fit: "tile", x: 10, y: 900, visible: false },
              { image: "a-1" },
              { image: "b-2" },
              "a-1",
              { image: "../x" },
              5,
            ],
            every: "day",
            shuffle: true,
          },
        },
        { type: "pictures", data: { look: "stack", images: "x", every: 5 } },
      ],
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      {
        look: "grid",
        images: [
          newPicture("a-1"),
          {
            ...newPicture("b-2"),
            fit: "tile",
            x: 10,
            y: 100,
            visible: false,
          },
        ],
        every: "day",
        shuffle: true,
      },
      { look: "full", images: [], every: "tab", shuffle: false },
    ]);
    expect(imageIds(doc)).toEqual(["fill", "a-1", "b-2"]);
    expect(lookImageIds(doc)).toEqual(["fill"]);
  });

  it("countdown: repairs dates", () => {
    const good = { id: "d1", title: "Tết", day: "2027-02-06" };
    const doc = parseDoc({
      version: 5,
      cards: [
        {
          type: "countdown",
          data: {
            look: "list",
            dates: [good, { id: "d2", title: 5, day: "2027-02-30" }],
          },
        },
        { type: "countdown", data: { look: "ring", dates: "x" } },
      ],
    })!;
    expect(doc.cards[0].data).toEqual({
      look: "list",
      dates: [good, { id: "d2", title: "", day: "" }],
    });
    expect(doc.cards[1].data).toEqual({
      ...DEFAULT_DATA.countdown,
      dates: [],
    });
  });

  it("keeps a gap, which is automatic unless it is a number", () => {
    const doc = parseDoc({
      version: 5,
      cards: [0, 30, -5, "30", null, undefined].map((gapY, i) => ({
        type: "clock",
        id: `c${i}`,
        style: { gapX: 20, gapY },
      })),
    })!;
    expect(doc.cards.every((c) => c.style.gapX === 20)).toBe(true);
    expect(doc.cards.map((c) => c.style.gapY)).toEqual([
      0,
      30,
      0,
      null,
      null,
      null,
    ]);
  });

  it("clock: keeps a known face, and falls back to text", () => {
    const doc = parseDoc({
      version: 5,
      cards: ["led", "analog", "sundial", undefined].map((face, i) => ({
        type: "clock",
        id: `c${i}`,
        data: { face, seconds: true },
      })),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual(
      ["led", "analog", "text", "text"].map((face) => ({
        face,
        seconds: true,
        hour12: false,
        showDate: true,
      })),
    );
  });

  it("greeting: keeps a known look, and is a scene without one", () => {
    const doc = parseDoc({
      version: 5,
      cards: ["scene", "text", "disco", undefined].map((look, i) => ({
        type: "greeting",
        id: `g${i}`,
        data: { look, name: "An" },
      })),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual(
      ["scene", "text", "scene", "scene"].map((look) => ({ look, name: "An" })),
    );
  });

  it("shortcut: keeps its looks, and repairs the sites", () => {
    const blank = {
      title: "",
      url: "",
      icon: "",
      logo: "",
      image: "",
      glyph: "",
    };
    const site = { ...blank, id: "s", title: "A", url: "a.com", icon: "🎬" };
    const logo = { ...blank, id: "l", logo: "telegram" };
    const image = { ...blank, id: "i", image: "i-1" };
    const doc = parseDoc({
      version: 5,
      cards: [
        { look: "list", color: "mono", showTitle: false, sites: [site, site] },
        { look: "pile", color: "rainbow", sites: [{ ...site, url: 5 }, null] },
        { sites: [] },
        { sites: [logo, image, { ...logo, logo: "nobody", image: "../x" }] },
      ].map((data, i) => ({ type: "shortcut", id: `l${i}`, data })),
    })!;
    const id = expect.any(String);
    const empty = { ...blank, id };
    const other = { look: "grid", color: "tiles", showTitle: true };
    expect(doc.cards.map((c) => c.data)).toEqual([
      { look: "list", color: "mono", showTitle: false, sites: [site, site] },
      { ...other, sites: [{ ...site, url: "" }, empty] },
      { ...other, sites: [empty] },
      { ...other, sites: [logo, image, { ...logo, logo: "" }] },
    ]);
    expect(imageIds(doc)).toEqual(["i-1"]);
  });

  it("note: keeps formatted text, and is empty without", () => {
    const doc = parseDoc({
      version: 5,
      cards: [{ html: "<b>a</b>" }, { text: "a < b\n\n  c" }].map(
        (data, i) => ({ type: "note", id: `n${i}`, data }),
      ),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { html: "<b>a</b>" },
      { html: "" },
    ]);
  });

  it("keeps each card's label, and gives an empty one to a card without", () => {
    const doc = fullPage();
    const label = { on: true, look: "crest", title: "RIO", tag: "A" } as const;
    doc.cards[0].label = label;
    expect(parseDoc(toSaved(doc))).toEqual(doc);
    // Without any text, it is still there with its look.
    doc.cards[0].label = { ...label, title: "", tag: "" };
    expect(parseDoc(toSaved(doc))).toEqual(doc);
    const read = parseDoc({
      version: 5,
      cards: [
        { type: "note" },
        { type: "note", label: { look: "none", title: 3, tag: "A" } },
      ],
    })!;
    expect(read.cards.map((c) => c.label)).toEqual([
      { on: false, look: "tab", title: "", tag: "" },
      { on: true, look: "tab", title: "", tag: "A" },
    ]);
  });

  it("keeps components and the cards linked to them", () => {
    const doc = fullPage();
    const style = { ...DEFAULT_STYLE, opacity: 40 };
    doc.components = [...BUILT_IN, { id: "c1", name: "Tile", style }];
    doc.cards[0] = { ...doc.cards[0], component: "c1", style };
    expect(parseDoc(JSON.parse(JSON.stringify(doc)))).toEqual(doc);
  });

  it("keeps what a card has on its own, and takes the rest from its component", () => {
    const doc = fullPage();
    const { style } = BUILT_IN[0];
    const own = { ...style, radius: [4, 4, 4, 4] as const, opacity: 50 };
    doc.cards[0] = {
      ...doc.cards[0],
      component: BUILT_IN[0].id,
      style: { ...own, radius: [...own.radius] },
    };
    const saved = JSON.parse(JSON.stringify(toSaved(doc)));
    expect(parseDoc(saved)).toEqual(doc);
    // Copied from an earlier version of the component: not the card's own.
    saved.cards[0].style.blur = 99;
    expect(parseDoc(saved)).toEqual(doc);
    saved.cards[0].own = "radius";
    expect(parseDoc(saved)!.cards[0].style).toEqual(style);
  });

  it("repairs components: the built-in ones missing, bad links, cards out of step", () => {
    expect(parseDoc({ version: 5, cards: [] })!.components).toEqual(BUILT_IN);
    const doc = parseDoc({
      version: 5,
      components: [
        null,
        { id: "bad id" },
        {
          id: "c1",
          name: "  ",
          style: { opacity: 40, fills: [{ type: "image", image: "i1" }] },
        },
        { id: "c1", name: "Twice" },
      ],
      cards: [
        { type: "note", component: "gone", style: { opacity: 90 } },
        { type: "note", component: "c1", style: { opacity: 90, blur: 7 } },
      ],
    })!;
    expect(doc.components).toMatchObject([
      ...BUILT_IN,
      { id: "c1", name: "Component" },
    ]);
    expect(doc.cards[0]).toMatchObject({
      component: null,
      style: { opacity: 90 },
    });
    expect(doc.cards[1].component).toBe("c1");
    expect(doc.cards[1].style).toEqual(doc.components.at(-1)!.style);
    expect(imageIds(doc)).toEqual(["i1", "i1"]);
  });

  it("saves a built-in component only once it was changed, and reads it back in its place", () => {
    const doc = parseDoc({ version: 5, cards: [] })!;
    expect(toSaved(doc).components).toEqual([]);
    doc.components[1] = { ...doc.components[1], name: "Mine" };
    const saved = toSaved(doc);
    expect(saved.components).toEqual([doc.components[1]]);
    expect(parseDoc(saved)).toEqual(doc);
  });

  it("built-in components are valid, so reading a changed one alters nothing else", () => {
    const changed = BUILT_IN.map((c) => ({ ...c, name: `${c.name} 2` }));
    const read = parseDoc({ version: 5, components: changed, cards: [] })!;
    expect(read.components).toEqual(changed);
  });

  it("borders: keeps valid ones, repairs the rest", () => {
    const read = (borders: unknown) =>
      parseDoc({ version: 5, cards: [{ type: "note", style: { borders } }] })!
        .cards[0].style.borders;
    const border = {
      look: "rgb",
      width: 4,
      color: LIGHT,
      stops: [
        { color: "#ff0000", opacity: 100, at: 0 },
        { color: "#112233", opacity: 40, at: 90 },
      ],
      glow: 0,
      side: "left",
      image: "frame-1",
      tint: "#e58aa8",
      ratio: 1.5,
      corner: 20,
      edges: "repeat",
      inset: 40,
      outset: 12,
      visible: true,
    };
    expect(read([border, { ...border, side: "all", visible: false }])).toEqual([
      border,
      { ...border, side: "all", visible: false },
    ]);
    expect(read("x")).toEqual([]);
    expect(read(Array(9).fill(border))).toHaveLength(MAX_BORDERS);
    const { stops, glow, side } = DEFAULT_BORDER;
    expect(
      read([
        {
          ...border,
          look: "bar",
          width: 0,
          stops: [border.stops[0]],
          glow: "x",
          side: "middle",
        },
      ]),
    ).toEqual([{ ...border, look: "solid", width: 1, stops, glow, side }]);
    expect(
      read([
        {
          ...border,
          image: 'x") url(',
          tint: "pink",
          ratio: 0,
          corner: 90,
          edges: "x",
        },
      ]),
    ).toEqual([
      {
        ...border,
        image: "",
        tint: "",
        ratio: 0.01,
        corner: 50,
        edges: "stretch",
      },
    ]);
  });

  it("shadows: keeps valid ones, repairs the rest", () => {
    const read = (shadows: unknown) =>
      parseDoc({ version: 5, cards: [{ type: "note", style: { shadows } }] })!
        .cards[0].style.shadows;
    const inner = {
      type: "inner",
      x: -3,
      y: 4,
      blur: 6,
      color: "#30333c",
      opacity: 50,
      visible: false,
    };
    const bevel = {
      type: "bevel",
      size: 12,
      light: "#ffffff",
      dark: "#30333c",
      visible: true,
    };
    expect(read([inner, bevel])).toEqual([inner, bevel]);
    expect(read("x")).toEqual([]);
    expect(read(Array(9).fill(bevel))).toHaveLength(MAX_SHADOWS);
    expect(
      read([
        { ...inner, type: "glow", opacity: 0, blur: -1 },
        { type: "bevel", size: "x", light: "pink" },
      ]),
    ).toEqual([{ ...inner, type: "drop", opacity: 0, blur: 0 }, DEFAULT_BEVEL]);
  });

  it("keeps the image of a border, even while the border has another look", () => {
    const style = (image: string, look: string) => ({
      style: { fills: [], borders: [{ look, image }] },
    });
    const doc = parseDoc({
      version: 5,
      components: [{ id: "mine", name: "Mine", ...style("b1", "image") }],
      cards: [{ type: "note", ...style("b2", "solid") }],
    })!;
    expect(imageIds(doc).sort()).toEqual(["b1", "b2"]);
    // Neither shows around a card.
    expect(shownFrames(doc)).toEqual([]);
  });

  it("reads the frame's borders like a card's, and waits for their images", () => {
    const border = { look: "image", width: 30, image: "w1", glow: "x" };
    const doc = parseDoc({
      version: 5,
      frame: { borders: [border, { ...border, image: "w2" }] },
      cards: [],
    })!;
    expect(doc.frame.borders[0]).toEqual({
      ...DEFAULT_BORDER,
      look: "image",
      width: 30,
      image: "w1",
    });
    expect(imageIds(doc)).toEqual(["w1", "w2"]);
    expect(shownFrames(doc).map((f) => [f.border.image, f.radius])).toEqual([
      ["w1", null],
      ["w2", null],
    ]);
  });

  it("fill image: bad id, fit or position falls back to a valid value", () => {
    const doc = parseDoc({
      version: 5,
      frame: {
        fills: [
          {
            type: "image",
            image: 'x") url(http://a',
            fit: "zoom",
            x: 900,
            blur: 900,
            scale: 9000,
            contrast: -5,
          },
          { type: "pattern", pattern: "stars", color: "red", scale: 1 },
          { type: "image", image: "f1" },
        ],
      },
      cards: [
        { type: "note", style: { fills: [{ type: "image", image: "c1" }] } },
      ],
    })!;
    expect(doc.frame.fills[0]).toEqual({
      type: "image",
      image: "",
      fit: "fill",
      x: 100,
      y: 50,
      blur: 100,
      scale: 400,
      contrast: 0,
      opacity: 100,
      visible: true,
    });
    // An unknown pattern, a color that isn't hex, a scale too small.
    expect(doc.frame.fills[1]).toEqual({
      type: "pattern",
      pattern: "dots",
      color: DARK,
      scale: 10,
      opacity: 100,
      visible: true,
    });
    expect(imageIds(doc)).toEqual(["f1", "c1"]);
  });

  it("keeps at most MAX_FILLS fills, from the bottom up", () => {
    const fills = Array.from({ length: MAX_FILLS + 2 }, (_, i) =>
      solid("#000000", i),
    );
    const doc = parseDoc({ version: 5, frame: { fills }, cards: [] })!;
    expect(doc.frame.fills).toEqual(fills.slice(0, MAX_FILLS));
  });

  it("gradients: repairs broken stops", () => {
    const read = (fill: object) =>
      parseDoc({
        version: 5,
        frame: { fills: [{ type: "gradient", ...fill }] },
        cards: [],
      })!.frame.fills[0];
    expect(
      read({ shape: "cone", stops: [{ color: "red", opacity: 900 }, null] }),
    ).toMatchObject({
      shape: "linear",
      stops: [
        { color: DARK, opacity: 100, at: 0 },
        { color: DARK, opacity: 100, at: 100 },
      ],
    });
    expect(read({ stops: [{}] })).toMatchObject({
      stops: [{ color: DARK }, { color: LIGHT }],
    });
    expect(read({ stops: Array(9).fill({}) })).toMatchObject({
      stops: { length: MAX_STOPS },
    });
  });
});

it("a pet keeps the colors, mood and bed it knows", () => {
  const read = (data: object) =>
    parseDoc({ version: 5, cards: [{ type: "pet", data }] })!.cards[0].data;
  const own = { fur: "#112233", ears: "#445566", mood: "lazy", bed: "box" };
  expect(read(own)).toEqual(own);
  const usual = { fur: "", ears: "", mood: "normal", bed: "basket" };
  expect(read({})).toEqual(usual);
  expect(read({ fur: "red", ears: 5, mood: "x", bed: "x" })).toEqual(usual);
});

it("a page keeps one pet at most, the first", () => {
  const cards = ["pet", "note", "pet"].map((type, i) => ({
    type,
    id: `c${i}`,
  }));
  const doc = parseDoc({ version: 5, cards })!;
  expect(doc.cards.map((c) => c.id)).toEqual(["c0", "c1"]);
});

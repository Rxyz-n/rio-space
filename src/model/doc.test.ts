import { describe, expect, it } from "vitest";

import {
  BUILT_IN,
  DARK,
  DEFAULT_DATA,
  DEFAULT_FRAME,
  DEFAULT_SIZE,
  DEFAULT_STYLE,
  LED_FONT,
  LIGHT,
  MAX_FILLS,
  MAX_STOPS,
  newPicture,
  solid,
} from "./constants";
import {
  frameIds,
  imageIds,
  lookImageIds,
  parseDoc as parse,
  toSaved,
} from "./doc";
import { blankPage, createCard } from "./templates";
import type { CardOf, CardType, Doc } from "./types";

const size = { W: 1440, H: 810 };
const parseDoc = (raw: unknown) => parse(raw, size);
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
          opacity: 70,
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
    { version: 3 },
  ])("rejects %j", (v) => expect(parseDoc(v)).toBeNull());

  it("turns a layout saved in cells into px, filling the window", () => {
    const card = (id: string, rect: object) => ({ type: "note", id, ...rect });
    const old = {
      version: 2,
      frame: { padding: [10, 20, 30, 40], gapX: 8, gapY: 4 },
      cards: [
        card("a", { free: false, x: 0, y: 0, w: 24, h: 24 }),
        card("b", { free: false, x: 24, y: 0, w: 24, h: 24 }),
        card("c", { free: false, x: 0, y: 24, w: 48, h: 12 }),
        card("d", { free: true, x: 700, y: -20, w: 300, h: 200 }),
        card("e", { free: true, x: -5000, y: 50, w: 300, h: 200 }),
      ],
    };
    const doc = parseDoc(old)!;
    expect(doc.version).toBe(3);
    expect(doc.cards.map(({ x, y, w, h }) => [x, y, w, h])).toEqual([
      [40, 10, 686, 770],
      [734, 10, 686, 770],
      [40, 784, 1380, 383],
      [700, -20, 300, 200],
      // Out of reach: brought back to the edge.
      [-276, 50, 300, 200],
    ]);
    expect(doc.cards[0]).not.toHaveProperty("free");
    // Once saved, the window no longer matters.
    expect(parse(toSaved(doc), { W: 800, H: 600 })).toEqual(doc);
  });

  it("falls back to defaults when everything is missing", () => {
    const doc = parseDoc({ version: 3, cards: [{ type: "clock" }] })!;
    expect(doc.frame).toEqual(DEFAULT_FRAME);
    expect(doc.cards[0].style).toEqual(DEFAULT_STYLE);
  });

  it("repairs broken values instead of crashing", () => {
    const doc = parseDoc({
      version: 3,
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
    expect(doc.cards[0]).toMatchObject({ x: 0, y: 20000, w: 24, h: 252 });
    expect(doc.cards[0].style.border).toEqual(DEFAULT_STYLE.border);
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
      version: 3,
      cards: [{ type: "empty", id: "a", data: { text: "old" } }],
    })!;
    expect(doc.cards[0]).toMatchObject({ type: "empty", id: "a" });
    expect(doc.cards[0].data).toEqual({});
  });

  const systems = (...data: object[]) =>
    parseDoc({
      version: 3,
      cards: data.map((d) => ({ type: "system", data: d })),
    })!.cards.map((c) => (c as CardOf<"system">).data);

  it("system: keeps known parts, and stays a graph without a look", () => {
    const saved = {
      look: "cores",
      parts: [
        { id: "label", visible: false, own: { color: "#ffc857" } },
        { id: "number", visible: true, own: { size: 120 } },
        { id: "graph", visible: true, own: {} },
      ],
    };
    expect(systems({}, saved, { look: "bars", parts: [5] })).toEqual([
      DEFAULT_DATA.system,
      saved,
      DEFAULT_DATA.system,
    ]);
    // Processor or memory could once be hidden: now both always show.
    const rows = [{ id: "ram", visible: false }];
    expect(systems({ ...saved, rows })).toEqual([saved]);
  });

  it("system: the look that processor and memory each had goes to all they show", () => {
    const cpu = { id: "cpu", visible: true, own: {} };
    const ram = {
      id: "ram",
      visible: true,
      own: { color: "#ffc857", size: 120, opacity: 50, align: "end" },
    };
    const own = (data: object) => systems(data)[0].parts.map((p) => p.own);
    const text = { color: "#ffc857", size: 120 };
    expect(own({ look: "graph", parts: [cpu, ram] })).toEqual([
      { ...text, opacity: 50 },
      { ...text, opacity: 50 },
      { color: "#ffc857", opacity: 50 },
    ]);
    // Names are fainter by themselves in the other looks.
    expect(own({ look: "led", parts: [cpu, ram] })[0].opacity).toBe(35);
    // The first row shown wins.
    const green = { ...cpu, own: { color: "#22e06a" } };
    expect(own({ parts: [green, ram] })[1].color).toBe("#22e06a");
    expect(own({ parts: [{ ...green, visible: false }, ram] })[1].color).toBe(
      "#ffc857",
    );
    expect(systems({ parts: [{ ...ram, visible: false }, cpu] })).toEqual([
      DEFAULT_DATA.system,
    ]);
  });

  const countdownParts = (parts?: unknown) =>
    (
      parseDoc({
        version: 3,
        cards: [{ type: "countdown", data: { parts } }],
      })!.cards[0] as CardOf<"countdown">
    ).data.parts;

  it("countdown: cards saved before they had parts get all of them", () => {
    expect(countdownParts()).toEqual(DEFAULT_DATA.countdown.parts);
  });

  it("countdown: the look that a title and date, or a number and unit, shared goes to both", () => {
    const own = { color: "#ffc857", size: 120, align: "end" };
    expect(
      countdownParts([
        { id: "count", visible: true, own: { ...own, opacity: 50 } },
        { id: "event", visible: false, own },
      ]),
    ).toEqual([
      { id: "number", visible: true, own: { ...own, opacity: 50 } },
      // Fainter by itself.
      { id: "unit", visible: true, own: { ...own, opacity: 35 } },
      { id: "title", visible: false, own },
      { id: "date", visible: false, own },
    ]);
  });

  it("countdown: keeps the parts of a pair together, in one place", () => {
    const part = (id: string, own = {}) => ({ id, visible: true, own });
    const saved = [
      part("number", { size: 120 }),
      part("unit", { size: 80 }),
      part("title"),
      part("date", { color: "#ffc857" }),
    ];
    expect(countdownParts(saved)).toEqual(saved);
    expect(
      countdownParts([
        part("date", { align: "start", opacity: 90 }),
        part("unit"),
        part("title", { align: "end", valign: "center" }),
      ]),
    ).toEqual([
      part("title", { align: "end", valign: "center" }),
      part("date", { opacity: 90, align: "end", valign: "center" }),
      part("number"),
      part("unit"),
    ]);
  });

  it("search box: keeps a known icon, the placeholder and parts, repairs the rest", () => {
    const icon = { id: "icon", visible: false, own: { size: 150 } };
    const text = { id: "text", visible: true, own: {} };
    const doc = parseDoc({
      version: 3,
      cards: [
        {
          type: "search",
          id: "a",
          data: { icon: "bing", placeholder: "Hi", parts: [text, icon] },
        },
        {
          type: "search",
          id: "b",
          data: { icon: "https://evil.example/", placeholder: 5, parts: [5] },
        },
        // Saved before it had parts.
        { type: "search", id: "c", data: { icon: "google", placeholder: "" } },
      ],
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { icon: "bing", placeholder: "Hi", parts: [text, icon] },
      DEFAULT_DATA.search,
      { ...DEFAULT_DATA.search, icon: "google" },
    ]);
  });

  it("weather: cards saved before they had parts get all of them, changed ones are kept", () => {
    const icon = { id: "icon", visible: false, own: { size: 150 } };
    const doc = parseDoc({
      version: 3,
      cards: [
        { type: "weather", data: { city: "Hanoi" } },
        {
          type: "weather",
          data: { look: "scene", city: "Hanoi", parts: [icon, 5] },
        },
      ],
    })!;
    const [label, temperature] = DEFAULT_DATA.weather.parts;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { ...DEFAULT_DATA.weather, city: "Hanoi" },
      { look: "scene", city: "Hanoi", parts: [icon, label, temperature] },
    ]);
  });

  it("replaces the digital font of earlier versions", () => {
    const doc = parseDoc({
      version: 3,
      cards: [
        { type: "clock", style: { text: { font: "DSEG7 Classic" } } },
        { type: "clock", style: { text: { font: "Arial" } } },
      ],
    })!;
    expect(doc.cards.map((c) => c.style.text.font)).toEqual([
      LED_FONT,
      "Arial",
    ]);
  });

  it("accent color: none in older layouts, keeps a valid one, drops a broken one", () => {
    const read = (text: object) =>
      parseDoc({ version: 3, cards: [{ type: "clock", style: { text } }] })!
        .cards[0].style.text;
    expect(read({ color: "#112233" })).toEqual({
      ...DEFAULT_STYLE.text,
      color: "#112233",
      accent: "",
    });
    expect(read({ accent: "#3ddc97" }).accent).toBe("#3ddc97");
    expect(read({ accent: "red" }).accent).toBe("");
  });

  it("accent color: a card saved before it existed takes its component's", () => {
    const { accent, ...text } = BUILT_IN[0].style.text;
    const style = { ...BUILT_IN[0].style, text };
    const component = {
      ...BUILT_IN[0],
      style: { ...BUILT_IN[0].style, text: { ...text, accent: "#3ddc97" } },
    };
    const doc = parseDoc({
      version: 3,
      components: [component],
      cards: [{ type: "clock", component: BUILT_IN[0].id, style, own: [] }],
    })!;
    expect(doc.cards[0].style.text.accent).toBe("#3ddc97");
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
      version: 3,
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
    });
    expect(doc.cards[1].data).toEqual({ tasks: [], filter: "all" });
  });

  it("progress: repairs items, and drops the ones without a title", () => {
    const good = { id: "p1", title: "Frieren", done: 8, total: 28 };
    const doc = parseDoc({
      version: 3,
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
          },
        },
        {
          type: "progress",
          data: { look: "ring", items: "x", current: 5 },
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
    });
    expect(doc.cards[1].data).toEqual({ look: "bars", items: [], current: "" });
  });

  it("games: keeps a known look only", () => {
    const doc = parseDoc({
      version: 3,
      cards: [
        { type: "games", data: { look: "covers" } },
        { type: "games", data: { look: "days" } },
      ],
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { look: "covers" },
      { look: "list" },
    ]);
  });

  it("focus: keeps lengths between 1 and 99 minutes, and 1 to 9 rounds", () => {
    const doc = parseDoc({
      version: 3,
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
      version: 3,
      cards: [
        {
          type: "pictures",
          style: { fills: [{ type: "image", image: "fill" }] },
          data: {
            look: "grid",
            images: [
              "a-1",
              { image: "b-2", fit: "tile", x: 10, y: 900, visible: false },
              "a-1",
              { image: "b-2" },
              "../x",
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
          // Saved before pictures had settings: only the id.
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
      version: 3,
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
      parts: DEFAULT_DATA.countdown.parts,
    });
    expect(doc.cards[1].data).toEqual({
      ...DEFAULT_DATA.countdown,
      dates: [],
    });
  });

  it("keeps a gap, which is automatic unless it is a number", () => {
    const doc = parseDoc({
      version: 3,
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
      version: 3,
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
        parts: DEFAULT_DATA.clock.parts,
      })),
    );
  });

  it("clock: turns the old switch for the date into a hidden part", () => {
    const doc = parseDoc({
      version: 3,
      cards: [true, false].map((showDate) => ({
        type: "clock",
        data: { showDate },
      })),
    })!;
    const visible = (i: number) =>
      (doc.cards[i] as CardOf<"clock">).data.parts.map((p) => [
        p.id,
        p.visible,
      ]);
    expect(visible(0)).toEqual([
      ["time", true],
      ["date", true],
    ]);
    expect(visible(1)).toEqual([
      ["time", true],
      ["date", false],
    ]);
  });

  it("clock: keeps the order and look of its parts, and repairs broken ones", () => {
    const own = {
      font: "Arial",
      weight: 700,
      color: "#ffc857",
      opacity: 80,
      size: 120,
      lineHeight: 150,
      align: "center",
      valign: "start",
      trim: true,
    };
    const doc = parseDoc({
      version: 3,
      cards: [
        {
          type: "clock",
          data: {
            parts: [
              { id: "date", visible: false, own },
              { id: "time", visible: true, own: {} },
            ],
          },
        },
        {
          type: "clock",
          data: {
            parts: [
              5,
              { id: "moon" },
              {
                id: "date",
                own: { color: "red", size: 9000, opacity: "x", align: "top" },
              },
              { id: "date", own },
            ],
          },
        },
      ],
    })!;
    expect(doc.cards.map((c) => (c as CardOf<"clock">).data.parts)).toEqual([
      [
        { id: "date", visible: false, own },
        { id: "time", visible: true, own: {} },
      ],
      [
        { id: "date", visible: true, own: { size: 500 } },
        { id: "time", visible: true, own: {} },
      ],
    ]);
  });

  it("greeting: keeps a known look, and stays as text without one", () => {
    const doc = parseDoc({
      version: 3,
      cards: ["scene", "text", "disco", undefined].map((look, i) => ({
        type: "greeting",
        id: `g${i}`,
        data: { look, name: "An" },
      })),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual(
      ["scene", "text", "text", "text"].map((look) => ({ look, name: "An" })),
    );
  });

  it("note: keeps formatted text, and converts the plain text of older notes", () => {
    const doc = parseDoc({
      version: 3,
      cards: [{ html: "<b>a</b>" }, { text: "a < b\n\n  c" }].map(
        (data, i) => ({ type: "note", id: `n${i}`, data }),
      ),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { html: "<b>a</b>" },
      {
        html: "<div>a &lt; b</div><div><br></div><div>&nbsp; c</div>",
      },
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
    expect(parseDoc({ version: 3, cards: [] })!.components).toEqual(BUILT_IN);
    const doc = parseDoc({
      version: 3,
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
    const doc = parseDoc({ version: 3, cards: [] })!;
    expect(toSaved(doc).components).toEqual([]);
    doc.components[1] = { ...doc.components[1], name: "Mine" };
    const saved = toSaved(doc);
    expect(saved.components).toEqual([doc.components[1]]);
    expect(parseDoc(saved)).toEqual(doc);
  });

  it("built-in components are valid, so reading a changed one alters nothing else", () => {
    const changed = BUILT_IN.map((c) => ({ ...c, name: `${c.name} 2` }));
    const read = parseDoc({ version: 3, components: changed, cards: [] })!;
    expect(read.components).toEqual(changed);
  });

  it("border lights: keeps valid ones, repairs the rest", () => {
    const read = (border: object) =>
      parseDoc({ version: 3, cards: [{ type: "note", style: { border } }] })!
        .cards[0].style.border;
    const border = {
      look: "bar",
      width: 4,
      color: LIGHT,
      stops: [
        { color: "#ff0000", opacity: 100, at: 0 },
        { color: "#112233", opacity: 40, at: 90 },
      ],
      glow: 0,
      side: "left",
      image: "frame-1",
      ratio: 1.5,
      corner: 20,
      edges: "repeat",
      inset: 40,
    };
    expect(read(border)).toEqual(border);
    const { stops, glow, side } = DEFAULT_STYLE.border;
    // Saved before borders had lights.
    expect(read({ width: 2, color: LIGHT })).toEqual({
      ...DEFAULT_STYLE.border,
      width: 2,
    });
    expect(
      read({ ...border, stops: [border.stops[0]], glow: "x", side: "middle" }),
    ).toEqual({ ...border, stops, glow, side });
    expect(
      read({ ...border, image: 'x") url(', ratio: 0, corner: 90, edges: "x" }),
    ).toEqual({
      ...border,
      image: "",
      ratio: 0.01,
      corner: 50,
      edges: "stretch",
    });
  });

  it("keeps the image of a border, even while the border has another look", () => {
    const style = (image: string, look: string) => ({
      style: { fills: [], border: { look, image } },
    });
    const doc = parseDoc({
      version: 3,
      components: [{ id: "mine", name: "Mine", ...style("b1", "image") }],
      cards: [{ type: "note", ...style("b2", "solid") }],
    })!;
    expect(imageIds(doc).sort()).toEqual(["b1", "b2"]);
    // Neither shows around a card.
    expect(frameIds(doc)).toEqual([]);
  });

  it("fill image: bad id, fit or position falls back to a valid value", () => {
    const doc = parseDoc({
      version: 3,
      frame: {
        fills: [
          {
            type: "image",
            image: 'x") url(http://a',
            fit: "zoom",
            x: 900,
            blur: 900,
          },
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
      opacity: 100,
      visible: true,
    });
    expect(imageIds(doc)).toEqual(["f1", "c1"]);
  });

  it("keeps at most MAX_FILLS fills, from the bottom up", () => {
    const fills = Array.from({ length: MAX_FILLS + 2 }, (_, i) =>
      solid("#000000", i),
    );
    const doc = parseDoc({ version: 3, frame: { fills }, cards: [] })!;
    expect(doc.frame.fills).toEqual(fills.slice(0, MAX_FILLS));
  });

  it("reads old two-color gradients and repairs broken stops", () => {
    const read = (fill: object) =>
      parseDoc({
        version: 3,
        frame: { fills: [{ type: "gradient", ...fill }] },
        cards: [],
      })!.frame.fills[0];
    expect(read({ from: "#112233", to: "#445566", angle: 90 })).toEqual({
      type: "gradient",
      shape: "linear",
      angle: 90,
      stops: [
        { color: "#112233", opacity: 100, at: 0 },
        { color: "#445566", opacity: 100, at: 100 },
      ],
      opacity: 100,
      visible: true,
    });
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

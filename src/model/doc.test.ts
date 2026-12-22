import { describe, expect, it } from "vitest";

import {
  BUILT_IN,
  DARK,
  DEFAULT_BEVEL,
  DEFAULT_BORDER,
  DEFAULT_DATA,
  DEFAULT_FRAME,
  DEFAULT_PALETTE,
  DEFAULT_SIZE,
  DEFAULT_STYLE,
  LED_FONT,
  LIGHT,
  MAX_BORDERS,
  MAX_FILLS,
  MAX_MARQUEE_SPEED,
  MAX_OUTLINE,
  MAX_SHADOWS,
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
    expect(doc.version).toBe(5);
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

  it("cards from before version 4 stay where they were, now that every widget follows the alignment", () => {
    const at = (version: number, type: CardType, data = {}, style = {}) =>
      parseDoc({ version, cards: [{ type, data, style }] })!.cards[0].style.text
        .valign;
    const two = { sites: [{ url: "a.com" }, { url: "b.com" }] };
    for (const type of ["todo", "note", "calendar", "progress"] as const) {
      expect(at(3, type)).toBe("start");
      expect(at(4, type)).toBe("end");
    }
    expect(at(3, "clock")).toBe("end");
    expect(at(3, "weather", { look: "scene" }, { gapY: 0 })).toBe("start");
    expect(at(3, "shortcut", two)).toBe("center");
    // It followed the alignment already, once it had a gap.
    expect(at(3, "shortcut", two, { gapY: 0 })).toBe("end");
    expect(at(3, "shortcut", { ...two, look: "list" }, { gapY: 0 })).toBe(
      "start",
    );
    // The same for a card that follows a component, which keeps its own.
    const followed = parseDoc({
      version: 3,
      components: [{ id: "c1", name: "C", style: {} }],
      cards: [{ type: "todo", component: "c1" }],
    })!;
    expect(followed.cards[0].style.text.valign).toBe("start");
    expect(followed.components.at(-1)!.style.text.valign).toBe("end");
    expect(parseDoc(toSaved(followed))).toEqual(followed);
  });

  it("falls back to defaults when everything is missing", () => {
    const doc = parseDoc({ version: 3, cards: [{ type: "clock" }] })!;
    expect(doc.frame).toEqual(DEFAULT_FRAME);
    // Saved before the palette: the default colors become Auto.
    expect(doc.cards[0].style).toEqual({
      ...DEFAULT_STYLE,
      text: { ...DEFAULT_STYLE.text, color: "", accent: "" },
    });
    expect(doc.palette).toEqual(DEFAULT_PALETTE);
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
    expect(doc.cards[0]).toMatchObject({ x: 0, y: 20000, w: 24, h: 252 });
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
      version: 3,
      cards: [{ type: "empty", id: "a", data: { text: "old" } }],
    })!;
    expect(doc.cards[0]).toMatchObject({ type: "empty", id: "a" });
    expect(doc.cards[0].data).toEqual({});
  });

  const cpuRams = (...data: object[]) =>
    parseDoc({
      version: 3,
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
      version: 4,
      cards: [{}, { look: "hp" }, { look: "water" }].map((data) => ({
        type: "battery",
        data,
      })),
    })!.cards.map((c) => (c as CardOf<"battery">).data);
    expect(looks).toEqual([{ look: "cell" }, { look: "hp" }, { look: "cell" }]);
  });

  it("search box: keeps the icon and the placeholder, reads the logo of older ones, repairs the rest", () => {
    const doc = parseDoc({
      version: 3,
      cards: [
        { icon: "bing", placeholder: "Hi" },
        { icon: "magnifier", placeholder: "" },
        { icon: "https://evil.example/", placeholder: 5 },
        { icon: "bing", logo: "", image: "", placeholder: "" },
        { icon: "", logo: "", image: "i-1", placeholder: "" },
        { icon: "", logo: "nobody", image: "../x", placeholder: "" },
      ].map((data) => ({ type: "search", data })),
    })!;
    expect(doc.cards.map((c) => c.data)).toEqual([
      { ...DEFAULT_DATA.search, logo: "bing", placeholder: "Hi" },
      DEFAULT_DATA.search,
      DEFAULT_DATA.search,
      { ...DEFAULT_DATA.search, icon: "bing" },
      { ...DEFAULT_DATA.search, image: "i-1" },
      DEFAULT_DATA.search,
    ]);
    expect(imageIds(doc)).toEqual(["i-1"]);
  });

  it("marquee: turns words saved as lines into phrases, and repairs phrases", () => {
    const doc = parseDoc({
      version: 4,
      cards: [
        { text: "Focus\n\n  Rest  ", speed: 9999, slant: "sideways" },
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
    expect(lines!.phrases.map((p) => p.text)).toEqual(["Focus", "Rest"]);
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
    expect(
      read({ color: "red", secondary: "red", accent: "red" }),
    ).toMatchObject({
      color: DEFAULT_STYLE.text.color,
      secondary: "",
      accent: DEFAULT_STYLE.text.accent,
    });
  });

  it("palette: the default one in older layouts, repairs broken colors", () => {
    expect(parseDoc({ version: 4, cards: [] })!.palette).toEqual(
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

  it("older layouts: a card's default colors become Auto, its own stay, its accent follows the page", () => {
    const style = (color: string, fill: string, accent = "") => ({
      fills: [solid(fill), solid(fill, 20)],
      text: { color, accent },
    });
    const doc = parseDoc({
      version: 4,
      cards: [
        { type: "clock", style: style(LIGHT, "#24262D", "#3ddc97") },
        { type: "clock", style: style(DARK, "#13719e") },
      ],
    })!;
    expect(doc.cards.map((c) => c.style.text)).toMatchObject([
      { color: "", secondary: "", accent: "" },
      { color: DARK, secondary: "", accent: "" },
    ]);
    expect(doc.cards.map((c) => c.style.fills)).toEqual([
      [solid(""), solid("", 20)],
      [solid("#13719e"), solid("#13719e", 20)],
    ]);
    // Saved now, the same colors are the card's own.
    const kept = parseDoc({
      version: 5,
      cards: [{ type: "clock", style: style(LIGHT, "#24262d") }],
    })!.cards[0].style;
    expect(kept.text.color).toBe(LIGHT);
    expect(kept.fills[0]).toEqual(solid("#24262d"));
  });

  it("older layouts: a component without an accent gets blue, or its text color when that is dark", () => {
    const component = (id: string, color: string) => ({
      id,
      name: id,
      style: { text: { color, accent: "" } },
    });
    const doc = parseDoc({
      version: 4,
      components: [component("light", LIGHT), component("dark", DARK)],
      cards: [{ type: "clock", component: "dark", style: {}, own: [] }],
    })!;
    const accent = (id: string) =>
      doc.components.find((c) => c.id === id)!.style.text.accent;
    expect(accent("light")).toBe(DEFAULT_PALETTE.accent);
    expect(accent("dark")).toBe(DARK);
    expect(doc.cards[0].style.text).toMatchObject({
      color: DARK,
      accent: DARK,
    });
    // Built-in ones have theirs.
    expect(doc.components.slice(0, BUILT_IN.length)).toEqual(BUILT_IN);
  });

  it("text outline: none in older layouts, keeps a valid one, repairs a broken one", () => {
    const read = (text: object) =>
      parseDoc({ version: 4, cards: [{ type: "clock", style: { text } }] })!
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
        showDate: true,
      })),
    );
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

  it("shortcut: keeps its looks, and repairs the sites", () => {
    const blank = { title: "", url: "", icon: "", logo: "", image: "" };
    const site = { ...blank, id: "s", title: "A", url: "a.com", icon: "🎬" };
    const logo = { ...blank, id: "l", logo: "telegram" };
    const image = { ...blank, id: "i", image: "i-1" };
    const doc = parseDoc({
      version: 3,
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

  it("shortcut: reads the one site of older shortcuts", () => {
    const old = { title: "A", url: "https://a.com/", icon: "B" };
    const doc = parseDoc({
      version: 3,
      cards: [
        { type: "shortcut", id: "l", data: { ...old, showTitle: false } },
      ],
    })!;
    expect(doc.cards[0].data).toEqual({
      look: "grid",
      color: "tiles",
      showTitle: false,
      sites: [{ id: expect.any(String), ...old, logo: "", image: "" }],
    });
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
      version: 4,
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

  it("borders: keeps valid ones, repairs the rest", () => {
    const read = (borders: unknown) =>
      parseDoc({ version: 4, cards: [{ type: "note", style: { borders } }] })!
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

  it("turns the one border saved before there could be several into a layer", () => {
    const read = (border: object, own?: string[]) =>
      parseDoc({
        version: 4,
        cards: [{ type: "note", component: "led-bar", own, style: { border } }],
      })!.cards[0].style.borders;
    // Not taken from the card, which follows the component in everything.
    expect(read({ look: "solid", width: 3 })).toEqual(
      BUILT_IN[0].style.borders,
    );
    const own = ["border"];
    // A width of 0 meant none.
    expect(read({ look: "solid", width: 0 }, own)).toEqual([]);
    // Saved before borders had lights. Its side only placed a bar.
    expect(read({ width: 2, color: LIGHT, side: "left" }, own)).toEqual([
      { ...DEFAULT_BORDER, width: 2 },
    ]);
    expect(read({ look: "rgb", width: 2, side: "bottom" }, own)).toEqual([
      { ...DEFAULT_BORDER, look: "rgb", width: 2 },
    ]);
    expect(read({ look: "bar", width: 4, side: "left" }, own)).toEqual([
      { ...DEFAULT_BORDER, look: "rgb", width: 4, side: "left" },
    ]);
    expect(read({ look: "bar", width: 4 }, own)).toEqual([
      { ...DEFAULT_BORDER, look: "rgb", width: 4, side: "bottom" },
    ]);
  });

  it("shadows: keeps valid ones, repairs the rest", () => {
    const read = (shadows: unknown) =>
      parseDoc({ version: 4, cards: [{ type: "note", style: { shadows } }] })!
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
    ).toEqual([{ ...inner, type: "drop", opacity: 1, blur: 0 }, DEFAULT_BEVEL]);
  });

  it("turns the one shadow saved before there could be several into a drop shadow", () => {
    const read = (shadow: object, own?: string[]) =>
      parseDoc({
        version: 4,
        cards: [
          { type: "note", component: "jelly-glass", own, style: { shadow } },
        ],
      })!.cards[0].style.shadows;
    const shadow = { x: 1, y: 2, blur: 3, color: "#30333c", opacity: 20 };
    // Not taken from the card, which follows the component in everything.
    expect(read(shadow)).toEqual(BUILT_IN[2].style.shadows);
    const own = ["shadow"];
    expect(read(shadow, own)).toEqual([
      { type: "drop", ...shadow, visible: true },
    ]);
    // An opacity of 0 meant none.
    expect(read({ ...shadow, opacity: 0 }, own)).toEqual([]);
  });

  it("keeps the image of a border, even while the border has another look", () => {
    const style = (image: string, look: string) => ({
      style: { fills: [], borders: [{ look, image }] },
    });
    const doc = parseDoc({
      version: 4,
      components: [{ id: "mine", name: "Mine", ...style("b1", "image") }],
      cards: [{ type: "note", ...style("b2", "solid") }],
    })!;
    expect(imageIds(doc).sort()).toEqual(["b1", "b2"]);
    // Neither shows around a card.
    expect(frameIds(doc)).toEqual([]);
  });

  it("reads the frame's borders like a card's, and waits for their images", () => {
    const border = { look: "image", width: 30, image: "w1", glow: "x" };
    const doc = parseDoc({
      version: 4,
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
    expect(frameIds(doc)).toEqual(["w1", "w2"]);
    // Saved before there could be several.
    const old = parseDoc({ version: 3, frame: { border }, cards: [] })!;
    expect(old.frame.borders).toEqual([doc.frame.borders[0]]);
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

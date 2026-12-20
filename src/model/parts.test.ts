import { expect, it } from "vitest";

import {
  cardLook,
  changeLook,
  changeText,
  followText,
  hasAlign,
  hasColor,
  hasFont,
  hasGap,
  hasParts,
  hasValign,
  isRow,
  movePart,
  placePart,
  places,
  resetPart,
  shownParts,
  textValues,
} from "./parts";
import { createCard } from "./templates";
import type {
  CardOf,
  ClockFace,
  CountdownLook,
  PartLook,
  SearchIcon,
  SystemLook,
} from "./types";

function clock(face: ClockFace, accent = "") {
  const card = createCard("clock", { x: 0, y: 0, w: 300, h: 200 });
  const { text } = card.style;
  return {
    ...card,
    style: { ...card.style, text: { ...text, weight: 600, accent } },
    data: { ...card.data, face },
  } as CardOf<"clock">;
}

it("cardLook: follows the card, with the widget's own touches", () => {
  const { font, color } = clock("text").style.text;
  const look = {
    font,
    weight: 600,
    color,
    opacity: 100,
    size: 100,
    lineHeight: 100,
    align: "start",
    valign: "end",
    trim: false,
  };
  expect(cardLook(clock("text"), "date")).toEqual(look);
  expect(cardLook(clock("text"), "time")).toEqual(look);
  expect(cardLook(clock("text", "#ffc857"), "time").color).toBe("#ffc857");
  expect(cardLook(clock("text", "#ffc857"), "date").color).toBe(color);
  expect(cardLook(clock("led"), "date")).toEqual({ ...look, opacity: 70 });
});

it("changeLook: keeps only what differs from the card", () => {
  const card = cardLook(clock("text"), "date");
  const date = { id: "date", visible: true, own: {} } as const;
  const bigger = changeLook(date, { size: 120 }, card);
  expect(bigger.own).toEqual({ size: 120 });
  const both = changeLook(bigger, { color: "#ffc857" }, card);
  expect(both.own).toEqual({ size: 120, color: "#ffc857" });
  expect(changeLook(both, { size: 100 }, card).own).toEqual({
    color: "#ffc857",
  });
});

/** A clock whose date has these changes. */
function withDate(card: CardOf<"clock">, own: Partial<PartLook>) {
  const parts = card.data.parts.map((p) =>
    p.id === "date" ? { ...p, own } : p,
  );
  return { ...card, data: { ...card.data, parts } };
}

it("textValues: several when the parts differ", () => {
  const { font, color } = clock("text").style.text;
  const same = {
    font: [font],
    weight: [600],
    color: [color],
    size: [100],
    lineHeight: [100],
    align: ["start"],
    valign: ["end"],
    trim: [false],
  };
  expect(textValues(clock("text"))).toEqual(same);
  // The date of a digital display is fainter by itself.
  expect(textValues(clock("led"))).toEqual(same);
  expect(
    textValues(withDate(clock("text"), { font: "Arial", color: "#ffc857" })),
  ).toEqual({ ...same, font: [font, "Arial"], color: [color, "#ffc857"] });
  const tall = { lineHeight: 150 };
  expect(textValues(withDate(clock("text"), tall)).lineHeight).toEqual([
    100, 150,
  ]);
  expect(textValues(withDate(clock("analog"), tall)).lineHeight).toEqual([150]);
  // The only part with letters decides.
  expect(textValues(withDate(clock("analog"), { font: "Arial" })).font).toEqual(
    ["Arial"],
  );
  expect(textValues(clock("text", "#ffc857")).color).toEqual([
    "#ffc857",
    color,
  ]);
});

it("a dial is in the middle by itself, the rest is placed by the card", () => {
  expect(cardLook(clock("analog"), "time").align).toBe("center");
  expect(textValues(clock("analog")).align).toEqual(["start"]);
  const card = withDate(clock("text"), { align: "center" });
  expect(textValues(card)).toMatchObject({
    align: ["start", "center"],
    valign: ["end"],
  });
  const right = changeText(card, { align: "end" });
  expect(textValues(right)).toMatchObject({
    align: ["end"],
    valign: ["end"],
  });
});

it("changeText: reaches every part, but only for what was changed", () => {
  const own = { color: "#ffc857", weight: 700, size: 120, opacity: 80 };
  const card = withDate(clock("text", "#ff0000"), own);
  const green = changeText(card, { color: "#00ff00" }) as CardOf<"clock">;
  expect(textValues(green).color).toEqual(["#00ff00"]);
  expect(green.data.parts[1].own).toEqual({
    weight: 700,
    size: 120,
    opacity: 80,
  });
  const bigger = changeText(card, { size: 150 }) as CardOf<"clock">;
  expect(textValues(card).size).toEqual([100, 120]);
  expect(textValues(bigger).size).toEqual([150]);
  expect(bigger.data.parts[1].own).toEqual({
    color: "#ffc857",
    weight: 700,
    opacity: 80,
  });
  expect(bigger.style.text.accent).toBe("#ff0000");
});

it("followText: a part's opacity is its own, not the card's", () => {
  const own = { weight: 700, size: 120, opacity: 80 };
  const card = withDate(clock("text"), own);
  const reset = (...changed: string[]) =>
    (followText(card, changed) as CardOf<"clock">).data.parts[1].own;
  expect(reset("opacity", "blur")).toEqual(own);
  expect(reset("opacity", "weight")).toEqual({ size: 120, opacity: 80 });
});

/** The places of the time and the date, after a change to a clock with both at the bottom. */
const after = (
  change: (card: CardOf<"clock">) => CardOf<"clock">["data"]["parts"],
  card = clock("text"),
) => {
  const next = { ...card, data: { ...card.data, parts: change(card) } };
  return next.data.parts.map((p, i) => `${p.id} ${places(next)[i]}`);
};

it("placePart: never changes the order", () => {
  const [time, date] = [0, 1];
  expect(after((c) => placePart(c, time, "center"))).toEqual([
    "time center",
    "date end",
  ]);
  // The time comes along, or the date would be above it.
  expect(after((c) => placePart(c, date, "center"))).toEqual([
    "time center",
    "date center",
  ]);
  const apart = withDate(clock("text"), {});
  apart.data.parts = placePart(apart, time, "start");
  expect(after((c) => placePart(c, date, "center"), apart)).toEqual([
    "time start",
    "date center",
  ]);
  expect(after((c) => placePart(c, time, "end"), apart)).toEqual([
    "time end",
    "date end",
  ]);
  // Back with the card: nothing of its own is left.
  expect(placePart(apart, time, "end")).toEqual(clock("text").data.parts);
});

it("places: keeps the order when the card moves a part past another", () => {
  expect(places(withDate(clock("text"), { valign: "start" }))).toEqual([
    "end",
    "end",
  ]);
});

it("resetPart: goes back to the card's place, and only takes along what is in the way", () => {
  const [time, date] = [0, 1];
  const top = changeText(clock("text"), { valign: "start" }) as CardOf<"clock">;
  top.data.parts = placePart(top, time, "end");
  expect(after((c) => c.data.parts, top)).toEqual(["time end", "date end"]);
  expect(after((c) => resetPart(c, date), top)).toEqual([
    "time start",
    "date start",
  ]);
  // The date may stay below the time.
  expect(after((c) => resetPart(c, time), top)).toEqual([
    "time start",
    "date end",
  ]);
  const own = { size: 120, opacity: 80 };
  expect(resetPart(withDate(clock("text"), own), date)).toEqual(
    clock("text").data.parts,
  );
});

it("movePart: the two trade places", () => {
  expect(after((c) => movePart(c, 0, 1))).toEqual(["date end", "time end"]);
  const apart = clock("text");
  apart.data.parts = placePart(apart, 0, "center");
  expect(after((c) => movePart(c, 1, -1), apart)).toEqual([
    "date center",
    "time end",
  ]);
});

it("trim: set on the card for every part, unless a part differs", () => {
  const trimmed = changeText(clock("text"), { trim: true }) as CardOf<"clock">;
  expect(textValues(trimmed).trim).toEqual([true]);
  const date = withDate(trimmed, { trim: false });
  expect(textValues(date).trim).toEqual([true, false]);
  expect(textValues(changeText(date, { trim: true })).trim).toEqual([true]);
  const rect = { x: 0, y: 0, w: 300, h: 200 };
  // Without parts, but all of it is text.
  const greeting = createCard("greeting", rect);
  expect(textValues(greeting).trim).toEqual([false]);
  expect(textValues(changeText(greeting, { trim: true })).trim).toEqual([true]);
  // Other widgets can't be trimmed.
  expect(textValues(createCard("note", rect)).trim).toEqual([]);
});

const searchCard = (icon: SearchIcon = "magnifier") => {
  const card = createCard("search", { x: 0, y: 0, w: 492, h: 54 });
  return { ...card, data: { ...card.data, icon } } as CardOf<"search">;
};

it("search: the icon has the card's main color, unless it is a logo", () => {
  const card = searchCard();
  card.style.text = { ...card.style.text, accent: "#ffc857" };
  const { color } = card.style.text;
  expect(cardLook(card, "icon").color).toBe("#ffc857");
  expect(cardLook(card, "text").color).toBe(color);
  expect(textValues(card).color).toEqual(["#ffc857", color]);
  const own = searchCard("bing");
  own.style.text = card.style.text;
  expect(hasColor(own, "icon")).toBe(false);
  expect(textValues(own).color).toEqual([color]);
});

it("search: only the text has a font, an alignment and lines", () => {
  const card = searchCard();
  const { font, align } = card.style.text;
  card.data.parts = card.data.parts.map((p) => ({
    ...p,
    own:
      p.id === "text"
        ? { font: "Arial", align: "end", lineHeight: 150, trim: true }
        : {},
  }));
  expect([font, align]).not.toEqual(["Arial", "end"]);
  expect(textValues(card)).toMatchObject({
    font: ["Arial"],
    align: ["end"],
    lineHeight: [150],
    trim: [true],
  });
});

it("search: the icon can go last, and the box stays without its placeholder", () => {
  const card = searchCard();
  card.data.parts = movePart(card, 0, 1);
  expect(card.data.parts).toEqual([
    { id: "text", visible: true, own: {} },
    { id: "icon", visible: true, own: {} },
  ]);
  card.data.parts = card.data.parts.map((p) => ({ ...p, visible: false }));
  expect(shownParts(card).map((p) => p.id)).toEqual(["text"]);
});

const systemCard = (look: SystemLook, accent = "") => {
  const card = createCard("system", { x: 0, y: 0, w: 240, h: 156 });
  const text = { ...card.style.text, accent };
  return {
    ...card,
    style: { ...card.style, text },
    data: { ...card.data, look },
  } as CardOf<"system">;
};

it("system: the processor has the main color, and memory only in the graph", () => {
  const { color } = systemCard("cores").style.text;
  expect(cardLook(systemCard("cores", "#ffc857"), "cpu").color).toBe("#ffc857");
  expect(cardLook(systemCard("cores", "#ffc857"), "ram").color).toBe(color);
  expect(cardLook(systemCard("graph", "#ffc857"), "ram").color).toBe("#ffc857");
  // Blue until a color is chosen.
  expect(cardLook(systemCard("cores"), "cpu").color).not.toBe(color);
});

it("system: a text color chosen for the card reaches both parts", () => {
  const green = changeText(systemCard("cores"), { color: "#00ff00" });
  expect(textValues(green).color).toEqual(["#00ff00"]);
});

it("system: the LED look has its own font, the hardware look is a row", () => {
  expect(hasFont(systemCard("led"), "cpu")).toBe(false);
  expect(hasFont(systemCard("cores"), "cpu")).toBe(true);
  expect(isRow(systemCard("hardware"))).toBe(true);
  expect(isRow(systemCard("cores"))).toBe(false);
});

it("system: the LED look still shows the card's font, which its names have", () => {
  const card = systemCard("led");
  const { font, weight } = card.style.text;
  expect(textValues(card)).toMatchObject({ font: [font], weight: [weight] });
});

const countdown = (
  gapY: number | null = null,
  look: CountdownLook = "number",
) => {
  const card = createCard("countdown", { x: 0, y: 0, w: 240, h: 156 });
  const text = { ...card.style.text, valign: "center" };
  return {
    ...card,
    style: { ...card.style, gapY, text },
    data: { ...card.data, look },
  } as CardOf<"countdown">;
};
/** The same countdown with other parts. */
const having = (
  card: CardOf<"countdown">,
  parts: CardOf<"countdown">["data"]["parts"],
) => ({ ...card, data: { ...card.data, parts } });

it("countdown: at both ends of the card until it has a gap", () => {
  expect(places(countdown())).toEqual(["start", "end"]);
  expect(textValues(countdown()).valign).toEqual(["start", "end"]);
  expect(places(countdown(10))).toEqual(["center", "center"]);
});

it("countdown: trading places leaves nothing changed on the parts", () => {
  const card = countdown();
  const parts = movePart(card, 0, 1);
  expect(parts).toEqual([
    { id: "count", visible: true, own: {} },
    { id: "event", visible: true, own: {} },
  ]);
  expect(places(having(card, parts))).toEqual(["start", "end"]);
});

it("countdown: placed by the card's text, also from both ends", () => {
  for (const valign of ["start", "center", "end"] as const) {
    const card = changeText(countdown(), { valign }) as CardOf<"countdown">;
    expect(places(card)).toEqual([valign, valign]);
    expect(textValues(card).valign).toEqual([valign]);
  }
  // With a gap, the parts simply follow.
  const apart = changeText(countdown(10), { valign: "end" });
  expect(apart.data).toEqual(countdown(10).data);
  // Other changes don't bring them together.
  const big = changeText(countdown(), { size: 150 }) as CardOf<"countdown">;
  expect(places(big)).toEqual(["start", "end"]);
});

it("countdown: a part placed apart goes back to its end", () => {
  const card = countdown();
  const moved = having(card, placePart(card, 1, "center"));
  expect(places(moved)).toEqual(["start", "center"]);
  expect(resetPart(moved, 1)).toEqual(card.data.parts);
});

it("countdown: the title is semibold, or as bold as its card", () => {
  const card = countdown();
  expect(cardLook(card, "event").weight).toBe(600);
  const bold = changeText(card, { weight: 800 }) as CardOf<"countdown">;
  expect(cardLook(bold, "event").weight).toBe(800);
  expect(textValues(card).weight).toEqual([card.style.text.weight]);
});

it("countdown: the boxes of a timer fill their card", () => {
  expect(hasAlign(countdown(null, "timer"), "count")).toBe(false);
  expect(hasAlign(countdown(null, "number"), "count")).toBe(true);
});

it("countdown: the parts of a list have fixed places, and follow the card", () => {
  const list = countdown(null, "list");
  const { align, valign, weight } = list.style.text;
  expect(hasParts(list)).toBe(true);
  expect(hasAlign(list, "event")).toBe(false);
  expect(hasValign(list)).toBe(false);
  expect(cardLook(list, "event").weight).toBe(weight);
  expect(textValues(list)).toMatchObject({ align: [align], valign: [valign] });
  // Nothing is left on the parts, which have no buttons to undo it.
  const top = changeText(list, { valign: "start", align: "end" });
  expect(top.data).toEqual(list.data);
  expect(textValues(top)).toMatchObject({ align: ["end"], valign: ["start"] });
});

it("countdown: a gap is for what is shown, in a list also between its rows", () => {
  const oneHidden = (look: CountdownLook) => {
    const card = countdown(null, look);
    const [event, count] = card.data.parts;
    return having(card, [event, { ...count, visible: false }]);
  };
  expect(hasGap(countdown())).toBe(true);
  expect(hasGap(oneHidden("number"))).toBe(false);
  expect(hasGap(oneHidden("list"))).toBe(true);
});

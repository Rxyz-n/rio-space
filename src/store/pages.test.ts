import { beforeEach, describe, expect, it, vi } from "vitest";

import { solid } from "@/model/constants";
import { toSaved } from "@/model/doc";
import { freeName } from "@/model/pages";
import { blankPage, createCard } from "@/model/templates";
import type { Card, Doc } from "@/model/types";

/** Resolves when images are done loading. */
const images = vi.hoisted(() => ({ loaded: Promise.resolve() }));
const removeUnused = vi.hoisted(() => vi.fn(async (_used: string[]) => {}));
vi.mock("@/services/images", () => ({
  preload: () => images.loaded,
  decodeFrame: async () => {},
  decodeImages: async () => {},
  framePicture: () => ({ url: "" }),
  removeUnused,
  shareImages: (clean: () => Promise<void>) => clean(),
}));

type Changes = Record<string, { newValue?: unknown }>;

/** chrome.storage.local, shared by every tab. Values are copied, and events also reach the tab that saved. */
let saved: Record<string, unknown>;
let listeners: ((changes: Changes) => void)[];
const local = {
  get: vi.fn(async (key: string) => structuredClone({ [key]: saved[key] })),
  set: vi.fn(async (items: Record<string, unknown>) => {
    Object.assign(saved, structuredClone(items));
    for (const [key, newValue] of Object.entries(items))
      for (const fn of listeners) fn({ [key]: structuredClone({ newValue }) });
  }),
  remove: async (key: string) => {
    delete saved[key];
    for (const fn of listeners) fn({ [key]: {} });
  },
  onChanged: {
    addListener: (fn: (changes: Changes) => void) => listeners.push(fn),
  },
};

const webStorage = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
};

/** Opens a tab: its own copy of the store. `session` is kept to reload it. */
async function openTab(session = webStorage()) {
  vi.stubGlobal("sessionStorage", session);
  vi.resetModules();
  const store = await import("./index");
  await store.init();
  return { ...store, session };
}

/** Changes the gap, which is enough to tell layouts apart. */
const setGap = (gapX: number) => (doc: Doc) => ({
  ...doc,
  frame: { ...doc.frame, gapX },
});
const gapOf = (key: string) => (saved[key] as Doc | undefined)?.frame.gapX;
const build = (): Doc => ({
  ...blankPage(),
  cards: [
    createCard("clock", { x: 0, y: 0, w: 300, h: 200 }),
    createCard("note", { x: 320, y: 0, w: 300, h: 200 }),
  ],
});
const withImage = (image: string): Doc => {
  const doc = build();
  // As saved: without the built-in components.
  doc.components = [];
  doc.frame = {
    ...doc.frame,
    fills: [
      solid("#112233"),
      {
        type: "image",
        image,
        fit: "fill",
        x: 50,
        y: 50,
        blur: 0,
        scale: 100,
        contrast: 100,
        opacity: 100,
        visible: true,
      },
    ],
  };
  return doc;
};
const settle = () => vi.advanceTimersByTimeAsync(1000);

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  saved = {};
  listeners = [];
  vi.stubGlobal("chrome", { storage: { local } });
  vi.stubGlobal("localStorage", webStorage());
  vi.stubGlobal("innerWidth", 1440);
  vi.stubGlobal("innerHeight", 810);
  vi.stubGlobal("addEventListener", () => {});
  vi.stubGlobal("document", { addEventListener: () => {} });
});

describe("freeName", () => {
  it("adds the first free number to a name in use", () => {
    const pages = ["Work", "Work 2"].map((name, i) => ({ id: `${i}`, name }));
    expect(freeName("Home", pages)).toBe("Home");
    expect(freeName("Work", pages)).toBe("Work 3");
  });

  it("cuts a long name to leave room for what makes it another one", () => {
    const [long, copy] = ["a".repeat(30), `${"a".repeat(25)} copy`];
    const pages = [{ id: "a", name: long }];
    expect(freeName(long, pages, " copy")).toBe(copy);
    expect(freeName(long, [...pages, { id: "b", name: copy }], " copy")).toBe(
      `${"a".repeat(23)} copy 2`,
    );
  });
});

describe("pages", () => {
  it("a new tab gets what another tab saves while its images load", async () => {
    const tab = await openTab();
    let done = () => {};
    images.loaded = new Promise((resolve) => {
      done = resolve;
    });
    const opening = openTab();
    await settle();
    tab.write(setGap(33));
    await settle();
    done();
    expect((await opening).getDoc().frame.gapX).toBe(33);
  });

  it("turns the layout saved before there were pages into the first page", async () => {
    const doc = setGap(33)(build());
    saved.canvas = toSaved(doc);
    const before = structuredClone(saved);
    const tab = await openTab();
    expect(tab.getDoc()).toEqual(doc);
    expect(tab.getPages()).toEqual([{ id: tab.getPage(), name: "Page 1" }]);
    await settle();
    expect(saved).toEqual(before);

    await tab.createPage("Work", build());
    expect(saved.canvas).toEqual(before.canvas);
    await tab.openPage(tab.getPages()[0].id);
    expect(tab.getDoc()).toEqual(doc);
  });

  it("starts with one blank page on the first run", async () => {
    const tab = await openTab();
    expect(tab.getPages()).toHaveLength(1);
    expect(tab.getDoc().cards).toEqual([]);
  });

  it("saves a change made right before opening another page, to its own page", async () => {
    const tab = await openTab();
    const first = tab.getPage();
    await tab.createPage("Work", setGap(20)(build()));
    const work = tab.getPage();
    tab.setEditing(true);
    tab.commit(setGap(21));
    await tab.openPage(first);
    await settle();
    expect(gapOf(`page.${work}`)).toBe(21);
    expect(gapOf("canvas")).not.toBe(21);
    await tab.openPage(work);
    expect(tab.getDoc().frame.gapX).toBe(21);
  });

  it("keeps the cards of a copied page in the copies of their Groups", async () => {
    const tab = await openTab();
    const doc = build();
    const [group, note] = doc.cards;
    doc.cards = [
      { ...group, type: "group", data: {} } as Card,
      { ...note, group: group.id },
    ];
    await tab.createPage("Work", doc);
    const { cards } = tab.getDoc();
    expect(cards[0].id).not.toBe(group.id);
    expect(cards[1].group).toBe(cards[0].id);
  });

  it("saves what is typed while another page is loading", async () => {
    const tab = await openTab();
    const first = tab.getPage();
    await tab.createPage("Work", build());
    const work = tab.getPage();
    const opening = tab.openPage(first);
    tab.write(setGap(22));
    await opening;
    expect(gapOf(`page.${work}`)).toBe(22);
    expect(tab.getDoc().frame.gapX).not.toBe(22);
  });

  it("shows the page asked for last", async () => {
    const tab = await openTab();
    const first = tab.getPage();
    await tab.createPage("Work", build());
    const work = tab.getPage();
    await Promise.all([tab.openPage(first), tab.openPage(work)]);
    expect(tab.getPage()).toBe(work);
  });

  it("skips a page when another is asked for before the browser shows it", async () => {
    const tab = await openTab();
    const first = tab.getPage();
    await tab.createPage("Work", build());
    const work = tab.getPage();
    await tab.createPage("Games", build());
    const games = tab.getPage();
    /** Shows the pages, which the browser does a little later. */
    const shows: (() => void)[] = [];
    vi.stubGlobal("document", {
      documentElement: { style: { setProperty: () => {} } },
      startViewTransition: (update: () => void) => ({
        ready: Promise.reject(new Error("Skipped")),
        updateCallbackDone: new Promise<void>((done) =>
          shows.push(() => {
            update();
            done();
          }),
        ),
      }),
    });
    const toFirst = tab.openPage(first);
    await vi.waitFor(() => expect(shows).toHaveLength(1));
    const toWork = tab.openPage(work);
    shows[0]();
    await toFirst;
    expect(tab.getPage()).toBe(games);
    await vi.waitFor(() => expect(shows).toHaveLength(2));
    shows[1]();
    await toWork;
    expect(tab.getPage()).toBe(work);
  });

  it("keeps undo within a page", async () => {
    const tab = await openTab();
    const first = tab.getPage();
    await tab.createPage("Work", build());
    const work = tab.getPage();
    tab.setEditing(true);
    tab.commit(setGap(30));
    tab.commit(setGap(31));
    tab.undo();
    expect([tab.canUndo(), tab.canRedo()]).toEqual([true, true]);
    await tab.openPage(first);
    expect([tab.canUndo(), tab.canRedo()]).toEqual([false, false]);
    const doc = tab.getDoc();
    tab.undo();
    tab.redo();
    expect(tab.getDoc()).toBe(doc);
    await tab.openPage(work);
    expect(tab.canUndo()).toBe(false);
    expect(tab.getDoc().frame.gapX).toBe(30);
  });

  it("puts cards back when the padding returns to where a run of changes began", async () => {
    const tab = await openTab();
    const { setSpacing } = await import("./actions");
    const doc = build();
    doc.cards = [createCard("clock", { x: 12, y: 12, w: 1416, h: 786 })];
    await tab.createPage("Work", doc);
    const places = () => tab.getDoc().cards.map(({ x, w }) => [x, w]);
    const pad = (n: number) => setSpacing({ padding: [n, n, n, n] }, "padding");
    pad(1000);
    expect(places()).toEqual([[1000, 24]]);
    pad(30);
    expect(places()).toEqual([[30, 1380]]);
    pad(12);
    expect(places()).toEqual([[12, 1416]]);
    pad(40);
    tab.undo();
    expect(places()).toEqual([[12, 1416]]);
    expect(tab.canUndo()).toBe(false);
  });

  it("keeps tabs on different pages apart, and tabs on the same page in step", async () => {
    const a = await openTab();
    const first = a.getPage();
    const b = await openTab();
    await b.createPage("Work", build());
    expect(a.getPages()).toEqual(b.getPages());
    expect(a.getPage()).toBe(first);

    a.write(setGap(40));
    b.write(setGap(41));
    await settle();
    expect(a.getDoc().frame.gapX).toBe(40);
    expect(b.getDoc().frame.gapX).toBe(41);
    expect(gapOf("canvas")).toBe(40);
    expect(gapOf(`page.${b.getPage()}`)).toBe(41);

    await b.openPage(first);
    expect(b.getDoc().frame.gapX).toBe(40);
    a.write(setGap(42));
    await settle();
    expect(b.getDoc().frame.gapX).toBe(42);
  });

  it("takes in what another tab saved during an editing session that changed nothing", async () => {
    const a = await openTab();
    const b = await openTab();
    a.setEditing(true);
    b.write(setGap(50));
    await settle();
    expect(a.getDoc().frame.gapX).toBe(12);
    a.setEditing(false);
    expect(a.getDoc().frame.gapX).toBe(50);

    // Changed here afterwards: this tab's own layout stays.
    a.setEditing(true);
    b.write(setGap(60));
    await settle();
    a.commit(setGap(70));
    a.setEditing(false);
    await settle();
    expect(a.getDoc().frame.gapX).toBe(70);
    expect(gapOf("canvas")).toBe(70);
    expect(b.getDoc().frame.gapX).toBe(70);
  });

  it("opens the page used last in a new tab, and a tab's own page when it reloads", async () => {
    const a = await openTab();
    const first = a.getPage();
    const b = await openTab();
    await b.createPage("Work", build());
    expect((await openTab()).getPage()).toBe(b.getPage());
    expect((await openTab(a.session)).getPage()).toBe(first);
  });

  it("gives a copy its own cards", async () => {
    saved.canvas = toSaved(build());
    const tab = await openTab();
    const original = tab.getDoc();
    await tab.createPage("Copy", original);
    const copy = tab.getDoc();
    const ids = new Set([...original.cards, ...copy.cards].map((c) => c.id));
    expect(ids.size).toBe(original.cards.length * 2);
    expect(copy.frame).toEqual(original.frame);
  });

  it("renames a page, but not to nothing", async () => {
    const tab = await openTab();
    const id = tab.getPage();
    await tab.renamePage(id, "  Home ");
    expect(tab.getPages()).toEqual([{ id, name: "Home" }]);
    await tab.renamePage(id, "  ");
    expect(tab.getPages()).toEqual([{ id, name: "Home" }]);
    expect((await openTab()).getPages()).toEqual([{ id, name: "Home" }]);
  });

  it("deletes a page for good, even with a change not saved yet", async () => {
    const tab = await openTab();
    const first = tab.getPage();
    await tab.createPage("Work", build());
    const work = tab.getPage();
    tab.write(setGap(50));
    await tab.deletePage(work);
    await settle();
    expect(tab.getPage()).toBe(first);
    expect(saved).not.toHaveProperty(`page.${work}`);
    expect((await openTab()).getPage()).toBe(first);
  });

  it("can delete the first page, but never the last one left", async () => {
    saved.canvas = toSaved(build());
    const tab = await openTab();
    const first = tab.getPage();
    await tab.createPage("Work", build());
    const work = tab.getPage();
    await tab.deletePage(first);
    expect(saved).not.toHaveProperty("canvas");
    await tab.deletePage(work);
    expect(tab.getPages()).toEqual([{ id: work, name: "Work" }]);
    expect(saved).toHaveProperty(`page.${work}`);
    expect((await openTab()).getPage()).toBe(work);
  });

  it("leaves a page deleted in another tab, without bringing it back", async () => {
    const a = await openTab();
    const first = a.getPage();
    await a.createPage("Work", build());
    const work = a.getPage();
    const b = await openTab();
    a.setEditing(true);
    a.commit(setGap(60));
    await b.deletePage(work);
    await settle();
    expect(a.getPage()).toBe(first);
    expect(saved).not.toHaveProperty(`page.${work}`);
    a.write(setGap(61));
    await settle();
    expect(gapOf("canvas")).toBe(61);
  });

  it("keeps each page's background for the next tab, unless it has an image", async () => {
    const background = (id: string) =>
      localStorage.getItem(`ui.background.${id}`);
    const paint = (color: string) => (doc: Doc) => ({
      ...doc,
      frame: { ...doc.frame, fills: [solid(color)] },
    });
    const tab = await openTab();
    const first = tab.getPage();
    tab.write(paint("#112233"));
    await settle();
    expect(background(first)).toContain("#112233");

    await tab.createPage("Work", paint("#445566")(build()));
    const work = tab.getPage();
    expect(background(work)).toContain("#445566");
    expect(background(first)).toContain("#112233");

    tab.write(() => withImage("work-image"));
    await settle();
    expect(background(work)).toBeNull();

    tab.write(paint("#778899"));
    await settle();
    await tab.deletePage(work);
    await settle();
    expect(background(work)).toBeNull();
  });

  it("keeps the images of every page", async () => {
    saved.canvas = toSaved(withImage("first-image"));
    const tab = await openTab();
    await tab.createPage("Work", withImage("work-image"));
    removeUnused.mockClear();
    await openTab();
    await settle();
    expect(removeUnused).toHaveBeenCalledTimes(1);
    expect(removeUnused.mock.calls[0][0].sort()).toEqual([
      "first-image",
      "work-image",
    ]);
  });

  it("cleans up images even if a page was never changed, so never saved", async () => {
    const tab = await openTab();
    await tab.createPage("Work", withImage("work-image"));
    expect(saved).not.toHaveProperty("canvas");
    removeUnused.mockClear();
    await openTab();
    await settle();
    expect(removeUnused.mock.calls).toEqual([[["work-image"]]]);
  });

  it("deletes no image when a page or the list of pages can't be read", async () => {
    saved.canvas = toSaved(build());
    const tab = await openTab();
    await tab.createPage("Work", withImage("work-image"));
    const work = `page.${tab.getPage()}`;
    await tab.openPage(tab.getPages()[0].id);
    await settle();
    removeUnused.mockClear();

    const good = saved[work];
    saved[work] = "damaged";
    await openTab();
    await settle();
    expect(removeUnused).not.toHaveBeenCalled();

    saved[work] = good;
    for (const pages of ["damaged", { list: [] }]) {
      saved.pages = pages;
      await openTab();
      await settle();
      expect(removeUnused).not.toHaveBeenCalled();
    }
  });

  it("stays on the page when another one can't be loaded", async () => {
    const tab = await openTab();
    const first = tab.getPage();
    await tab.createPage("Work", build());
    const work = tab.getPage();
    local.get.mockRejectedValueOnce(new Error("storage"));
    await expect(tab.openPage(first)).rejects.toThrow("storage");
    expect(tab.getPage()).toBe(work);
  });
});

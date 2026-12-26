import {
  imageIds,
  lookImageIds,
  parseDoc,
  shownFrames,
  shownImageIds,
  toSaved,
} from "@/model/doc";
import { followGroups } from "@/model/group";
import { lockOf, settle, withLock } from "@/model/lock";
import { cleanName, FIRST_PAGE, parsePages } from "@/model/pages";
import { blankPage } from "@/model/templates";
import type { Doc, Page } from "@/model/types";
import {
  decodeFrame,
  decodeImages,
  framePicture,
  preload,
  removeUnused,
  shareImages,
} from "@/services/images";
import * as platform from "@/services/platform";
import { isEqual, newId } from "@/utils";
import { fillsCss } from "@/utils/style";

const HISTORY_LIMIT = 100;
const MERGE_MS = 1000;
const SAVE_MS = 300;

/** Where the list of pages is saved: { list, rev }. */
const PAGES_KEY = "pages";
/** Where a page's layout is saved. The first page keeps the key used before there were others. The prototype used 'layout'; that old data is left alone. */
const keyOf = (id: string) => (id === FIRST_PAGE.id ? "canvas" : `page.${id}`);

/** Goes with everything this tab saves, so it can ignore its own changes. */
const rev = newId();

/** The window. A tab opened in the background may not have a size yet. */
export const windowSize = () => ({
  W: innerWidth || screen.availWidth,
  H: innerHeight || screen.availHeight,
});

let pages = [FIRST_PAGE];
/** Id of the page this tab shows; `doc` is its layout. */
let page = FIRST_PAGE.id;
/** Counts calls to openPage, so only the last one takes effect. */
let opening = 0;
let doc: Doc;
let past: Doc[] = [];
let future: Doc[] = [];
/** A run of consecutive changes with the same key (scrubbing, typing) merges into one undo step. */
let gesture: { key: string; at: number; base: Doc } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let locked = false;
/** What another tab saved while this one was being edited, until this one saves over it. */
let missed: Doc | null = null;
/** A field is being dragged: its changes become one undo step, saved on release. */
let held = false;
let onSaveError = () => {};

const listeners = new Set<() => void>();
const emit = () => {
  for (const fn of listeners) fn();
};

export async function init() {
  let stored: Doc | null = null;
  try {
    pages = parsePages(await platform.load(PAGES_KEY)) ?? pages;
    const last = platform.lastPage();
    page = (pages.find((p) => p.id === last) ?? pages[0]).id;
    stored = parseDoc(await platform.load(keyOf(page)));
  } catch (err) {
    console.error("Couldn't read the saved layout", err);
  }
  shareImages(removeUnusedImages);
  platform.rememberPage(page);
  doc = stored ?? blankPage();
  rememberBackground();
  platform.onChange((key, value) => {
    if ((value as { rev?: string }).rev === rev) return;
    if (key === PAGES_KEY) return showPages(parsePages(value) ?? pages);
    if (key !== keyOf(page)) return;
    const next = parseDoc(value);
    if (!next) return;
    // While this tab is being edited, it takes priority.
    if (locked) {
      missed = next;
      return;
    }
    clearTimeout(timer);
    timer = undefined;
    doc = next;
    clearHistory();
    emit();
  });
  addEventListener("pagehide", flush);
  document.addEventListener(
    "visibilitychange",
    () => document.hidden && flush(),
  );
  // Last: another tab can save while they load.
  await loadImages(doc);
}

/** For the next tab that opens on this page. */
const rememberBackground = () =>
  platform.rememberBackground(page, fillsCss(doc.frame.fills));

/** Gets a page's images ready. Frames are also decoded, or they would appear just after their cards. */
async function loadImages(layout: Doc) {
  await preload(lookImageIds(layout));
  await Promise.allSettled(
    shownFrames(layout).map(({ border, radius }) =>
      decodeFrame(framePicture(border, radius).url),
    ),
  );
}

/** The layout of every page: null for one that can't be read, or for all when their list can't. */
async function savedDocs(): Promise<(Doc | null)[] | null> {
  // Read again: a tab that has just closed may have saved since this one started.
  const savedList = await platform.load(PAGES_KEY);
  const list = savedList ? parsePages(savedList) : [FIRST_PAGE];
  if (!list) return null;
  const saved = await Promise.all(
    list.map(({ id }) => platform.load(keyOf(id))),
  );
  // A page never changed isn't saved yet, and has no images.
  return saved.filter((raw) => raw !== undefined).map(parseDoc);
}

/** Deletes images no page uses. If a page or the list of pages can't be read, keeps every image. */
async function removeUnusedImages() {
  const docs = await savedDocs();
  if (docs?.every((d) => d !== null))
    await removeUnused(docs.flatMap(imageIds));
}

/** The music players of every page that have songs, each with its page's colors. */
export async function musicCards() {
  const docs = (await savedDocs()) ?? [];
  return docs.flatMap((doc) =>
    doc
      ? doc.cards.flatMap((card) =>
          card.type === "music" && card.data.songs.length
            ? [{ card, palette: doc.palette }]
            : [],
        )
      : [],
  );
}

export const getDoc = () => doc;
export const getPages = () => pages;
export const getPage = () => page;
export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;

/** Calls `fn` on every change. Returns a function to unsubscribe. */
export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function clearHistory() {
  past = [];
  future = [];
  gesture = null;
}

function flush() {
  if (held || timer === undefined) return;
  clearTimeout(timer);
  timer = undefined;
  missed = null;
  // Deleted, maybe in another tab: saving would bring its layout back.
  if (!pages.some((p) => p.id === page)) return;
  platform.save(keyOf(page), { ...toSaved(doc), rev }).catch((err) => {
    console.error("Couldn't save the layout", err);
    onSaveError();
  });
  rememberBackground();
}

function set(next: Doc) {
  doc = next;
  clearTimeout(timer);
  timer = setTimeout(flush, SAVE_MS);
  emit();
}

/** An undoable change. The callback gets the current Doc and the Doc from the start of the run of changes with the same `key`. `follows`: whether the cards in a Group that changes size go with its edges. */
export function commit(
  change: (current: Doc, base: Doc) => Doc,
  key = "",
  follows = true,
) {
  const now = Date.now();
  const merging =
    !!key && gesture?.key === key && (held || now - gesture.at < MERGE_MS);
  const base = merging ? gesture!.base : doc;
  const asked = change(doc, base);
  // Choosing what is already there is nothing to undo.
  if (isEqual(asked, doc)) return;
  const changed = follows ? followGroups(asked, doc, base) : asked;
  // Stuck stickers go where their cards now are, and cards leave a Group that is gone.
  const cards = settle(changed.cards);
  const next = cards === changed.cards ? changed : { ...changed, cards };
  if (!merging) past = [...past, doc].slice(-HISTORY_LIMIT);
  future = [];
  gesture = key ? { key, at: now, base } : null;
  set(next);
}

/** Call when a drag on a field starts, i.e. when the field captures the pointer. Ends by itself on release. Called again in the same drag, it changes nothing. */
export function holdDrag() {
  if (held) return;
  held = true;
  gesture = null;
  addEventListener("lostpointercapture", releaseDrag, { once: true });
}

function releaseDrag() {
  held = false;
  gesture = null;
  flush();
}

/** A change made during normal use (typing a note): not added to the undo history. */
export function write(change: (current: Doc) => Doc) {
  clearHistory();
  set(change(doc));
}

export function undo() {
  const prev = past.at(-1);
  if (!prev) return;
  past = past.slice(0, -1);
  future = [doc, ...future];
  gesture = null;
  set(prev);
}

export function redo() {
  const next = future[0];
  if (!next) return;
  future = future.slice(1);
  past = [...past, doc];
  gesture = null;
  set(next);
}

/** Starts or ends an editing session; each session has its own undo history. */
export function setEditing(on: boolean) {
  locked = on;
  clearHistory();
  if (!on) {
    flush();
    // Unless a change of this tab is still waiting to be saved. Without this, its next one would undo the other tab's.
    if (missed && timer === undefined) doc = missed;
    missed = null;
  }
  emit();
}

/** Shows another page, after saving this one and ending its editing session. Rejects if the page can't be loaded. */
export async function openPage(id: string) {
  const turn = ++opening;
  if (id === page) return;
  const next = parseDoc(await platform.load(keyOf(id))) ?? blankPage();
  await loadImages(next);
  // The background too, or the old page would fade into a dark one.
  await decodeImages(shownImageIds(next.frame.fills));
  if (turn !== opening) return;
  const at = (id: string) => pages.findIndex((p) => p.id === id);
  // A deleted page no longer has a place in the list to come from.
  const side = at(page) < 0 ? 0 : Math.sign(at(id) - at(page));
  await platform.switchView(side, () => {
    if (turn !== opening) return;
    held = false;
    // Only now, since this page could still change while the other one was loading.
    flush();
    locked = false;
    missed = null;
    clearHistory();
    page = id;
    doc = next;
    platform.rememberPage(id);
    rememberBackground();
    emit();
  });
}

/** Uses a new list of pages, and leaves this tab's page if it was deleted. */
function showPages(list: Page[]) {
  pages = list;
  if (pages.some((p) => p.id === page)) return emit();
  // Emits once the other page shows: until then the toolbar would have no name for this one.
  openPage(pages[0].id).catch((err) => {
    console.error("Couldn't open the page", err);
    emit();
  });
}

/** Starts from the saved list, since another tab may have just changed it. */
async function changePages(change: (list: Page[]) => Page[]) {
  const list = change(parsePages(await platform.load(PAGES_KEY)) ?? pages);
  await platform.save(PAGES_KEY, { list, rev });
  return list;
}

/** Adds a page with this layout and opens it. */
export async function createPage(name: string, layout: Doc) {
  const id = newId();
  // New card ids, so a copy of a page shares none with the original. Stickers stay stuck to the same cards, and cards stay in the same Groups.
  const ids = new Map(layout.cards.map((c) => [c.id, newId()]));
  const cards = layout.cards.map((c) => {
    const lock = lockOf(c);
    const copy = {
      ...c,
      id: ids.get(c.id)!,
      group: c.group && ids.get(c.group)!,
    };
    return lock ? withLock(copy, { ...lock, card: ids.get(lock.card)! }) : copy;
  });
  await platform.save(keyOf(id), { ...toSaved({ ...layout, cards }), rev });
  const added = { id, name: cleanName(name) || "Page" };
  showPages(await changePages((list) => [...list, added]));
  await openPage(id);
}

export async function renamePage(id: string, name: string) {
  const next = cleanName(name);
  if (!next) return;
  showPages(
    await changePages((list) =>
      list.map((p) => (p.id === id ? { ...p, name: next } : p)),
    ),
  );
}

/** Deletes a page for good. The last one left stays. */
export async function deletePage(id: string) {
  const list = await changePages((list) =>
    list.length > 1 ? list.filter((p) => p.id !== id) : list,
  );
  showPages(list);
  if (list.some((p) => p.id === id)) return;
  platform.rememberBackground(id, "");
  await platform.remove(keyOf(id));
}

/** Calls `fn` when saving fails. Returns a function to unsubscribe. */
export function handleSaveError(fn: () => void) {
  onSaveError = fn;
  return () => {
    onSaveError = () => {};
  };
}

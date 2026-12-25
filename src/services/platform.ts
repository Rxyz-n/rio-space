import type { Battery } from "@/components/widgets/battery/model";
import type { Reading } from "@/components/widgets/cpu-ram/model";

/** The only layer that touches browser APIs: chrome.* in the extension, localStorage on the web. */
const isExtension = typeof chrome !== "undefined" && !!chrome.storage?.local;

export async function load(key: string): Promise<unknown> {
  if (isExtension) return (await chrome.storage.local.get(key))[key];
  const text = localStorage.getItem(key);
  return text ? JSON.parse(text) : undefined;
}

export async function save(key: string, value: object): Promise<void> {
  if (isExtension) await chrome.storage.local.set({ [key]: value });
  else localStorage.setItem(key, JSON.stringify(value));
}

export async function remove(key: string): Promise<void> {
  if (isExtension) await chrome.storage.local.remove(key);
  else localStorage.removeItem(key);
}

/** Notifies when data is saved. In the extension, the event also fires in the tab that saved. */
export function onChange(cb: (key: string, value: unknown) => void) {
  if (isExtension) {
    chrome.storage.local.onChanged.addListener((changes) => {
      for (const [key, { newValue }] of Object.entries(changes))
        if (newValue) cb(key, newValue);
    });
  } else {
    addEventListener("storage", (e) => {
      // Saved UI state fires too, and isn't for the callback.
      if (e.key && !e.key.startsWith("ui.") && e.newValue)
        cb(e.key, JSON.parse(e.newValue));
    });
  }
}

// UI state (panel position, padding and gap locks): local to this machine, not part of the layout or the undo history.
// localStorage exists in both the extension and the web, and reads synchronously, so the panel doesn't jump on load.
export function loadUi<T>(key: string, fallback: T): T {
  try {
    const value: unknown = JSON.parse(
      localStorage.getItem(`ui.${key}`) ?? "null",
    );
    if (typeof value !== typeof fallback || value === null) return fallback;
    return typeof fallback === "object"
      ? { ...fallback, ...(value as Partial<T>) }
      : (value as T);
  } catch {
    return fallback;
  }
}

export const saveUi = (key: string, value: unknown) =>
  localStorage.setItem(`ui.${key}`, JSON.stringify(value));

/** Calls `fn` when another tab saves this UI state. Returns a function to stop. */
export function onUiChange(key: string, fn: () => void) {
  const listen = (e: StorageEvent) => e.key === `ui.${key}` && fn();
  addEventListener("storage", listen);
  return () => removeEventListener("storage", listen);
}

/** Id of the page this tab showed before a reload or Back; in a new tab, of the page opened last in any tab. */
export const lastPage = () =>
  sessionStorage.getItem("page") ?? loadUi("page", "");

export function rememberPage(id: string) {
  sessionStorage.setItem("page", id);
  saveUi("page", id);
}

/** Keeps a page's background as CSS for first-paint.js, which can't wait for the layout to load. "" forgets it. */
export function rememberBackground(id: string, css: string) {
  if (css) saveUi(`background.${id}`, css);
  else localStorage.removeItem(`ui.background.${id}`);
}

/** Runs `update`, which shows another page, and lets the old one fade into it: see ::view-transition in styles/motion.css. `side`: where the new one comes from, -1 left, 1 right, 0 neither. Resolves once `update` has run. */
export async function switchView(side: number, update: () => void) {
  // Not in every browser the web version may run in.
  if (!document.startViewTransition) return update();
  document.documentElement.style.setProperty("--side", `${side}`);
  const transition = document.startViewTransition(update);
  // Rejects when there is nothing to animate, like in a hidden tab; `update` still runs.
  transition.ready.catch(() => {});
  await transition.updateCallbackDone;
}

/** Searches with the engine chosen in Chrome's settings, in this tab. Google outside the extension. */
export function search(text: string) {
  if (isExtension) chrome.search.query({ text, disposition: "CURRENT_TAB" });
  else
    location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
}

/** Whether music plays in a hidden page of the extension, which stays when its tab closes. On the web, each tab plays its own. */
export const HIDDEN_PLAYER = isExtension;

let opening: Promise<void> | undefined;

/** Opens the hidden page that plays music, unless it is open. Chrome closes it after 30 seconds of silence. */
export const openPlayer = () =>
  (opening ??= createPlayer().finally(() => {
    opening = undefined;
  }));

async function createPlayer() {
  const open = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT" as chrome.runtime.ContextType],
  });
  if (open.length) return;
  await chrome.offscreen.createDocument({
    url: "player.html",
    reasons: ["AUDIO_PLAYBACK" as chrome.offscreen.Reason],
    justification: "Keeps the music playing when its new tab is closed.",
  });
}

export const openNewTab = () => chrome.tabs.create({});

/** Names of the fonts installed on this computer, in alphabetical order. Empty outside the extension. */
export async function readFonts(): Promise<string[]> {
  if (!isExtension) return [];
  const list = await chrome.fontSettings.getFontList();
  return [...new Set(list.map((f) => f.fontId))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/** Processor times and memory of the whole computer. null outside the extension. */
export async function readSystem(): Promise<Reading | null> {
  if (!isExtension) return null;
  const [{ processors }, memory] = await Promise.all([
    chrome.system.cpu.getInfo(),
    chrome.system.memory.getInfo(),
  ]);
  const threads = processors.map(({ usage }) => usage);
  const sum = (key: "idle" | "total") =>
    threads.reduce((n, t) => n + t[key], 0);
  return {
    idle: sum("idle"),
    total: sum("total"),
    threads,
    free: memory.availableCapacity,
    capacity: memory.capacity,
  };
}

/** Chrome's BatteryManager, missing from TypeScript's lib. */
interface BatteryManager extends EventTarget {
  level: number;
  charging: boolean;
  chargingTime: number;
  dischargingTime: number;
}
const BATTERY_EVENTS = [
  "levelchange",
  "chargingchange",
  "chargingtimechange",
  "dischargingtimechange",
];

/** Calls back with the battery now and on every change, or once with "none" where the browser doesn't tell. Returns how to stop. */
export function watchBattery(cb: (battery: Battery | "none") => void) {
  const nav = navigator as { getBattery?: () => Promise<BatteryManager> };
  let manager: BatteryManager | undefined;
  let stopped = false;
  const read = () =>
    manager &&
    cb({
      level: Math.round(manager.level * 100),
      charging: manager.charging,
      chargingTime: manager.chargingTime,
      dischargingTime: manager.dischargingTime,
    });
  if (!nav.getBattery) cb("none");
  else
    nav.getBattery().then(
      (m) => {
        if (stopped) return;
        manager = m;
        read();
        for (const e of BATTERY_EVENTS) m.addEventListener(e, read);
      },
      () => !stopped && cb("none"),
    );
  return () => {
    stopped = true;
    for (const e of BATTERY_EVENTS) manager?.removeEventListener(e, read);
  };
}

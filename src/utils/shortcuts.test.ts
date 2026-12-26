import { describe, expect, it } from "vitest";

import { isShortcut, SHORTCUTS, shortcutText } from "./shortcuts";

/** Names of the shortcuts a key press runs. */
const pressed = (key: string, mods: Partial<KeyboardEvent> = {}) => {
  const e = {
    key,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    ...mods,
  } as KeyboardEvent;
  return Object.entries(SHORTCUTS)
    .filter(([, shortcut]) => isShortcut(e, shortcut))
    .map(([name]) => name);
};
const ctrlKey = true;
const shiftKey = true;

describe("shortcuts", () => {
  it("match their keys, with Ctrl or ⌘, and with Caps Lock on", () => {
    expect(pressed("z", { ctrlKey })).toEqual(["undo"]);
    expect(pressed("z", { metaKey: true })).toEqual(["undo"]);
    expect(pressed("Z", { ctrlKey })).toEqual(["undo"]);
    expect(pressed("Z", { ctrlKey, shiftKey })).toEqual(["redo"]);
    expect(pressed("y", { ctrlKey })).toEqual(["redo"]);
    expect(pressed("e", { ctrlKey })).toEqual(["edit"]);
    expect(pressed("b", { ctrlKey })).toEqual(["togglePanel"]);
    expect(pressed("d", { ctrlKey })).toEqual(["duplicate"]);
    expect(pressed("c", { ctrlKey })).toEqual(["copy"]);
    expect(pressed("x", { ctrlKey })).toEqual(["cut"]);
    expect(pressed("v", { ctrlKey })).toEqual(["paste"]);
    expect(pressed("Delete")).toEqual(["delete"]);
    expect(pressed("Backspace")).toEqual(["delete"]);
    expect(pressed("Escape")).toEqual(["back", "cancelDrag"]);
    expect(pressed("ArrowUp")).toEqual(["nudge"]);
    expect(pressed("ArrowUp", { shiftKey })).toEqual(["nudge"]);
  });

  it("leave other keys alone, like the browser's own", () => {
    expect(pressed("z")).toEqual([]);
    expect(pressed("B", { ctrlKey, shiftKey })).toEqual([]);
    expect(pressed("D", { ctrlKey, shiftKey })).toEqual([]);
    expect(pressed("ArrowLeft", { altKey: true })).toEqual([]);
    expect(pressed("ArrowLeft", { ctrlKey })).toEqual([]);
  });

  it("are written the way each system does", () => {
    expect(shortcutText(SHORTCUTS.redo, false)).toBe("Ctrl+Shift+Z");
    expect(shortcutText(SHORTCUTS.redo, true)).toBe("⇧⌘Z");
    expect(shortcutText(SHORTCUTS.togglePanel, false)).toBe("Ctrl+B");
    expect(shortcutText(SHORTCUTS.delete, false)).toBe("Delete");
  });
});

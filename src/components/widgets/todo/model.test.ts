import { describe, expect, it } from "vitest";

import type { Task } from "@/model/types";
import {
  byUrgency,
  dueLabel,
  lateLabel,
  matches,
  parseTask,
  taskText,
  ticketTone,
} from "./model";

/** A Friday. */
const NOW = "2026-12-18";
const task = (patch: Partial<Task>): Task => ({
  id: "a",
  title: "Task",
  priority: 0,
  due: "",
  done: false,
  ...patch,
});

describe("parseTask", () => {
  it.each([
    ["@today", "2026-12-18"],
    ["@ Tomorrow", "2026-12-19"],
    ["@yesterday", "2026-12-17"],
    ["@sunday", "2026-12-20"],
    ["@thu", "2026-12-24"],
    ["@fri", "2026-12-25"],
    ["@25/12", "2026-12-25"],
    ["@18/12", "2026-12-18"],
    ["@1/1", "2027-01-01"],
    ["@1-2-2028", "2028-02-01"],
    ["@1 Jan", "2027-01-01"],
    ["@1 January 2028", "2028-01-01"],
    ["@Dec 25", "2026-12-25"],
    ["@5 sept 2026", "2026-09-05"],
  ])("reads the date %s", (text, due) => {
    expect(parseTask(`Pay ${text} rent`, NOW)).toEqual({
      title: "Pay rent",
      priority: 0,
      due,
    });
  });

  it.each(["@home", "@31/2", "@32 Jan", "@5 apples", "a@today.com", "@su"])(
    "leaves %s in the title",
    (text) => {
      expect(parseTask(`Go ${text}`, NOW)).toMatchObject({
        title: `Go ${text}`,
        due: "",
      });
    },
  );

  it("reads a weekday followed by a number", () => {
    expect(parseTask("Invite @sunday 3 people", NOW)).toMatchObject({
      title: "Invite 3 people",
      due: "2026-12-20",
    });
  });

  it("reads the priority", () => {
    expect(parseTask("Clean @home @today !1", NOW)).toEqual({
      title: "Clean @home",
      priority: 1,
      due: NOW,
    });
    expect(parseTask("Buy !10 eggs !1", NOW).title).toBe("Buy !10 eggs");
    expect(parseTask("!2 Reply", NOW)).toMatchObject({
      title: "Reply",
      priority: 2,
    });
    expect(parseTask("Reply ! @today", NOW)).toEqual({
      title: "Reply",
      priority: 1,
      due: NOW,
    });
    for (const title of ["Wow!", "Reply !4", "!important"])
      expect(parseTask(title, NOW)).toMatchObject({ title, priority: 0 });
  });

  it("gives back the same task after taskText", () => {
    for (const due of ["", "2025-09-05", "2027-01-01"]) {
      const { title, priority } = task({ priority: 3 });
      expect(parseTask(taskText(task({ priority, due })), NOW)).toEqual({
        title,
        priority,
        due,
      });
    }
  });
});

it.each([
  ["2026-12-17", "Yesterday"],
  ["2026-12-18", "Today"],
  ["2026-12-19", "Tomorrow"],
  ["2026-12-24", "Thursday"],
  ["2026-12-25", "25 Dec"],
  ["2026-12-16", "16 Dec"],
  ["2027-01-01", "1 Jan 2027"],
])("dueLabel: %s is %s", (due, label) => {
  expect(dueLabel(due, NOW)).toBe(label);
});

it("matches: the today filter includes late tasks, not done ones", () => {
  expect(matches(task({ due: NOW }), "today", NOW)).toBe(true);
  expect(matches(task({ due: "2026-12-01" }), "today", NOW)).toBe(true);
  expect(matches(task({ due: "2026-12-19" }), "today", NOW)).toBe(false);
  expect(matches(task({}), "today", NOW)).toBe(false);
  expect(matches(task({ due: NOW, done: true }), "today", NOW)).toBe(false);
});

it("byUrgency: priority, then date, done last", () => {
  const tasks = [
    task({ id: "done", priority: 1, done: true }),
    task({ id: "plain" }),
    task({ id: "dated", due: "2027-01-01" }),
    task({ id: "p2", priority: 2 }),
    task({ id: "p2 soon", priority: 2, due: NOW }),
    task({ id: "p1", priority: 1 }),
  ];
  expect(tasks.sort(byUrgency).map((t) => t.id)).toEqual([
    "p1",
    "p2 soon",
    "p2",
    "dated",
    "plain",
    "done",
  ]);
});

it.each([
  ["", ""],
  [NOW, ""],
  ["2026-12-19", ""],
  ["2026-12-17", "1 day late"],
  ["2026-11-30", "18 days late"],
])("lateLabel: %s is %s", (due, label) => {
  expect(lateLabel(due, NOW)).toBe(label);
});

it("ticketTone: done, then priority, then date", () => {
  const tone = (patch: Partial<Task>) => ticketTone(task(patch), NOW);
  expect(tone({ priority: 1, due: "2026-12-30", done: true })).toBe("");
  expect(tone({ priority: 1 })).toBe("alert");
  expect(tone({ priority: 1, due: "2026-12-01" })).toBe("alert");
  expect(tone({ priority: 2, due: NOW })).toBe("warning");
  expect(tone({ priority: 3, due: NOW })).toBe("accent");
  expect(tone({ due: NOW })).toBe("alert");
  expect(tone({ priority: 2, due: "2026-12-01" })).toBe("warning");
  expect(tone({ due: "2026-12-19" })).toBe("warning");
  expect(tone({ due: "2026-12-17" })).toBe("alert");
  expect(tone({ priority: 3 })).toBe("accent");
  expect(tone({})).toBe("");
  expect(tone({ due: "2026-12-20" })).toBe("accent");
});

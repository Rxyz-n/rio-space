import { describe, expect, it } from "vitest";

import type { StaminaGame } from "@/model/types";
import {
  amountAt,
  countedTo,
  fullAt,
  lengthText,
  newGame,
  refillOf,
  withTyped,
} from "./model";

const MINUTE = 60_000;
/** Friday, 16:08. */
const NOW = new Date(2026, 11, 25, 16, 8).getTime();
/** 200 at most, a point every 8 minutes. */
const resin = (amount: number, at = NOW): StaminaGame => ({
  ...newGame("g", "genshin", at),
  amount,
});

describe("amountAt", () => {
  it("adds a point each time its minutes are over, also with the tab closed", () => {
    expect(amountAt(resin(142), NOW)).toBe(142);
    expect(amountAt(resin(142), NOW + 8 * MINUTE - 1)).toBe(142);
    expect(amountAt(resin(142), NOW + 8 * MINUTE)).toBe(143);
    expect(amountAt(resin(142), NOW + 120 * MINUTE)).toBe(157);
  });

  it("stops at the most, and stays above it", () => {
    expect(amountAt(resin(199), NOW + 5000 * MINUTE)).toBe(200);
    expect(amountAt(resin(260), NOW + 5000 * MINUTE)).toBe(260);
  });

  it("goes by parts of a minute, and by the minutes that were set", () => {
    const sanity = newGame("g", "endfield", NOW);
    expect(amountAt(sanity, NOW + 72 * MINUTE)).toBe(10);
    const own = { ...newGame("g", "custom", NOW), minutes: 10 };
    expect(amountAt(own, NOW + 72 * MINUTE)).toBe(7);
    // Those of a known game can be changed too.
    expect(amountAt({ ...resin(0), minutes: 4 }, NOW + 16 * MINUTE)).toBe(4);
  });

  it("doesn't go down when the computer's clock is set back", () => {
    expect(amountAt(resin(142), NOW - 100 * MINUTE)).toBe(142);
  });
});

describe("withTyped", () => {
  const later = NOW + 20 * MINUTE; // 2 points and a half.

  it("takes a number as what the game shows now", () => {
    expect(withTyped(resin(142), " 102 ", later)).toMatchObject({
      amount: 102,
      at: later,
    });
    expect(withTyped(resin(142), "260", later)?.amount).toBe(260);
  });

  it("spends and adds from what there is now, and keeps the half point", () => {
    const at = NOW + 16 * MINUTE;
    expect(withTyped(resin(142), "-40", later)).toMatchObject({
      amount: 104,
      at,
    });
    expect(withTyped(resin(142), "−40", later)?.amount).toBe(104);
    expect(withTyped(resin(142), "+ 60", later)).toMatchObject({
      amount: 204,
      at,
    });
    expect(withTyped(resin(12), "-40", later)?.amount).toBe(0);
  });

  it("starts to refill when spent from full", () => {
    const next = withTyped(resin(199), "-40", NOW + 500 * MINUTE)!;
    expect(next).toMatchObject({ amount: 160, at: NOW + 500 * MINUTE });
  });

  it("changes nothing for anything else, or for the same number", () => {
    for (const text of ["", "abc", "1.5", "12345", "--4", "144", "-0"])
      expect(withTyped(resin(142), text, later)).toBeNull();
  });
});

describe("countedTo", () => {
  it("keeps when it will be full", () => {
    const now = NOW + 20 * MINUTE;
    expect(fullAt(countedTo(resin(142), now))).toBe(fullAt(resin(142)));
  });

  it("keeps what is full from filling at once when the most goes up", () => {
    const now = NOW + 9000 * MINUTE;
    const more = { ...countedTo(resin(142), now), max: 240 };
    expect(amountAt(more, now)).toBe(200);
    expect(amountAt(more, now + 8 * MINUTE)).toBe(201);
  });
});

describe("refillOf", () => {
  it("tells the time left and the hour, with its day after midnight", () => {
    expect(refillOf(resin(142), NOW)).toEqual({
      full: false,
      minutes: 464,
      time: "23:52",
    });
    expect(refillOf(resin(65), NOW).time).toBe("Sat 10:08");
  });

  it("tells since when it is full, if it is known", () => {
    expect(refillOf(resin(199), NOW + 84 * MINUTE)).toEqual({
      full: true,
      minutes: 76,
      time: "",
    });
    expect(refillOf(resin(200), NOW + 84 * MINUTE).minutes).toBeNull();
  });
});

it("lengthText", () => {
  expect([0, 59, 60, 464, 2879, 2880, 4500].map(lengthText)).toEqual([
    "0m",
    "59m",
    "1h 0m",
    "7h 44m",
    "47h 59m",
    "2d 0h",
    "3d 3h",
  ]);
});

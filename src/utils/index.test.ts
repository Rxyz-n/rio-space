import { describe, expect, it } from "vitest";

import { clsx, safeUrl, timeText, two } from ".";

it("clsx: joins class names and skips empty ones", () => {
  expect(clsx("a b", false, undefined, "", "c")).toBe("a b c");
  expect(clsx(false)).toBe("");
});

it("two: pads to two digits, keeps longer numbers", () => {
  expect([0, 7, 12, 123].map(two)).toEqual(["00", "07", "12", "123"]);
});

it("timeText: hours and minutes on the computer's clock", () => {
  expect(timeText(new Date(2026, 11, 19, 9, 5).getTime())).toBe("09:05");
});

describe("safeUrl", () => {
  it("adds https", () =>
    expect(safeUrl("youtube.com")).toBe("https://youtube.com/"));
  it.each([
    ["localhost", "http://localhost/"],
    ["localhost:5173/a?b=1", "http://localhost:5173/a?b=1"],
    ["192.168.1.1", "http://192.168.1.1/"],
    ["192.168.1.1:8080", "http://192.168.1.1:8080/"],
    ["nas:5000", "http://nas:5000/"],
    ["printer.local", "http://printer.local/"],
    ["example.com:8080", "https://example.com:8080/"],
    ["https://localhost:5173", "https://localhost:5173/"],
    ["http://nas", "http://nas/"],
  ])("opens %j as %j", (text, url) => expect(safeUrl(text)).toBe(url));
  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "data:text/html,x",
    "file:///etc/passwd",
    "",
    "   ",
    "not a url at all",
    "hello",
    "3000",
    "two words.com",
    "https://two words.com",
  ])("blocks %j", (url) => expect(safeUrl(url)).toBe(""));
});

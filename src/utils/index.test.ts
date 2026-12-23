import { describe, expect, it } from "vitest";

import { clsx, safeUrl, textToHtml, timeText, two } from ".";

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
  it("keeps localhost with a port", () =>
    expect(safeUrl("localhost:5173")).toBe("https://localhost:5173/"));
  it.each([
    "javascript:alert(1)",
    " JavaScript:alert(1)",
    "data:text/html,x",
    "file:///etc/passwd",
    "",
    "   ",
  ])("blocks %j", (url) => expect(safeUrl(url)).toBe(""));
});

it("textToHtml: one block per line, special characters and spaces kept", () => {
  expect(textToHtml("")).toBe("");
  expect(textToHtml('<b> & "x"\n\n  a  b')).toBe(
    "<div>&lt;b> &amp; &quot;x&quot;</div><div><br></div><div>&nbsp; a&nbsp; b</div>",
  );
});

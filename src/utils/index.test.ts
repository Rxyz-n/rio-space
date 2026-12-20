import { describe, expect, it } from "vitest";

import { clsx, safeUrl, textToHtml } from ".";

it("clsx: joins class names and skips empty ones", () => {
  expect(clsx("a b", false, undefined, "", "c")).toBe("a b c");
  expect(clsx(false)).toBe("");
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

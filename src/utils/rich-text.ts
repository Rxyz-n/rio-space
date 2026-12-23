import { safeUrl } from "@/utils";

/** Tags a note can hold, and what similar ones from pasted pages become. Other tags are dropped but their text is kept. */
const TAGS: Record<string, string> = {
  DIV: "div",
  P: "div",
  BR: "br",
  H1: "h2",
  H2: "h2",
  H3: "h2",
  H4: "h2",
  H5: "h2",
  H6: "h2",
  B: "b",
  STRONG: "b",
  I: "i",
  EM: "i",
  U: "u",
  UL: "ul",
  OL: "ol",
  LI: "li",
  A: "a",
  FONT: "font",
  TABLE: "table",
  TBODY: "tbody",
  THEAD: "tbody",
  TR: "tr",
  TD: "td",
  TH: "td",
};
/** Their text isn't content. */
const SKIP = "script, style, title, template, noscript, textarea, select";

function copy(from: Node, to: Node, plainColor: string) {
  for (const node of from.childNodes) {
    if (node instanceof Text) to.appendChild(new Text(node.data));
    if (!(node instanceof HTMLElement) || node.matches(SKIP)) continue;
    const el = document.createElement(TAGS[node.tagName] ?? "span");
    if (el.tagName === "A") {
      const url = safeUrl(node.getAttribute("href") ?? "");
      if (url) el.setAttribute("href", url);
    }
    if (el.tagName === "FONT") {
      const color = node.getAttribute("color") ?? "";
      const size = node.getAttribute("size") ?? "";
      if (/^#[\da-f]{6}$/i.test(color) && color !== plainColor)
        el.setAttribute("color", color);
      if (/^[25]$/.test(size)) el.setAttribute("size", size);
    }
    // Bold turned off in a heading.
    const unbold =
      el.tagName === "SPAN" &&
      node.style.fontWeight === "normal" &&
      !!node.closest("h2");
    if (unbold) el.style.fontWeight = "normal";
    const drop =
      (el.tagName === "SPAN" && !unbold) ||
      // A heading around a list or other lines can't be turned off.
      (el.tagName === "H2" && !!node.querySelector("ul, ol, div, table")) ||
      (/^(A|FONT)$/.test(el.tagName) && !el.hasAttributes()) ||
      // Google Docs wraps everything it copies in a <b> that isn't bold.
      (el.tagName === "B" && node.style.fontWeight === "normal");
    copy(node, drop ? to : to.appendChild(el), plainColor);
  }
}

/**
 * Rebuilds HTML from the tags above only, so nothing in it can run or load: pasted pages and imported files aren't trusted.
 * `plainColor`: the card's text color; text set to it goes back to following the card.
 */
export function cleanHtml(html: string, plainColor = ""): string {
  const box = document.createElement("div");
  copy(
    new DOMParser().parseFromString(html, "text/html").body,
    box,
    plainColor.toLowerCase(),
  );
  // What the browser leaves behind when everything has been deleted.
  return /^(<(div|h2)>)?(<br>)?(<\/(div|h2)>)?$/.test(box.innerHTML)
    ? ""
    : box.innerHTML;
}

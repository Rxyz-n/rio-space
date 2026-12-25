import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import type { Plugin } from "vite";
import { defineConfig } from "vite";

/** Holds the first paint until the script runs, so an empty page never shows. A plugin because Vite drops the attribute when it is written in index.html. */
const blockRender: Plugin = {
  name: "block-render",
  transformIndexHtml: {
    order: "post",
    handler: (html) =>
      html.replaceAll(
        '<script type="module"',
        '<script type="module" blocking="render"',
      ),
  },
};

export default defineConfig({
  base: "./",
  plugins: [preact(), tailwindcss(), blockRender],
  resolve: { tsconfigPaths: true },
  server: { port: 5173, strictPort: true },
  // No inlining: small font files would end up in the CSS, loaded on every new tab.
  build: {
    target: "chrome120",
    modulePreload: false,
    assetsInlineLimit: 0,
    // The new tab, the window of the toolbar's icon, and the hidden page that plays music.
    rolldownOptions: { input: ["index.html", "popup.html", "player.html"] },
  },
});

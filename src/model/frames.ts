import { svgFileName } from "@/utils";
import type { Border } from "./types";

interface Frame {
  name: string;
  /** Address of its file. */
  url: string;
  /** How a border has to be for the picture to look as it was drawn. */
  border: Pick<Border, "width" | "corner" | "edges" | "inset" | "outset">;
}

/** Of the frames with ornaments in their corners. */
const ORNATE: Frame["border"] = {
  width: 66,
  corner: 100 / 3,
  edges: "stretch",
  inset: 27,
  outset: 0,
};

/** The frames that come with the app, by the name of their file in assets/border-images. */
const LOOKS: Record<string, Omit<Frame, "url">> = {
  cat: { name: "Cat", border: ORNATE },
  hud: { name: "HUD", border: { ...ORNATE, width: 45, corner: 15, inset: 0 } },
  "jelly-glass": {
    name: "Jelly glass",
    border: { ...ORNATE, width: 48, corner: 33, inset: 10 },
  },
  manga: { name: "Manga", border: ORNATE },
  "night-blossoms": { name: "Night blossoms", border: ORNATE },
  "ribbon-star": {
    name: "Ribbon star",
    border: { ...ORNATE, edges: "repeat" },
  },
  sakura: { name: "Sakura", border: ORNATE },
  straps: {
    name: "Straps",
    border: { ...ORNATE, width: 60, corner: 20, inset: 0, outset: 22 },
  },
  waves: { name: "Waves", border: { ...ORNATE, edges: "repeat" } },
};

const FILES = import.meta.glob<string>("../assets/border-images/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

/** The same, by image id: a border has them as an image. All are square. */
export const FRAMES = new Map(
  Object.entries(FILES).map(([file, url]): [string, Frame] => {
    const id = svgFileName(file);
    return [id, { ...LOOKS[id], url }];
  }),
);

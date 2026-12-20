import { useEffect, useState } from "preact/hooks";

import {
  canRedo,
  canUndo,
  getDoc,
  getPage,
  getPages,
  subscribe,
} from "@/store";

export function useDoc() {
  const [, tick] = useState(0);
  useEffect(() => subscribe(() => tick((n) => n + 1)), []);
  return {
    pages: getPages(),
    page: getPage(),
    doc: getDoc(),
    canUndo: canUndo(),
    canRedo: canRedo(),
  };
}

import { render } from "preact";

import { App } from "./app";
import "./styles/index.css";
import { fitTabIcon } from "@/services/platform";
import { init } from "@/store";

await init();
render(<App />, document.getElementById("app")!);
// From first-paint.js: it would show through a translucent background, or after a change of color.
document.documentElement.style.background = "";
fitTabIcon().catch((err) => console.error("Couldn't draw the tab's icon", err));

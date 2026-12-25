import { render } from "preact";

import { Popup } from "@/components/popup";
import "./styles/index.css";
import { DEFAULT_PALETTE } from "@/model/constants";
import { lastCard } from "@/services/music";
import { musicCards } from "@/store";

const all = await musicCards();
const shown = all.find(({ card }) => card.id === lastCard()) ?? all.at(0);
render(
  <Popup card={shown?.card} palette={shown?.palette ?? DEFAULT_PALETTE} />,
  document.getElementById("app")!,
);

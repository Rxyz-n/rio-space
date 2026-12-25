import type { Card } from "@/model/types";
import { Airing } from "./airing";
import { Battery } from "./battery";
import { Calendar } from "./calendar";
import { Clock } from "./clock";
import { Countdown } from "./countdown";
import { CpuRam } from "./cpu-ram";
import { Focus } from "./focus";
import { Games } from "./games";
import { Greeting } from "./greeting";
import { Habits } from "./habits";
import { LedBoard } from "./led-board";
import { Marquee } from "./marquee";
import { Music } from "./music";
import { Note } from "./note";
import { Pictures } from "./pictures";
import { Progress } from "./progress";
import { Search } from "./search";
import { Shortcut } from "./shortcut";
import { Stamina } from "./stamina";
import { Todo } from "./todo";
import { Weather } from "./weather";
import { WorldClock } from "./world-clock";

interface Props {
  card: Card;
  /** Starts editing the page, with this card selected. */
  onEdit: () => void;
}

export function CardContent({ card, onEdit }: Props) {
  switch (card.type) {
    case "empty":
      return null;
    case "clock":
      return <Clock card={card} />;
    case "world-clock":
      return <WorldClock card={card} onEdit={onEdit} />;
    case "calendar":
      return <Calendar trim={card.style.text.trim} />;
    case "countdown":
      return <Countdown card={card} />;
    case "weather":
      return <Weather card={card} />;
    case "greeting":
      return <Greeting data={card.data} text={card.style.text} />;
    case "shortcut":
      return <Shortcut card={card} onEdit={onEdit} />;
    case "note":
      return <Note card={card} />;
    case "todo":
      return <Todo card={card} />;
    case "progress":
      return <Progress card={card} />;
    case "habits":
      return <Habits card={card} />;
    case "stamina":
      return <Stamina card={card} onEdit={onEdit} />;
    case "music":
      return <Music card={card} />;
    case "games":
      return <Games card={card} />;
    case "airing":
      return <Airing card={card} />;
    case "focus":
      return <Focus card={card} />;
    case "pictures":
      return <Pictures card={card} />;
    case "cpu-ram":
      return <CpuRam card={card} />;
    case "battery":
      return <Battery card={card} />;
    case "search":
      return <Search card={card} />;
    case "marquee":
      return <Marquee card={card} />;
    case "led-board":
      return <LedBoard card={card} />;
    case "sticker":
      // Over the whole card, without its box: see CardSlot.
      return null;
    case "pet":
      // Over every card, as the cat leaves this one: see Pet in board.
      return null;
  }
}

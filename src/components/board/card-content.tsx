import { Airing } from "@/components/widgets/airing";
import { Battery } from "@/components/widgets/battery";
import { Calendar } from "@/components/widgets/calendar";
import { Clock } from "@/components/widgets/clock";
import { Countdown } from "@/components/widgets/countdown";
import { CpuRam } from "@/components/widgets/cpu-ram";
import { Focus } from "@/components/widgets/focus";
import { Games } from "@/components/widgets/games";
import { Greeting } from "@/components/widgets/greeting";
import { Habits } from "@/components/widgets/habits";
import { LedBoard } from "@/components/widgets/led-board";
import { Marquee } from "@/components/widgets/marquee";
import { Music } from "@/components/widgets/music";
import { Note } from "@/components/widgets/note";
import { Pictures } from "@/components/widgets/pictures";
import { Progress } from "@/components/widgets/progress";
import { Search } from "@/components/widgets/search";
import { Shortcut } from "@/components/widgets/shortcut";
import { Stamina } from "@/components/widgets/stamina";
import { Todo } from "@/components/widgets/todo";
import { Weather } from "@/components/widgets/weather";
import { WorldClock } from "@/components/widgets/world-clock";
import type { Card } from "@/model/types";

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
      return <Weather card={card} onEdit={onEdit} />;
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
      // Over every card, as the cat leaves this one: see Board.
      return null;
    case "group":
      // Other cards, up to its border: see CardSlot.
      return null;
  }
}

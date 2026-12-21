import type { Card } from "@/model/types";
import { Calendar } from "./calendar";
import { Clock } from "./clock";
import { Countdown } from "./countdown";
import { Focus } from "./focus";
import { Games } from "./games";
import { Greeting } from "./greeting";
import { Link } from "./link";
import { Note } from "./note";
import { Pictures } from "./pictures";
import { Progress } from "./progress";
import { Search } from "./search";
import { System } from "./system";
import { Ticker } from "./ticker";
import { Todo } from "./todo";
import { Weather } from "./weather";

interface Props {
  card: Card;
}

export function CardContent({ card }: Props) {
  switch (card.type) {
    case "empty":
      return null;
    case "clock":
      return <Clock card={card} />;
    case "calendar":
      return <Calendar trim={card.style.text.trim} />;
    case "countdown":
      return <Countdown card={card} />;
    case "weather":
      return <Weather card={card} />;
    case "greeting":
      return <Greeting data={card.data} text={card.style.text} />;
    case "link":
      return <Link card={card} />;
    case "note":
      return <Note card={card} />;
    case "todo":
      return <Todo card={card} />;
    case "progress":
      return <Progress card={card} />;
    case "games":
      return <Games card={card} />;
    case "focus":
      return <Focus card={card} />;
    case "pictures":
      return <Pictures card={card} />;
    case "system":
      return <System card={card} />;
    case "search":
      return <Search card={card} />;
    case "ticker":
      return <Ticker card={card} />;
  }
}

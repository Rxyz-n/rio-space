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
      return <Clock data={card.data} font={card.style.text.font} />;
    case "calendar":
      return <Calendar />;
    case "countdown":
      return <Countdown data={card.data} />;
    case "weather":
      return <Weather data={card.data} />;
    case "greeting":
      return <Greeting data={card.data} text={card.style.text} />;
    case "link":
      return <Link data={card.data} valign={card.style.text.valign} />;
    case "note":
      return <Note card={card} />;
    case "todo":
      return <Todo card={card} />;
    case "progress":
      return <Progress card={card} />;
    case "games":
      return <Games data={card.data} />;
    case "focus":
      return (
        <Focus id={card.id} data={card.data} font={card.style.text.font} />
      );
    case "pictures":
      return <Pictures card={card} />;
    case "system":
      return <System />;
    case "search":
      return <Search data={card.data} />;
  }
}

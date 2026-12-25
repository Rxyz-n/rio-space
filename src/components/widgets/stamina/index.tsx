import { TitleRow } from "@/components/shared/list-parts";
import { ACCENT_ACTION, Message } from "@/components/shared/message";
import { EMPTY_LIST, TRIMMED } from "@/components/shared/styles";
import { useNow } from "@/hooks/use-now";
import type { CardOf } from "@/model/types";
import { clsx } from "@/utils";
import { StaminaList } from "./stamina-list";
import { Column } from "./stamina-parts";
import { StaminaSingle } from "./stamina-single";

interface Props {
  card: CardOf<"stamina">;
  /** Opens the card's settings. */
  onEdit: () => void;
}

export function Stamina({ card, onEdit }: Props) {
  const { look, games, showTitle } = card.data;
  const now = useNow(false).getTime();
  if (games.length && look === "single")
    return <StaminaSingle card={card} game={games[0]} now={now} />;
  return (
    <Column>
      {showTitle && (
        // Short cards leave the room to the games.
        <TitleRow icon="crystal" class="[@container(height<150px)]:hidden">
          <span class={clsx("flex-1", TRIMMED)}>Stamina</span>
        </TitleRow>
      )}
      {games.length ? (
        <StaminaList card={card} now={now} />
      ) : (
        <div class={EMPTY_LIST}>
          <Message
            icon="crystal"
            title="No games yet"
            text="See when your stamina is full."
            keepButton
          >
            <button type="button" class={ACCENT_ACTION} onClick={onEdit}>
              Add a game
            </button>
          </Message>
        </div>
      )}
    </Column>
  );
}

import type { TargetedPointerEvent } from "preact";
import { useRef, useState } from "preact/hooks";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldGroup } from "@/components/ui/field-group";
import { FileField } from "@/components/ui/file-field";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/select";
import { useAddFiles } from "@/hooks/use-add-files";
import { MUSIC_LOOKS } from "@/model/constants";
import type { CardData } from "@/model/types";
import { addSong } from "@/services/music";
import { HIDDEN_PLAYER } from "@/services/platform";
import { holdDrag } from "@/store";
import { addSongs, setData } from "@/store/actions";
import { clamp, clsx } from "@/utils";
import { trackPointer } from "@/utils/track-pointer";
import { ItemHeader } from "./item-header";

/** Height of a row and the gap after it, px. */
const ROW = 32;

interface Props {
  id: string;
  data: CardData["music"];
}

/** The look, where a new tab starts, and the songs: dragged into order, or one of them picked and moved with its buttons. */
export function MusicFields({ id, data }: Props) {
  const { look, songs, resume, background } = data;
  const { status, busy, add } = useAddFiles(addSong, "Adding the song…");
  const [edited, setEdited] = useState("");
  const list = useRef<HTMLUListElement>(null);
  /** The drag goes on over several renders. */
  const latest = useRef(songs);
  latest.current = songs;
  // -1 when none is picked, also when undo took it away.
  const at = songs.findIndex((s) => s.id === edited);

  const move = (song: string, to: number, key?: string) => {
    const from = latest.current.findIndex((s) => s.id === song);
    if (from < 0 || from === to) return;
    const moved = latest.current.toSpliced(from, 1);
    moved.splice(to, 0, latest.current[from]);
    latest.current = moved;
    setData(id, { songs: moved }, key);
  };
  const startDrag = (e: TargetedPointerEvent<HTMLElement>, song: string) => {
    if (e.button !== 0) return;
    const start = e.clientY;
    let dragging = false;
    trackPointer(e, (ev) => {
      // A press that barely moves only picks the song.
      if (!dragging && Math.abs(ev.clientY - start) < 5) return;
      if (!dragging) {
        dragging = true;
        holdDrag();
        setEdited(song);
      }
      const el = list.current;
      if (!el) return;
      const y = ev.clientY - el.getBoundingClientRect().top + el.scrollTop;
      const to = clamp(Math.floor(y / ROW), 0, latest.current.length - 1);
      move(song, to, "songs");
    });
  };
  return (
    <>
      <Select
        label="Look"
        value={look}
        options={MUSIC_LOOKS}
        onChange={(next) => setData(id, { look: next })}
      />
      {HIDDEN_PLAYER && (
        <Checkbox
          label="Keep playing in the background"
          checked={background}
          onChange={(next) => setData(id, { background: next })}
        />
      )}
      <Checkbox
        label="Continue where it stopped"
        checked={resume}
        onChange={(next) => setData(id, { resume: next })}
      />
      {songs.length > 0 && (
        <ul
          ref={list}
          class="m-0 grid max-h-56 list-none grid-cols-[minmax(0,1fr)] gap-1 overflow-y-auto p-0 slim-scrollbar"
          aria-label="Songs"
        >
          {songs.map((song, i) => (
            <li key={song.id}>
              <button
                type="button"
                class={clsx(
                  "flex h-7 w-full min-w-0 cursor-grab touch-none items-center rounded-md border border-solid border-line bg-line/30 px-2 text-left text-ink hover:border-dim active:cursor-grabbing active:opacity-80 focus-ring focus-visible:-outline-offset-2",
                  i === at && "outline-2 -outline-offset-2 outline-accent",
                )}
                title="Drag to change the order"
                aria-label={`Edit song ${i + 1}: ${song.name}`}
                aria-pressed={i === at}
                onPointerDown={(e) => startDrag(e, song.id)}
                onClick={() => setEdited(song.id)}
              >
                <span class="truncate">{song.name}</span>
                {song.artist && (
                  <span class="ml-2 max-w-1/2 flex-none truncate text-dim">
                    {song.artist}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {songs[at] ? (
        <FieldGroup>
          <ItemHeader
            name="song"
            inTurn
            isFirst={at === 0}
            isLast={at === songs.length - 1}
            onUp={() => move(edited, at - 1)}
            onDown={() => move(edited, at + 1)}
            onRemove={() => {
              const rest = songs.toSpliced(at, 1);
              setData(id, { songs: rest });
              setEdited((rest[at] ?? rest.at(-1))?.id ?? "");
            }}
          >
            <span class="mr-auto px-2">Song {at + 1}</span>
          </ItemHeader>
        </FieldGroup>
      ) : (
        songs.length > 0 && (
          <p class="m-0 text-dim">Drag to reorder, click to move or delete.</p>
        )
      )}
      <div class="flex">
        <FileField
          accept="audio/*"
          multiple
          disabled={busy}
          onPick={async (files) => {
            const added = await add(files);
            if (added.length) addSongs(id, added);
          }}
        >
          <Icon name="plus" />
          Add songs
        </FileField>
      </div>
      {status && (
        <p class="m-0 text-dim" role="status">
          {status}
        </p>
      )}
    </>
  );
}

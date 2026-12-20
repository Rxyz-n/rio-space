import { useState } from "preact/hooks";

import { SearchLogo } from "@/components/cards/search-logo";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldBox } from "@/components/ui/field-box";
import { Icon } from "@/components/ui/icon";
import { SEARCH_ICONS } from "@/model/constants";
import { findIcons } from "@/model/search";
import type { SearchIcon } from "@/model/types";

interface Props {
  icon: SearchIcon;
  onChange: (icon: SearchIcon) => void;
}

/** Square button with the icon of a search box; opens the list of icons. */
export function SearchIconField({ icon, onChange }: Props) {
  const [picking, setPicking] = useState(false);
  const [query, setQuery] = useState("");
  const found = findIcons(query);
  return (
    <>
      <Button
        size="icon"
        label={`Icon: ${SEARCH_ICONS[icon]}`}
        title="Change icon"
        onClick={() => {
          setQuery("");
          setPicking(true);
        }}
      >
        <SearchLogo icon={icon} class="size-4" />
      </Button>
      <Dialog
        open={picking}
        title="Choose an icon"
        onClose={() => setPicking(false)}
      >
        <FieldBox class="gap-2 px-2">
          <span class="flex-none text-dim">
            <Icon name="search" />
          </span>
          <input
            class="w-full min-w-0 border-0 bg-transparent p-0 outline-none selection:bg-accent selection:text-on-accent placeholder:text-dim"
            aria-label="Search icons"
            placeholder="Search icons"
            value={query}
            spellcheck={false}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
        </FieldBox>
        {/* The same height for any number of icons, so the dialog doesn't jump while typing. */}
        <div class="-mx-1 mt-2 h-80 max-h-[60vh] overflow-y-auto p-1 slim-scrollbar">
          {found.length > 0 ? (
            <div class="grid grid-cols-4 gap-1">
              {found.map((id) => (
                <button
                  key={id}
                  type="button"
                  class="grid min-w-0 cursor-pointer justify-items-center gap-1.5 rounded-lg border-0 bg-transparent px-0 py-2.5 transition-colors hover:bg-field active:bg-line aria-pressed:bg-field aria-pressed:text-accent motion-reduce:transition-none focus-ring"
                  aria-pressed={id === icon}
                  onClick={() => {
                    setPicking(false);
                    onChange(id);
                  }}
                >
                  <SearchLogo icon={id} class="size-6" />
                  <span class="max-w-full truncate text-[11px]">
                    {SEARCH_ICONS[id]}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div class="grid h-full place-content-center justify-items-center gap-2 text-center text-dim">
              <Icon name="search" />
              <p class="m-0" role="status">
                No icon with that name
              </p>
              <Button onClick={() => setQuery("")}>Show all icons</Button>
            </div>
          )}
        </div>
      </Dialog>
    </>
  );
}

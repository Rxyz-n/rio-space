import { useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import { SearchLogo } from "@/components/widgets/search/search-logo";
import type { IconChoice } from "@/model/types";
import { IconDialog } from "./icon-dialog";

interface Props {
  choice: IconChoice;
  onChange: (choice: IconChoice) => void;
}

/** Square button with the icon of a search box; opens the ways to change it. */
export function SearchIconField({ choice, onChange }: Props) {
  const [picking, setPicking] = useState(false);
  return (
    <>
      <Button
        size="icon"
        label="Change icon"
        title="Change icon"
        onClick={() => setPicking(true)}
      >
        <SearchLogo choice={choice} class="text-[16px]" />
      </Button>
      <IconDialog
        open={picking}
        onClose={() => setPicking(false)}
        choice={choice}
        none="Magnifier"
        fallback="search"
        draw={(c) => (
          // Drawn without a tile, an icon of the app looks as large as a logo on its tile when a little smaller.
          <span class="grid size-[24px] place-items-center">
            <SearchLogo
              choice={c}
              class={
                c.icon || c.logo || c.image ? "text-[24px]" : "text-[20px]"
              }
            />
          </span>
        )}
        onChange={onChange}
      />
    </>
  );
}

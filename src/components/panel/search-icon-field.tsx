import { useState } from "preact/hooks";

import { SearchLogo } from "@/components/cards/search-logo";
import { Button } from "@/components/ui/button";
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
        draw={(c) => <SearchLogo choice={c} class="text-[24px]" />}
        onChange={onChange}
      />
    </>
  );
}

import { useState } from "preact/hooks";

import { SiteIcon, siteTitle } from "@/components/cards/site-icon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldGroup } from "@/components/ui/field-group";
import { IconButton } from "@/components/ui/icon-button";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { TextField } from "@/components/ui/text-field";
import { LOGO_COLORS, newSite, SHORTCUT_LOOKS } from "@/model/constants";
import type { CardData, Site } from "@/model/types";
import { setData, setSite } from "@/store/actions";
import { clsx, newId, safeUrl } from "@/utils";
import { IconDialog } from "./icon-dialog";

interface Props {
  id: string;
  data: CardData["shortcut"];
}

/** The look, and the sites: one of them is edited at a time. */
export function ShortcutFields({ id, data }: Props) {
  const { look, color, showTitle, sites } = data;
  const [edited, setEdited] = useState("");
  const [picking, setPicking] = useState(false);
  // Undo can take away the site being edited.
  const at = Math.max(
    0,
    sites.findIndex((s) => s.id === edited),
  );
  const site = sites[at];
  const many = sites.length > 1;
  const set = (patch: Partial<CardData["shortcut"]>) => setData(id, patch);
  const change = (patch: Partial<Site>) => setSite(id, site.id, patch);
  const move = (by: 1 | -1) => {
    setEdited(site.id);
    set({ sites: sites.with(at, sites[at + by]).with(at + by, site) });
  };
  return (
    <>
      {many && (
        <Select
          label="Look"
          value={look}
          options={SHORTCUT_LOOKS}
          onChange={(next) => set({ look: next })}
        />
      )}
      <Select
        label="Logo color"
        value={color}
        options={LOGO_COLORS}
        onChange={(next) => set({ color: next })}
      />
      {(!many || look === "grid") && (
        <Checkbox
          label={many ? "Show titles" : "Show title"}
          checked={showTitle}
          onChange={(next) => set({ showTitle: next })}
        />
      )}
      <div class="mt-0.5 flex h-7 items-center justify-between text-dim">
        Sites
        <IconButton
          icon="plus"
          label="Add site"
          onClick={() => {
            const added = newSite(newId());
            set({ sites: [...sites, added] });
            setEdited(added.id);
          }}
        />
      </div>
      {many && (
        <ul
          class="m-0 grid list-none grid-cols-6 gap-1.5 p-0"
          aria-label="Sites"
        >
          {sites.map((s, i) => (
            <li key={s.id} class="aspect-square">
              <button
                type="button"
                class={clsx(
                  "grid size-full cursor-pointer place-items-center rounded-md border border-solid border-line bg-line/30 p-0 text-[22px] text-ink hover:border-dim active:opacity-80 focus-ring focus-visible:outline-offset-2",
                  i === at && "outline-2 outline-accent",
                )}
                title={siteTitle(s)}
                aria-label={`Edit site ${i + 1}: ${siteTitle(s)}`}
                aria-pressed={i === at}
                onClick={() => setEdited(s.id)}
              >
                <SiteIcon site={s} color={color} among />
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* Keyed so a text being typed doesn't carry over to another site. */}
      <FieldGroup key={site.id}>
        {many && (
          <>
            <div class="flex items-center">
              <span class="mr-auto px-2">Site {at + 1}</span>
              <IconButton
                icon="up"
                label="Show site earlier"
                disabled={at === 0}
                onClick={() => move(-1)}
              />
              <IconButton
                icon="down"
                label="Show site later"
                disabled={at === sites.length - 1}
                onClick={() => move(1)}
              />
              <IconButton
                icon="minus"
                label="Delete site"
                onClick={() => {
                  const rest = sites.toSpliced(at, 1);
                  set({ sites: rest });
                  setEdited((rest[at] ?? rest[at - 1]).id);
                }}
              />
            </div>
            <Separator />
          </>
        )}
        <TextField
          tag="URL"
          label="Address"
          value={site.url}
          placeholder="example.com"
          read={(text) => (text.trim() ? safeUrl(text) || null : "")}
          onChange={(url) => change({ url })}
        />
        <Separator />
        <div class="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            label="Change icon"
            title="Change icon"
            onClick={() => setPicking(true)}
          >
            <span class="text-[18px] text-ink">
              <SiteIcon site={site} color={color} among />
            </span>
          </Button>
          <TextField
            tag="Title"
            label="Title"
            value={site.title}
            placeholder="Website name"
            onChange={(title) => change({ title })}
          />
        </div>
      </FieldGroup>
      {/* Outside the group, which changes the look of the fields in it. */}
      <IconDialog
        open={picking}
        onClose={() => setPicking(false)}
        choice={site}
        none="Automatic"
        draw={(choice) => (
          <span class="text-[26px] text-ink">
            <SiteIcon site={{ ...site, ...choice }} color={color} among />
          </span>
        )}
        onChange={change}
      />
    </>
  );
}

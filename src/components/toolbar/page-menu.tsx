import { useState } from "preact/hooks";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FieldBox } from "@/components/ui/field-box";
import { Icon } from "@/components/ui/icon";
import { Menu } from "@/components/ui/menu";
import { MAX_NAME } from "@/model/constants";
import { cleanName, freeName } from "@/model/pages";
import { blankPage } from "@/model/templates";
import type { Doc, Page } from "@/model/types";
import { createPage, deletePage, openPage, renamePage } from "@/store";

interface Props {
  pages: Page[];
  /** Id of the page shown. */
  page: string;
  doc: Doc;
  onError: (text: string) => void;
}

/** Shows the page's name; opens the list of pages and what can be done with this one. */
export function PageMenu({ pages, page, doc, onError }: Props) {
  const name = pages.find((p) => p.id === page)?.name ?? "";
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  /** Name being typed in the rename dialog. */
  const [draft, setDraft] = useState("");

  const run = (action: Promise<void>, error: string) =>
    action.catch((err) => {
      console.error(error, err);
      onError(error);
    });
  const create = (base: string, layout: Doc) =>
    createPage(freeName(base, pages), layout);

  const rename = () => {
    if (!cleanName(draft)) return;
    setRenaming(false);
    run(renamePage(page, draft), "Couldn't rename the page.");
  };

  return (
    <>
      <Menu
        label={`Page: ${name}`}
        groups={[
          {
            title: "Pages",
            items: pages.map((p) => ({
              key: p.id,
              text: p.name,
              checked: p.id === page,
              onPick: () => run(openPage(p.id), "Couldn't open the page."),
            })),
          },
          {
            title: "New page",
            items: [
              {
                key: "blank",
                text: "Blank",
                onPick: () =>
                  run(
                    create("New page", blankPage()),
                    "Couldn't create the page.",
                  ),
              },
            ],
          },
          {
            title: "This page",
            items: [
              {
                key: "rename",
                text: "Rename",
                onPick: () => {
                  setDraft(name);
                  setRenaming(true);
                },
              },
              {
                key: "duplicate",
                text: "Duplicate",
                onPick: () =>
                  run(
                    create(`${name} copy`, doc),
                    "Couldn't duplicate the page.",
                  ),
              },
              // The last page stays.
              ...(pages.length > 1
                ? [
                    {
                      key: "delete",
                      text: "Delete",
                      danger: true,
                      onPick: () => setDeleting(true),
                    },
                  ]
                : []),
            ],
          },
        ]}
      >
        <span class="max-w-22.5 truncate">{name}</span>
        <Icon name="down" />
      </Menu>
      <Dialog
        open={renaming}
        title="Rename page"
        onClose={() => setRenaming(false)}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            rename();
          }}
        >
          <FieldBox>
            <input
              class="w-full min-w-0 border-0 bg-transparent px-2 py-0 outline-none selection:bg-accent selection:text-on-accent"
              aria-label="Page name"
              value={draft}
              maxLength={MAX_NAME}
              spellcheck={false}
              onFocus={(e) => e.currentTarget.select()}
              onInput={(e) => setDraft(e.currentTarget.value)}
            />
          </FieldBox>
          <p class="m-0 mt-1 text-right text-xs text-dim tabular-nums">
            {draft.length}/{MAX_NAME}
          </p>
        </form>
        <div class="mt-4 flex justify-end gap-2">
          <Button onClick={() => setRenaming(false)}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!cleanName(draft)}
            onClick={rename}
          >
            Rename
          </Button>
        </div>
      </Dialog>
      <Dialog
        open={deleting}
        title={`Delete “${name}”?`}
        onClose={() => setDeleting(false)}
      >
        <p class="m-0 mb-4 text-dim">
          Its cards, notes and tasks will be deleted too. This can't be undone.
        </p>
        <div class="flex justify-end gap-2">
          <Button onClick={() => setDeleting(false)}>Cancel</Button>
          <Button
            variant="danger"
            onClick={() => {
              setDeleting(false);
              run(deletePage(page), "Couldn't delete the page.");
            }}
          >
            Delete page
          </Button>
        </div>
      </Dialog>
    </>
  );
}

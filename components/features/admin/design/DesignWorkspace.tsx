"use client";

import { Tabs } from "@base-ui/react/tabs";
import {
  IconCheck,
  IconCircleCheck,
  IconCircleDot,
  IconDeviceFloppy,
  IconLoader2,
  IconRestore,
} from "@tabler/icons-react";
import { useActionState, useState, type ReactNode } from "react";

import type { SettingsFormState } from "@/app/(site)/admin/settings/actions";
import { SettingsShell, SoonLabel } from "@/components/features/admin/SettingsShell";
import {
  settingsCardClass,
  settingsChipActiveClass,
  settingsChipClass,
  settingsChipSoonClass,
} from "@/components/features/admin/settings-styles";
import { Button } from "@/components/ui/button";
import {
  DESIGN_CHOICE_NAMES,
  DESIGN_MODES,
  DESIGN_TEXT_NAMES,
  DESIGN_TOKEN_NAMES,
  describeDesignChange,
  designChoiceFieldName,
  designFieldName,
  designTextFieldName,
  resolveDesignChoice,
  resolveDesignText,
  resolveDesignToken,
  type DesignState,
} from "@/lib/design-tokens";
import { cn } from "@/lib/utils";

import { DESIGN_CATEGORIES } from "./categories";
import { DesignPreview } from "./DesignPreview";

const FORM_ID = "design-settings";

type Props = {
  saved: DesignState;
  action: (state: SettingsFormState, formData: FormData) => Promise<SettingsFormState>;
  /** The history card, rendered on the server. */
  history: ReactNode;
};

/**
 * The whole draft as form fields.
 *
 * Kept apart from the panels so a save always sends everything, whichever
 * tab or row happens to be open.
 */
function DraftFields({ draft }: { draft: DesignState }) {
  const groups = [
    ["design_tokens", draft.tokens],
    ["design_token_defaults", draft.defaults],
  ] as const;

  return groups
    .flatMap(([group, tokens]) => [
      ...DESIGN_MODES.flatMap((mode) =>
        DESIGN_TOKEN_NAMES.map((name) => [
          designFieldName(group, mode, name),
          resolveDesignToken(tokens, mode, name),
        ]),
      ),
      ...DESIGN_CHOICE_NAMES.map((name) => [
        designChoiceFieldName(group, name),
        resolveDesignChoice(tokens, name).id,
      ]),
      ...DESIGN_TEXT_NAMES.map((name) => [
        designTextFieldName(group, name),
        resolveDesignText(tokens, name),
      ]),
    ])
    .map(([field, value]) => <input key={field} type="hidden" name={field} value={value} />);
}

function SaveStatus({ pending, unsaved }: { pending: boolean; unsaved: boolean }) {
  return (
    <span
      role="status"
      className="bg-card text-muted-foreground inline-flex h-7 items-center gap-1.5 rounded-chip border px-3 text-xs font-medium [&_svg]:size-4"
    >
      {pending ? (
        <>
          <IconLoader2 aria-hidden className="animate-spin motion-reduce:animate-none" />
          Saving…
        </>
      ) : unsaved ? (
        <>
          <IconCircleDot aria-hidden className="text-primary" />
          Unsaved changes
        </>
      ) : (
        <>
          <IconCircleCheck aria-hidden className="text-success" />
          All changes saved
        </>
      )}
    </span>
  );
}

/**
 * The Design & Style area. Holds the unsaved design; the category panels edit
 * it, the preview paints it, and nothing reaches the site until Save.
 */
export function DesignWorkspace({ saved, action, history }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [draft, setDraft] = useState(saved);
  const [category, setCategory] = useState(DESIGN_CATEGORIES[0].id);

  // A save or a restore from history changes what is stored; start again
  // from that rather than from what this page was opened with.
  const signature = JSON.stringify(saved);
  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setDraft(saved);
  }

  const unsaved = describeDesignChange(saved, draft) !== "";
  const atDefaults =
    describeDesignChange(draft, { ...draft, tokens: draft.defaults }) === "";

  return (
    <SettingsShell
      area="design"
      description="Site-wide design, kept apart from badge rules and ad placements."
      unsaved={unsaved}
      status={<SaveStatus pending={pending} unsaved={unsaved} />}
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            className="rounded-chip px-4"
            disabled={atDefaults || pending}
            onClick={() => setDraft({ ...draft, tokens: draft.defaults })}
          >
            <IconRestore aria-hidden />
            Reset all
          </Button>
          <Button
            type="submit"
            form={FORM_ID}
            className="rounded-chip px-5"
            disabled={!unsaved || pending}
          >
            <IconDeviceFloppy aria-hidden />
            Save settings
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem] @6xl:grid-cols-[minmax(0,1fr)_23.75rem]">
        <div className="min-w-0 space-y-6">
          <section className={cn(settingsCardClass, "@container")}>
            <form id={FORM_ID} action={formAction} className="space-y-4">
              <div className="space-y-3">
                <div>
                  <h2 className="font-heading text-xl font-semibold tracking-tight">
                    Design overrides
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    Changes apply across the whole site when you save. A colour that
                    would make text hard to read is not saved.
                  </p>
                </div>
                <Button
                  type="submit"
                  className="rounded-chip px-4"
                  disabled={!unsaved || pending}
                >
                  <IconCheck aria-hidden />
                  Save design
                </Button>
                {state.error && unsaved && !pending ? (
                  <p role="alert" className="text-destructive text-sm">
                    {state.error}
                  </p>
                ) : null}
              </div>

              {/* Ids are set by hand here and in the panels: the generated ones
                  sometimes differ between the server and the browser, which
                  breaks the link from a tab to its panel. */}
              <Tabs.Root value={category} onValueChange={setCategory} className="space-y-4">
                <Tabs.List
                  aria-label="Design categories"
                  className="flex flex-wrap gap-1.5 border-b pb-3"
                >
                  {DESIGN_CATEGORIES.map(({ id, label, icon: CategoryIcon, Panel }) => (
                    <Tabs.Tab
                      key={id}
                      id={`design-tab-${id}`}
                      aria-controls={id === category ? `design-panel-${id}` : undefined}
                      value={id}
                      disabled={!Panel}
                      className={(tab) =>
                        cn(
                          settingsChipClass,
                          !Panel && settingsChipSoonClass,
                          tab.active
                            ? settingsChipActiveClass
                            : Panel && "hover:text-foreground hover:bg-muted",
                        )
                      }
                    >
                      <CategoryIcon aria-hidden />
                      {label}
                      {Panel ? null : <SoonLabel />}
                    </Tabs.Tab>
                  ))}
                </Tabs.List>
                {DESIGN_CATEGORIES.map(({ id, Panel }) =>
                  Panel ? (
                    <Tabs.Panel
                      key={id}
                      id={`design-panel-${id}`}
                      value={id}
                      className="outline-none"
                    >
                      <Panel draft={draft} onChange={setDraft} />
                    </Tabs.Panel>
                  ) : null,
                )}
              </Tabs.Root>

              <DraftFields draft={draft} />
            </form>
          </section>

          {history}
        </div>

        <aside
          aria-label="Live preview"
          className={cn(settingsCardClass, "space-y-4 @4xl:sticky @4xl:top-20")}
        >
          <DesignPreview draft={draft} />
        </aside>
      </div>
    </SettingsShell>
  );
}

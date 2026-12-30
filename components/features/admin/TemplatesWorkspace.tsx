"use client";

import {
  IconArrowsLeftRight,
  IconBook,
  IconCheck,
  IconCopyPlus,
  IconDeviceFloppy,
  IconExternalLink,
  IconPencil,
  IconPlus,
  IconSearch,
  IconSpeakerphone,
  IconStack2,
  IconTool,
  IconTrash,
  type Icon,
} from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";

import type { TemplateResult } from "@/app/(site)/admin/settings/templates/actions";
import { pillTab } from "@/components/features/admin/MediaParts";
import { SaveStatus } from "@/components/features/admin/SaveStatus";
import { SettingsShell } from "@/components/features/admin/SettingsShell";
import {
  settingsCardClass,
  settingsChipActiveClass,
  settingsChipClass,
} from "@/components/features/admin/settings-styles";
import { Prose } from "@/components/features/resource/ArticleBody";
import { CopyButton } from "@/components/features/walkthroughs/CopyButton";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  TEMPLATE_TYPES,
  composerFor,
  composerHref,
  type TemplateType,
} from "@/lib/content-templates";
import type { ContentTemplate } from "@/lib/queries/content-templates";
import { cn } from "@/lib/utils";
import {
  TEMPLATE_LIMITS,
  type ContentTemplateInput,
  type TemplateDefaults,
} from "@/lib/validation/content-template";

type Props = {
  templates: ContentTemplate[];
  defaults: TemplateDefaults;
  saveAction: (input: ContentTemplateInput, defaultFor?: string[]) => Promise<TemplateResult>;
  deleteAction: (id: string) => Promise<TemplateResult>;
  saveDefaultsAction: (input: TemplateDefaults) => Promise<TemplateResult>;
};

const TYPE_ICONS: Record<TemplateType, Icon> = {
  learn: IconBook,
  tools: IconTool,
  collections: IconStack2,
  comparisons: IconArrowsLeftRight,
  announcements: IconSpeakerphone,
};

const fieldClass =
  "border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-xl border px-3 text-base outline-none focus-visible:ring-3 md:text-sm";

/** How long a deleted template can be brought back from the toast. */
const UNDO_MS = 8000;

const inputOf = ({ id, name, description, body, types }: ContentTemplate): ContentTemplateInput => ({
  id,
  name,
  description,
  body,
  types: types as TemplateType[],
});

const sameDefaults = (a: TemplateDefaults, b: TemplateDefaults) =>
  TEMPLATE_TYPES.every(({ id }) => (a[id] ?? null) === (b[id] ?? null));

/**
 * The Content Templates area. Which template each type starts from is saved
 * with its button; everything in the library saves as it is changed.
 */
export function TemplatesWorkspace({
  templates,
  defaults,
  saveAction,
  deleteAction,
  saveDefaultsAction,
}: Props) {
  const [draft, setDraft] = useState(defaults);
  const [filter, setFilter] = useState<TemplateType | "all">("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** The open form: a template being edited, "new", or closed. */
  const [editing, setEditing] = useState<ContentTemplate | "new" | null>(null);
  const [deleted, setDeleted] = useState<{ template: ContentTemplate; defaultFor: string[] } | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Start again from what was stored whenever that changes.
  const signature = JSON.stringify(defaults);
  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setDraft(defaults);
  }

  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(() => setDeleted(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [deleted]);

  const unsaved = !sameDefaults(draft, defaults);
  const selected = templates.find(({ id }) => id === selectedId) ?? templates[0];
  const needle = query.trim().toLowerCase();
  const shown = templates.filter(
    ({ name, description, types }) =>
      (filter === "all" || types.includes(filter)) &&
      `${name} ${description}`.toLowerCase().includes(needle),
  );

  function run(work: () => Promise<TemplateResult>, done?: (result: TemplateResult) => void) {
    setError(null);
    startTransition(async () => {
      const result = await work();
      if (result.error) setError(result.error);
      else done?.(result);
    });
  }

  return (
    <SettingsShell
      area="templates"
      description="The starter text a new article, tool or comparison opens with."
      unsaved={unsaved || editing !== null}
      status={<SaveStatus pending={pending} unsaved={unsaved} />}
    >
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem] @6xl:grid-cols-[minmax(0,1fr)_23.75rem]">
        <div className="min-w-0 space-y-6">
          {error ? (
            <p
              role="alert"
              className="border-destructive/40 text-destructive rounded-xl border p-3 text-sm"
            >
              {error}
            </p>
          ) : null}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              run(() => saveDefaultsAction(draft));
            }}
            className={cn(settingsCardClass, "@container space-y-5")}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-semibold tracking-tight">
                  Default template by content type
                </h2>
                <p className="text-muted-foreground text-sm">
                  What each editor opens with. Attach a template to a type below to pick it here.
                </p>
              </div>
              <Button type="submit" className="rounded-chip px-5" disabled={!unsaved || pending}>
                <IconDeviceFloppy aria-hidden />
                Save defaults
              </Button>
            </div>

            <div className="grid gap-3 @lg:grid-cols-2">
              {TEMPLATE_TYPES.map(({ id, label, composer }) => {
                const TypeIcon = TYPE_ICONS[id];
                const attached = templates.filter(({ types }) => types.includes(id));
                return (
                  <div key={id} className="bg-secondary/40 min-w-0 space-y-2 rounded-xl border p-3">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`default-${id}`}
                        className="flex items-center gap-2 text-sm font-medium"
                      >
                        <TypeIcon aria-hidden className="text-primary size-4" />
                        {label}
                      </label>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {attached.length} attached
                      </span>
                    </div>
                    <select
                      id={`default-${id}`}
                      value={draft[id] ?? ""}
                      onChange={(event) =>
                        setDraft({ ...draft, [id]: event.target.value || null })
                      }
                      className={cn(fieldClass, "h-10")}
                    >
                      <option value="">Start blank</option>
                      {attached.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.name}
                        </option>
                      ))}
                    </select>
                    {composer ? null : (
                      <p className="text-muted-foreground text-xs">
                        Used once collections have an editor.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </form>

          <section className={cn(settingsCardClass, "space-y-5")}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-heading text-xl font-semibold tracking-tight">
                  Template library
                </h2>
                <p className="text-muted-foreground text-sm">
                  Changes here save straight away. Existing pages are never touched.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                className="rounded-chip px-4"
                disabled={editing === "new"}
                onClick={() => setEditing("new")}
              >
                <IconPlus aria-hidden />
                New template
              </Button>
            </div>

            {editing ? (
              <TemplateForm
                key={editing === "new" ? "new" : editing.id}
                template={editing === "new" ? null : editing}
                pending={pending}
                onCancel={() => setEditing(null)}
                onSave={(input) =>
                  run(
                    () => saveAction(input),
                    ({ id }) => {
                      setEditing(null);
                      setSelectedId(id ?? null);
                    },
                  )
                }
              />
            ) : null}

            <div className="flex flex-wrap items-center gap-3">
              <div role="group" aria-label="Filter by content type" className="flex flex-wrap gap-1.5">
                {[{ id: "all", label: "All" } as const, ...TEMPLATE_TYPES].map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={filter === id}
                    onClick={() => setFilter(id)}
                    className={pillTab(filter === id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="relative min-w-48 flex-1">
                <IconSearch
                  aria-hidden
                  className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
                />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search templates"
                  placeholder="Search templates"
                  className="pl-9"
                />
              </div>
            </div>

            {shown.length ? (
              <ul className="space-y-3">
                {shown.map((template) => (
                  <TemplateCard
                    key={template.id}
                    template={template}
                    isDefault={TEMPLATE_TYPES.some(({ id }) => defaults[id] === template.id)}
                    selected={template.id === selected?.id}
                    pending={pending}
                    onSelect={() => setSelectedId(template.id)}
                    onEdit={() => setEditing(template)}
                    onTypes={(types) => run(() => saveAction({ ...inputOf(template), types }))}
                    onDuplicate={() =>
                      run(
                        () =>
                          saveAction({
                            ...inputOf(template),
                            id: undefined,
                            name: `${template.name.slice(0, TEMPLATE_LIMITS.name - 7)} (copy)`,
                          }),
                        ({ id }) => setSelectedId(id ?? null),
                      )
                    }
                    onDelete={() => {
                      const defaultFor = TEMPLATE_TYPES.filter(
                        ({ id }) => defaults[id] === template.id,
                      ).map(({ id }) => id);
                      run(
                        () => deleteAction(template.id),
                        () => {
                          setDeleted({ template, defaultFor });
                          if (editing !== "new" && editing?.id === template.id) setEditing(null);
                        },
                      );
                    }}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
                No template matches. Try another type, or create one.
              </p>
            )}
          </section>
        </div>

        {selected ? <TemplatePreview template={selected} /> : null}
      </div>

      <div
        role="status"
        className={cn(
          deleted &&
            "bg-foreground text-background fixed inset-x-4 bottom-4 z-50 mx-auto flex w-fit max-w-full items-center gap-4 rounded-xl px-4 py-3 text-sm shadow-lg",
        )}
      >
        {deleted ? (
          <>
            <span className="min-w-0 truncate">Deleted {deleted.template.name}</span>
            <button
              type="button"
              className="shrink-0 font-semibold underline underline-offset-4"
              onClick={() => {
                const { template, defaultFor } = deleted;
                setDeleted(null);
                run(
                  () => saveAction(inputOf(template), defaultFor),
                  () => setSelectedId(template.id),
                );
              }}
            >
              Undo
            </button>
          </>
        ) : null}
      </div>
    </SettingsShell>
  );
}

function TemplateCard({
  template,
  isDefault,
  selected,
  pending,
  onSelect,
  onEdit,
  onTypes,
  onDuplicate,
  onDelete,
}: {
  template: ContentTemplate;
  isDefault: boolean;
  selected: boolean;
  pending: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onTypes: (types: TemplateType[]) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { name, description, types, built_in: builtIn } = template;
  const target = composerFor(types);

  return (
    <li
      className={cn(
        "space-y-3 rounded-xl border p-4",
        selected ? "border-primary bg-primary/5" : "bg-secondary/40",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="font-heading font-semibold">{name}</h3>
            {isDefault ? <Badge variant="highlight">Default</Badge> : null}
            {builtIn ? null : <Badge variant="outline">Custom</Badge>}
          </div>
          <p className="text-muted-foreground text-sm">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {target ? (
            <Link
              href={composerHref(target.composer!, template.id)}
              className={cn(buttonVariants({ size: "sm" }), "rounded-chip px-3")}
            >
              <IconPlus aria-hidden />
              New from template
            </Link>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="rounded-chip px-3"
            aria-pressed={selected}
            onClick={onSelect}
          >
            {selected ? "Previewing" : "Preview"}
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Edit ${name}`}
            onClick={onEdit}
          >
            <IconPencil aria-hidden />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Duplicate ${name}`}
            disabled={pending}
            onClick={onDuplicate}
          >
            <IconCopyPlus aria-hidden />
          </Button>
          {builtIn ? null : (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label={`Delete ${name}`}
              disabled={pending}
              onClick={onDelete}
            >
              <IconTrash aria-hidden />
            </Button>
          )}
        </div>
      </div>

      <div
        role="group"
        aria-label={`Attach ${name} to`}
        className="flex flex-wrap items-center gap-1.5 border-t pt-3"
      >
        <span className="text-muted-foreground mr-1 text-xs">Attached to</span>
        {TEMPLATE_TYPES.map(({ id, label }) => {
          const attached = types.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={attached}
              disabled={pending}
              onClick={() =>
                onTypes(
                  TEMPLATE_TYPES.map((type) => type.id).filter((type) =>
                    type === id ? !attached : types.includes(type),
                  ),
                )
              }
              className={cn(
                settingsChipClass,
                "h-7 px-2.5 disabled:opacity-60",
                attached ? settingsChipActiveClass : "hover:text-foreground hover:bg-muted",
              )}
            >
              {attached ? <IconCheck aria-hidden /> : <IconPlus aria-hidden />}
              {label}
            </button>
          );
        })}
      </div>
    </li>
  );
}

function TemplateForm({
  template,
  pending,
  onCancel,
  onSave,
}: {
  template: ContentTemplate | null;
  pending: boolean;
  onCancel: () => void;
  onSave: (input: ContentTemplateInput) => void;
}) {
  const form = useRef<HTMLFormElement>(null);

  // Edit is pressed further down the page, so bring the form to the reader.
  useEffect(() => {
    form.current?.scrollIntoView({ block: "nearest" });
    form.current?.querySelector("input")?.focus({ preventScroll: true });
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const text = (name: string) => String(values.get(name) ?? "");
    onSave({
      id: template?.id,
      name: text("name"),
      description: text("description"),
      body: text("body"),
      types: template ? (template.types as TemplateType[]) : [text("type") as TemplateType],
    });
  }

  return (
    <form
      ref={form}
      onSubmit={submit}
      aria-labelledby="template-form-title"
      className="bg-secondary/40 @container scroll-mt-20 space-y-4 rounded-xl border p-4"
    >
      <h3 id="template-form-title" className="font-heading font-semibold">
        {template ? `Edit ${template.name}` : "New template"}
      </h3>
      <div className={cn("grid gap-4", !template && "@lg:grid-cols-2")}>
        <div className="space-y-1.5">
          <Label htmlFor="template-name">Name</Label>
          <Input
            id="template-name"
            name="name"
            defaultValue={template?.name}
            maxLength={TEMPLATE_LIMITS.name}
            autoComplete="off"
            required
          />
        </div>
        {template ? null : (
          <div className="space-y-1.5">
            <Label htmlFor="template-type">Attach to</Label>
            <select id="template-type" name="type" className={cn(fieldClass, "h-11")}>
              {TEMPLATE_TYPES.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="template-description">Short description</Label>
        <Input
          id="template-description"
          name="description"
          defaultValue={template?.description}
          maxLength={TEMPLATE_LIMITS.description}
          placeholder="When to use it, in one line"
          autoComplete="off"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="template-body">Starter text</Label>
        <textarea
          id="template-body"
          name="body"
          rows={10}
          defaultValue={template?.body}
          maxLength={TEMPLATE_LIMITS.body}
          aria-describedby="template-body-hint"
          required
          className={cn(fieldClass, "py-2.5 font-mono leading-relaxed")}
        />
        <p id="template-body-hint" className="text-muted-foreground text-xs">
          Plain text, with an empty line between paragraphs and `backticks` around code. Put each
          part to fill in inside [[double brackets]]: a page cannot be published with one left in.
        </p>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" className="rounded-chip px-4" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="rounded-chip px-5" disabled={pending}>
          <IconDeviceFloppy aria-hidden />
          {template ? "Save template" : "Save and attach"}
        </Button>
      </div>
    </form>
  );
}

function TemplatePreview({ template }: { template: ContentTemplate }) {
  const [raw, setRaw] = useState(false);
  const target = composerFor(template.types);
  const attached = TEMPLATE_TYPES.filter(({ id }) => template.types.includes(id));

  return (
    <aside
      aria-label="Template preview"
      className={cn(settingsCardClass, "min-w-0 space-y-4 @4xl:sticky @4xl:top-20")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-heading text-lg font-semibold tracking-tight">{template.name}</h2>
          <p className="text-muted-foreground text-sm">{template.description}</p>
        </div>
        <div role="group" aria-label="Preview mode" className="flex shrink-0 gap-1">
          <button type="button" aria-pressed={!raw} onClick={() => setRaw(false)} className={pillTab(!raw)}>
            Visual
          </button>
          <button type="button" aria-pressed={raw} onClick={() => setRaw(true)} className={pillTab(raw)}>
            Text
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {attached.length ? (
          attached.map(({ id, label }) => {
            const TypeIcon = TYPE_ICONS[id];
            return (
              <Badge key={id} variant="secondary">
                <TypeIcon aria-hidden />
                {label}
              </Badge>
            );
          })
        ) : (
          <span className="text-muted-foreground text-xs">Not attached to any type yet</span>
        )}
      </div>

      <div
        // Scrolls, so the keyboard has to be able to reach it.
        tabIndex={0}
        role="region"
        aria-label="Starter text"
        className="bg-secondary/40 focus-visible:ring-ring/50 max-h-[26rem] overflow-y-auto rounded-xl border p-4 outline-none focus-visible:ring-3"
      >
        {raw ? (
          <pre className="font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
            {template.body}
          </pre>
        ) : (
          <Prose body={template.body} lead={false} />
        )}
      </div>

      <div className="flex flex-wrap gap-2 border-t pt-4">
        <CopyButton text={template.body} label="Copy text" className="rounded-chip px-3" />
        {target ? (
          <Link
            href={composerHref(target.composer!, template.id)}
            className={cn(buttonVariants({ size: "sm" }), "rounded-chip px-3")}
          >
            <IconExternalLink aria-hidden />
            Open in editor
          </Link>
        ) : null}
      </div>
    </aside>
  );
}

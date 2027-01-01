"use client";

import { IconCheck, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import type { CollectionFormState } from "@/app/(site)/admin/collections/actions";
import { BodyEditor, type StarterTemplate } from "@/components/features/admin/BodyEditor";
import { chipButtonClass, contentCardClass, contentFieldClass } from "@/components/features/admin/content-styles";
import {
  CONTENT_STATUSES,
  CoverField,
  coverOf,
  SelectField,
  SeoFields,
  slugify,
  useLeaveWarning,
} from "@/components/features/admin/EditorParts";
import type { MediaItem } from "@/components/features/admin/MediaParts";
import { StarterNote } from "@/components/features/admin/StarterNote";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { collectionColumns } from "@/lib/collection-body";
import { COLLECTION_CATEGORIES } from "@/lib/collections";
import { keepTyped } from "@/lib/keep-typed";
import { countLabel } from "@/lib/plural";
import type { Collection } from "@/lib/queries/collections";
import type { ToolChoice } from "@/lib/queries/tools";
import { fillTitle } from "@/lib/seo-settings";
import { toolCategoryLabel } from "@/lib/tool-categories";
import { cn } from "@/lib/utils";

type Props = {
  /** Null when creating. Its presence is what makes this an edit form. */
  collection: Collection | null;
  action: (state: CollectionFormState, formData: FormData) => Promise<CollectionFormState>;
  /** What the editor opens with: the saved guide, or a new one's starter. */
  initialHtml: string;
  /** The tools already in it, in order. */
  initialTools: string[];
  /** Guides in the collection. They stay as they are. */
  otherMembers: number;
  /** Steps and a checklist in the code are tied to this address. */
  slugLocked: boolean;
  toolChoices: ToolChoice[];
  templates: StarterTemplate[];
  canManageTemplates: boolean;
  media: MediaItem[];
  /** The site-wide title template, for the search preview. */
  titleTemplate: string;
};

export function CollectionForm({
  collection,
  action,
  initialHtml,
  initialTools,
  otherMembers,
  slugLocked,
  toolChoices,
  templates,
  canManageTemplates,
  media,
  titleTemplate,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [title, setTitle] = useState(collection?.title ?? "");
  const [slug, setSlug] = useState(collection?.slug ?? "");
  // A new collection's slug follows its title until someone edits the slug.
  const [ownSlug, setOwnSlug] = useState(Boolean(collection));
  const [html, setHtml] = useState(initialHtml);
  const [cover, setCover] = useState(coverOf(collection));
  const [tools, setTools] = useState(initialTools);
  /** Picked in the menu, not added yet. */
  const [adding, setAdding] = useState("");
  const [edited, setEdited] = useState(false);
  useLeaveWarning(edited && !pending);

  const path = `/collections/${slug || "your-slug"}`;
  const heading = collection ? "Edit collection" : "New collection";
  const available = toolChoices.filter((tool) => !tools.includes(tool.id));

  return (
    <section aria-label={heading} className={contentCardClass}>
      <header className="flex items-start justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="font-heading text-lg font-semibold">{heading}</h2>
          <p className="text-muted-foreground text-sm">
            {collection
              ? `Updating /collections/${collection.slug}`
              : "Draft or publish a curated stack for /collections."}
          </p>
        </div>
        <button
          type="button"
          disabled={!edited}
          // A reload is a full reset; the browser asks first, as for any unsaved page.
          onClick={() => window.location.reload()}
          className={cn(chipButtonClass, "bg-secondary text-muted-foreground")}
        >
          Reset
        </button>
      </header>

      <form
        action={formAction}
        onSubmit={keepTyped(formAction)}
        onInput={() => setEdited(true)}
        className="flex flex-col gap-5 pt-5"
      >
        <div className="grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="space-y-1.5">
            <Label htmlFor="title">Stack title</Label>
            <Input
              id="title"
              name="title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (!ownSlug) setSlug(slugify(event.target.value));
              }}
              placeholder="e.g. Solo SaaS Launch Stack"
              required
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              name="slug"
              value={slug}
              onChange={(event) => {
                setOwnSlug(true);
                setSlug(event.target.value);
              }}
              placeholder="your-slug"
              className="font-mono read-only:opacity-60"
              aria-describedby="slug-hint"
              readOnly={slugLocked}
              required
            />
            <p id="slug-hint" className="text-muted-foreground text-xs">
              <span className="block truncate font-mono text-[11px]">URL: {path}</span>{" "}
              {slugLocked ? "Fixed: this stack's steps and checklist are tied to it." : null}
            </p>
            {collection && slug !== collection.slug ? (
              <p className="text-destructive-ink text-xs">Links to the old address will stop working.</p>
            ) : null}
          </div>
        </div>

        <div className="grid items-end gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)]">
          <SelectField
            name="category"
            label="Category"
            defaultValue={collection ? (collection.category ?? "") : "coding"}
            options={[...COLLECTION_CATEGORIES, { value: "", label: "No category" }]}
          />
          <SelectField
            name="status"
            label="Status"
            defaultValue={collection?.status ?? "draft"}
            options={CONTENT_STATUSES}
          />
          <label className="bg-secondary/60 flex items-center justify-between gap-3 rounded-xl border px-3 py-2">
            <span>
              <span className="block text-sm font-medium">Featured spotlight</span>
              <span className="text-muted-foreground block text-xs">
                Pin to the top of /collections. It replaces the current one.
              </span>
            </span>
            <input
              type="checkbox"
              name="is_spotlight"
              defaultChecked={collection?.is_spotlight ?? false}
              className="size-4 shrink-0"
            />
          </label>
        </div>

        {!collection && html && html === initialHtml ? (
          <StarterNote composer="/admin/collections/new" />
        ) : null}

        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <BodyEditor
              value={html}
              onChange={(next) => {
                setHtml(next);
                setEdited(true);
              }}
              title={title}
              label="Editorial summary & guide"
              noun="collection"
              templates={templates}
              templateType="collections"
              canManageTemplates={canManageTemplates}
              media={media}
            />
            <p className="text-muted-foreground text-xs">
              The first paragraph is the summary on the collection&rsquo;s card and in search.
            </p>
            {/* Left out when untouched, so a title fix never rewrites the text. */}
            {!collection || html !== initialHtml ? <input type="hidden" name="body_html" value={html} /> : null}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            <CoverField
              cover={cover}
              onChange={(next) => {
                setCover(next);
                setEdited(true);
              }}
              media={media}
              hint="Pick cover artwork for this collection. It also becomes its social card."
            />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Tools in stack</span>
                <span aria-live="polite" className="text-muted-foreground font-mono text-[11px] tabular-nums">
                  {tools.length} paired
                </span>
              </div>
              {tools.length ? (
                <ul className="flex flex-wrap gap-1">
                  {tools.map((id) => {
                    const name = toolChoices.find((tool) => tool.id === id)?.name ?? "Unknown tool";
                    return (
                      <li
                        key={id}
                        className="bg-secondary inline-flex items-center gap-1 rounded-chip border py-0.5 pr-1 pl-2.5 text-xs font-medium"
                      >
                        <input type="hidden" name="tool_ids" value={id} />
                        {name}
                        <button
                          type="button"
                          aria-label={`Remove ${name}`}
                          onClick={() => {
                            setTools(tools.filter((other) => other !== id));
                            setEdited(true);
                          }}
                          className="text-muted-foreground hover:text-destructive-ink focus-visible:ring-ring/50 inline-flex size-5 items-center justify-center rounded-full outline-none focus-visible:ring-3"
                        >
                          <IconX aria-hidden className="size-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              <div className="flex gap-1">
                <select
                  value={adding}
                  aria-label="Tool to add"
                  onChange={(event) => setAdding(event.target.value)}
                  className={cn(contentFieldClass, "h-9 min-w-0")}
                >
                  <option value="">Choose a tool</option>
                  {available.map((tool) => (
                    <option key={tool.id} value={tool.id}>
                      {tool.name} ({toolCategoryLabel(tool.category)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!adding}
                  onClick={() => {
                    setTools([...tools, adding]);
                    setAdding("");
                    setEdited(true);
                  }}
                  className={cn(chipButtonClass, "text-primary min-h-9 shrink-0")}
                >
                  + Add tool
                </button>
              </div>
              {otherMembers ? (
                <p className="text-muted-foreground text-xs">
                  {countLabel(otherMembers, "guide")} also in this collection. Saving leaves{" "}
                  {otherMembers === 1 ? "it" : "them"} as is.
                </p>
              ) : null}
            </div>

            <SeoFields
              row={collection}
              path={path}
              title={fillTitle(titleTemplate, title.trim() || "Stack title")}
              summary={collectionColumns(html).description}
              titleHint="Same as the stack title"
            />
          </div>
        </div>

        {state.error ? (
          <p role="alert" className="text-destructive-ink text-sm">
            {state.error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Button type="submit" className="rounded-chip px-6" disabled={pending}>
            <IconCheck aria-hidden />
            {pending ? "Saving…" : collection ? "Save changes" : "Create collection"}
          </Button>
          <Link
            href="/admin/collections"
            className={buttonVariants({ variant: "secondary", className: "rounded-chip px-4" })}
          >
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}

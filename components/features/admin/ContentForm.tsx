"use client";

import { IconCheck, IconExternalLink } from "@tabler/icons-react";
import Link from "next/link";
import { useActionState, useState } from "react";

import type { ContentFormState } from "@/app/(site)/admin/content/actions";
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
  type Option,
} from "@/components/features/admin/EditorParts";
import type { MediaItem } from "@/components/features/admin/MediaParts";
import { StarterNote } from "@/components/features/admin/StarterNote";
import { ANNOUNCEMENT_KINDS, announcementKind } from "@/lib/announcement-kind";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PEOPLE } from "@/lib/byline";
import { bodyColumns, textToHtml } from "@/lib/content-html";
import { keepTyped } from "@/lib/keep-typed";
import { contentHref, contentTypeLabel, CONTENT_PILLARS, CONTENT_TYPES } from "@/lib/learn";
import type { Content } from "@/lib/queries/content";
import { ROLE_LEVELS } from "@/lib/role-level";
import { fillTitle } from "@/lib/seo-settings";
import { plainSummary } from "@/lib/structured-data";
import { cn } from "@/lib/utils";
import { dateLabel } from "@/lib/whats-new";

type Props = {
  /** Null when creating. Its presence is what makes this an edit form. */
  content: Content | null;
  action: (
    state: ContentFormState,
    formData: FormData,
  ) => Promise<ContentFormState>;
  templates: StarterTemplate[];
  /** What a new piece opens with. */
  starter: string;
  /** Writing for /blog: pick a kind of post instead of a Learn type. */
  announcement: boolean;
  canManageTemplates: boolean;
  media: MediaItem[];
  /** The site-wide title template, for the search preview. */
  titleTemplate: string;
};

const AUDIENCES: Option[] = [
  { value: "", label: "None — not a role guide" },
  { value: "enduser", label: "End user" },
  { value: "author", label: "Author" },
  { value: "admin", label: "Admin" },
  { value: "seller", label: "Seller" },
];

/*
 * Everyone creditable, built from the map rather than listed again (VIB-235).
 * "No one" is first because most pieces have no contributor.
 */
const CONTRIBUTORS: Option[] = [
  { value: "", label: "No one — author only" },
  ...Object.entries(PEOPLE).map(([value, p]) => ({ value, label: p.name })),
];

/** What the editor opens with: the saved HTML, or the plain text made into it. */
function startingBody(content: Content): string {
  return content.body_html ?? textToHtml(content.body ?? "", content.type === "cheatsheet");
}

export function ContentForm({
  content,
  action,
  templates,
  starter,
  announcement,
  canManageTemplates,
  media,
  titleTemplate,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  const [title, setTitle] = useState(content?.title ?? "");
  const [slug, setSlug] = useState(content?.slug ?? "");
  // A new article's slug follows its title until someone edits the slug.
  const [ownSlug, setOwnSlug] = useState(Boolean(content));
  const templateType = announcement ? "announcements" : "learn";
  const base = announcement ? "/admin/announcements" : "/admin/content";
  const noun = announcement ? "announcement" : "article";
  const heading = content ? `Edit ${noun}` : `New ${noun}`;
  const [initialHtml] = useState(() => (content ? startingBody(content) : starter));
  const [html, setHtml] = useState(initialHtml);
  const [cover, setCover] = useState(coverOf(content));
  const [edited, setEdited] = useState(false);
  useLeaveWarning(edited && !pending);

  // Built from sections in a migration; only its plain intro is edited here.
  const structured = Boolean(content?.blocks);
  const path = contentHref(noun, slug || "your-slug");

  const titleRow = (
    <div
      className={cn(
        "grid items-start gap-4",
        announcement ? "sm:grid-cols-2" : "md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]",
      )}
    >
      <div className="space-y-1.5">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            if (!ownSlug) setSlug(slugify(event.target.value));
          }}
          placeholder={announcement ? "e.g. Template library and new editors" : "e.g. Writing a skill worth keeping"}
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
          className="font-mono"
          aria-describedby="slug-hint"
          required
        />
        <p id="slug-hint" className="text-muted-foreground truncate font-mono text-[11px]">
          URL: {path}
        </p>
        {content && slug !== content.slug ? (
          <p className="text-destructive-ink text-xs">Links to the old address will stop working.</p>
        ) : null}
      </div>
    </div>
  );
  const fields = (
    <div className={cn("grid grid-cols-2 gap-3", !announcement && "md:grid-cols-3")}>
      {announcement ? (
        <>
          <input type="hidden" name="type" value="announcement" />
          <SelectField
            name="announcement_kind"
            label="Type"
            defaultValue={content ? announcementKind(content.announcement_kind).value : "release_note"}
            options={ANNOUNCEMENT_KINDS}
          />
        </>
      ) : (
        <SelectField
          name="type"
          label="Type"
          defaultValue={content?.type ?? "article"}
          options={CONTENT_TYPES.filter((value) => value !== "announcement").map((value) => ({
            value,
            label: contentTypeLabel(value),
          }))}
        />
      )}
      <SelectField name="status" label="Status" defaultValue={content?.status ?? "draft"} options={CONTENT_STATUSES} />
      <SelectField
        name="pillar"
        label="Pillar"
        defaultValue={content?.pillar ?? ""}
        options={[{ value: "", label: announcement ? "Announcement" : "Unfiled" }, ...CONTENT_PILLARS]}
      />
      <SelectField
        name="role_level"
        label="Experience level"
        defaultValue={content?.role_level ?? ""}
        options={[{ value: "", label: "Everyone" }, ...ROLE_LEVELS]}
      />
      <SelectField name="audience" label="Audience" defaultValue={content?.audience ?? ""} options={AUDIENCES} />
      <SelectField
        name="contributor_key"
        label="Contributor"
        defaultValue={content?.contributor_key ?? ""}
        options={CONTRIBUTORS}
      />
    </div>
  );
  const note = !content && html && html === starter ? <StarterNote composer={`${base}/new`} /> : null;
  const body = structured ? (
    <div className="space-y-1.5">
      <Label htmlFor="body">Introduction</Label>
      <textarea
        id="body"
        name="body"
        rows={8}
        defaultValue={content?.body ?? ""}
        className={cn(contentFieldClass, "py-2 leading-relaxed")}
      />
      <p className="text-muted-foreground text-sm">
        This guide is built from sections (steps, diagrams, install boxes) that live in the
        code, so only its introduction can be edited here. The sections stay as they are.
      </p>
    </div>
  ) : (
    <>
      <BodyEditor
        value={html}
        onChange={(next) => {
          setHtml(next);
          setEdited(true);
        }}
        title={title}
        noun={noun}
        templates={templates.filter((template) => template.types.includes(templateType))}
        templateType={templateType}
        canManageTemplates={canManageTemplates}
        media={media}
      />
      {/* Left out when untouched, so a title fix never rewrites the body. */}
      {!content || html !== initialHtml ? <input type="hidden" name="body_html" value={html} /> : null}
    </>
  );
  const side = (
    <>
      <CoverField
        cover={cover}
        onChange={(next) => {
          setCover(next);
          setEdited(true);
        }}
        media={media}
        hint={`Pick a cover for this ${noun}. It also becomes its social card.`}
      />
      <SeoFields
        row={content}
        path={path}
        title={fillTitle(titleTemplate, title.trim() || (announcement ? "Announcement title" : "Article title"))}
        summary={plainSummary(bodyColumns(html).body)}
        titleHint={`Same as the ${noun} title`}
      />
    </>
  );
  // Create has nothing to announce: ticking it would stamp revised_at on a brand-new row.
  const announce = content ? (
    <>
      {/*
       * Unticked on every load, even when `revised_at` is already set: ticking
       * means "announce this edit, now", not "this row was revised before".
       */}
      <div className="flex items-start gap-3">
        <input
          id="announce_revision"
          name="announce_revision"
          type="checkbox"
          className="border-input mt-0.5 size-4 shrink-0 rounded border"
        />
        <div className="space-y-1">
          <Label htmlFor="announce_revision">Announce this change</Label>
          <p className="text-muted-foreground text-sm">
            Puts it in What&rsquo;s new, dated today. Leave unticked for a
            typo, a tag change or anything a reader would not care about.
          </p>
        </div>
      </div>
  
      <div className="space-y-2">
        <Label htmlFor="revision_note">What changed</Label>
        <Input
          id="revision_note"
          name="revision_note"
          defaultValue=""
          placeholder="Added Opus 5.5 pricing"
        />
        <p className="text-muted-foreground text-sm">
          Used only when Announce this change is ticked.
        </p>
      </div>
  
      {/*
       * Only when there is something to take back (VIB-232). Its own
       * control, not an unticked announce box: unticking means "this edit
       * is not worth announcing" and must leave an earlier announcement
       * alone, which is why the two cannot be the same checkbox.
       */}
      {content.revised_at ? (
        <div className="flex items-start gap-3">
          <input
            id="clear_announcement"
            name="clear_announcement"
            type="checkbox"
            className="border-input mt-0.5 size-4 shrink-0 rounded border"
          />
          <div className="min-w-0 space-y-1">
            <Label htmlFor="clear_announcement">
              Clear the announcement
            </Label>
            <p className="text-muted-foreground text-sm break-words">
              Takes it out of What&rsquo;s new. Announced{" "}
              {dateLabel(content.revised_at)}: &ldquo;{content.revision_note}
              &rdquo;.
            </p>
          </div>
        </div>
      ) : null}
    </>
  ) : null;
  const actions = (
    <>
      {state.error ? (
        <p role="alert" className="text-destructive-ink text-sm">
          {state.error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        <Button type="submit" className="rounded-chip px-6" disabled={pending}>
          <IconCheck aria-hidden />
          {pending ? "Saving…" : content ? "Save changes" : `Create ${noun}`}
        </Button>
        <Link href={base} className={buttonVariants({ variant: "secondary", className: "rounded-chip px-4" })}>
          Cancel
        </Link>
        {content ? (
          <Link
            href={`/admin/content/${content.id}/preview`}
            target="_blank"
            className={buttonVariants({ variant: "ghost", className: "text-primary rounded-chip px-4" })}
          >
            <IconExternalLink aria-hidden />
            Preview saved version
          </Link>
        ) : null}
      </div>
    </>
  );

  return (
    <section aria-label={heading} className={contentCardClass}>
      <header className="flex items-start justify-between gap-3 border-b pb-4">
        <div>
          <h2 className="font-heading text-lg font-semibold">{heading}</h2>
          <p className="text-muted-foreground text-sm">
            {content
              ? `Updating ${contentHref(content.type, content.slug)}`
              : `Draft or publish directly to ${announcement ? "/blog" : "/learn"}.`}
          </p>
        </div>
        <button
          type="button"
          disabled={!edited}
          onClick={() => {
            // A reload is a full reset; the browser asks first, as for any unsaved page.
            window.location.reload();
          }}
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
        {announcement ? (
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-4">
              {titleRow}
              {note}
              {body}
              {announce}
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              {fields}
              {side}
              {actions}
            </div>
          </div>
        ) : (
          <>
            {titleRow}
            {fields}
            {note}
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
              {body}
              <div className="flex min-w-0 flex-col gap-4">{side}</div>
            </div>
            {announce}
            {actions}
          </>
        )}
      </form>
    </section>
  );
}

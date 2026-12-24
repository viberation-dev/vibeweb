"use client";

import {
  IconAlertTriangle,
  IconCheck,
  IconDeviceFloppy,
  IconExternalLink,
  IconRestore,
} from "@tabler/icons-react";
import { startTransition, useActionState, useState, type ReactNode } from "react";

import type { SettingsFormState } from "@/app/(site)/admin/settings/actions";
import { SaveStatus } from "@/components/features/admin/SaveStatus";
import { SettingsShell } from "@/components/features/admin/SettingsShell";
import { settingsCardClass } from "@/components/features/admin/settings-styles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  NOINDEX_WARNING,
  ROBOTS_OPTIONS,
  SEO_LIMITS,
  defaultSeo,
  fillTitle,
  isIndexed,
  sameSeo,
  type RobotsDirective,
  type SeoSettings,
} from "@/lib/seo-settings";
import { cn } from "@/lib/utils";

const FORM_ID = "seo-settings";
const labelClass = "text-sm font-semibold";
const hintClass = "text-muted-foreground text-xs";
const fieldClass =
  "border-input bg-card dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-xl border px-3.5 text-base md:text-sm outline-none focus-visible:ring-3";

const FILES = [
  { key: "sitemap", label: "sitemap.xml", hint: "Pages for search engines", path: "/sitemap.xml" },
  { key: "llms", label: "llms.txt", hint: "Site map for AI crawlers", path: "/llms.txt" },
  { key: "jsonLd", label: "JSON-LD", hint: "Schema.org data on pages", path: null },
] as const;

type Props = {
  saved: SeoSettings;
  brandName: string;
  origin: string;
  sitemapCount: number | null;
  action: (state: SettingsFormState, draft: SeoSettings) => Promise<SettingsFormState>;
  /** The history card, rendered on the server. */
  history: ReactNode;
};

/** One search result, drawn the way Google lays it out. */
function SearchResult({ url, title, text }: { url: string; title: string; text: string }) {
  return (
    <div className="bg-background space-y-1 rounded-xl border p-3">
      <p className="text-muted-foreground truncate text-xs">{url}</p>
      <p className="text-primary truncate text-base font-medium">{title}</p>
      <p className="text-muted-foreground line-clamp-3 text-xs break-words">{text}</p>
    </div>
  );
}

/** The SEO & Indexing area. Nothing reaches the site until Save. */
export function SeoWorkspace({ saved, brandName, origin, sitemapCount, action, history }: Props) {
  const [state, dispatch, pending] = useActionState(action, {});
  const [draft, setDraft] = useState(saved);

  // A save tidies what was typed; start again from what was stored.
  const signature = JSON.stringify(saved);
  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setDraft(saved);
  }

  const stock = defaultSeo(brandName);
  const unsaved = !sameSeo(saved, draft);
  const hidden = !isIndexed(draft.robots);
  const host = origin.replace(/^https?:\/\//, "");
  const set = (patch: Partial<SeoSettings>) => setDraft({ ...draft, ...patch });

  function save() {
    if (
      hidden &&
      isIndexed(saved.robots) &&
      !window.confirm(NOINDEX_WARNING)
    ) {
      return;
    }
    startTransition(() => dispatch(draft));
  }

  return (
    <SettingsShell
      area="seo"
      description="What search engines and AI crawlers are told about the site."
      unsaved={unsaved}
      status={<SaveStatus pending={pending} unsaved={unsaved} />}
      actions={
        <>
          <Button
            type="button"
            variant="outline"
            className="rounded-chip px-4"
            disabled={sameSeo(draft, stock) || pending}
            onClick={() => setDraft(stock)}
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
          <form
            id={FORM_ID}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
            className="space-y-6"
          >
            <section className={cn(settingsCardClass, "@container space-y-5")}>
              <div className="space-y-3">
                <div>
                  <h2 className="font-heading text-xl font-semibold tracking-tight">
                    Global metadata
                  </h2>
                  <p className="text-muted-foreground text-sm">
                    Titles, descriptions and indexing for every page.
                  </p>
                </div>
                <Button type="submit" className="rounded-chip px-4" disabled={!unsaved || pending}>
                  <IconCheck aria-hidden />
                  Save SEO
                </Button>
                {state.error && unsaved && !pending ? (
                  <p role="alert" className="text-destructive text-sm">
                    {state.error}
                  </p>
                ) : null}
              </div>

              <div className="grid gap-4 @2xl:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="seo-title" className={labelClass}>
                    Title template
                  </label>
                  <Input
                    id="seo-title"
                    value={draft.titleTemplate}
                    maxLength={SEO_LIMITS.titleTemplate}
                    aria-describedby="seo-title-hint"
                    autoComplete="off"
                    onChange={(event) => set({ titleTemplate: event.target.value })}
                  />
                  <p id="seo-title-hint" className={hintClass}>
                    %s is the page name. The homepage shows the brand name alone.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="seo-origin" className={labelClass}>
                    Canonical base URL
                  </label>
                  <Input id="seo-origin" value={origin} readOnly aria-describedby="seo-origin-hint" />
                  <p id="seo-origin-hint" className={hintClass}>
                    Fixed in the code, so it always matches the real address.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <label htmlFor="seo-description" className={labelClass}>
                    Default meta description
                  </label>
                  <span className="text-muted-foreground font-mono text-xs tabular-nums">
                    {draft.description.length}/{SEO_LIMITS.description}
                  </span>
                </div>
                <textarea
                  id="seo-description"
                  rows={3}
                  value={draft.description}
                  maxLength={SEO_LIMITS.description}
                  aria-describedby="seo-description-hint"
                  onChange={(event) => set({ description: event.target.value })}
                  className={cn(fieldClass, "py-2.5")}
                />
                <p id="seo-description-hint" className={hintClass}>
                  Used on the homepage and any page without its own description.
                </p>
              </div>

              <div className="grid gap-4 @2xl:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="seo-robots" className={labelClass}>
                    Default robots directive
                  </label>
                  <select
                    id="seo-robots"
                    value={draft.robots}
                    aria-describedby="seo-robots-hint"
                    onChange={(event) => set({ robots: event.target.value as RobotsDirective })}
                    className={cn(fieldClass, "h-11")}
                  >
                    {ROBOTS_OPTIONS.map(({ id }) => (
                      <option key={id}>{id}</option>
                    ))}
                  </select>
                  <p id="seo-robots-hint" className={hintClass}>
                    {ROBOTS_OPTIONS.find(({ id }) => id === draft.robots)?.hint}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="seo-x" className={labelClass}>
                    X / Twitter card handle
                  </label>
                  <Input
                    id="seo-x"
                    value={draft.xHandle}
                    maxLength={16}
                    placeholder="@viberation"
                    aria-describedby="seo-x-hint"
                    autoComplete="off"
                    onChange={(event) => set({ xHandle: event.target.value })}
                  />
                  <p id="seo-x-hint" className={hintClass}>
                    Credited when a page is shared on X. Leave empty for none.
                  </p>
                </div>
              </div>

              {hidden ? (
                <p
                  role="status"
                  className="border-destructive/40 text-destructive flex items-start gap-2 rounded-xl border p-3 text-sm"
                >
                  <IconAlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                  With this saved, the whole site drops out of search results.
                </p>
              ) : null}
            </section>

            <section className={cn(settingsCardClass, "@container space-y-4")}>
              <div>
                <h2 className="font-heading text-xl font-semibold tracking-tight">
                  Sitemap, llms.txt and structured data
                </h2>
                <p className="text-muted-foreground text-sm">
                  Written from the published pages and refreshed hourly. Keep them on unless
                  something is wrong with one.
                </p>
              </div>
              <div className="grid gap-3 @2xl:grid-cols-3">
                {FILES.map(({ key, label, hint, path }) => (
                  <div key={key} className="bg-secondary/40 space-y-2 rounded-xl border p-3">
                    <label className="flex cursor-pointer items-center justify-between gap-3">
                      <span>
                        <span className="block text-sm font-medium">{label}</span>
                        <span className="text-muted-foreground block text-xs">
                          {key === "sitemap" && sitemapCount !== null
                            ? `${sitemapCount} URLs`
                            : hint}
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={draft[key]}
                        onChange={(event) => set({ [key]: event.target.checked })}
                        className="accent-primary size-4 shrink-0"
                      />
                    </label>
                    {path && saved[key] ? (
                      <a
                        href={path}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
                      >
                        Open {label}
                        <IconExternalLink aria-hidden className="size-3.5" />
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          </form>
          {history}
        </div>

        <aside
          aria-label="Search preview"
          className={cn(settingsCardClass, "space-y-4 @4xl:sticky @4xl:top-20")}
        >
          <div>
            <h2 className="font-heading text-lg font-semibold tracking-tight">Search preview</h2>
            <p className="text-muted-foreground text-sm">
              About how Google shows the homepage and a tool page
            </p>
          </div>
          <SearchResult url={host} title={brandName} text={draft.description} />
          <SearchResult
            url={`${host} › tools › claude-code`}
            title={fillTitle(draft.titleTemplate, "Claude Code")}
            text="Tool pages use the tool's own tagline here, not the default description."
          />
          <div className="bg-secondary flex flex-wrap items-center justify-between gap-2 rounded-chip border px-3 py-2 text-xs">
            <span className="text-muted-foreground">Indexing status</span>
            <span className={cn("font-mono", hidden ? "text-destructive" : "text-success")}>
              {draft.robots}
            </span>
          </div>
        </aside>
      </div>
    </SettingsShell>
  );
}

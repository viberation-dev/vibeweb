import type { SupabaseClient } from "@supabase/supabase-js";

import { parseDesignTokens } from "@/lib/design-tokens";
import { CODE_USES, type MediaSource } from "@/lib/media";
import { TOOL_LOGOS } from "@/lib/tool-logos";
import type { MediaEdit, MediaVariant, NewMedia } from "@/lib/validation/media";
import type { Database, Tables } from "@/types/supabase";

export type MediaAsset = Tables<"media_assets">;

type Client = SupabaseClient<Database>;

const BUCKET = "media";
/** PostgREST returns at most this many rows. */
const ROW_CAP = 1000;

/** Every upload, newest first. Staff only, by RLS. */
export async function listMedia(client: Client): Promise<MediaAsset[]> {
  // ponytail: the newest 1000 uploads; page the library before it gets there.
  const { data, error } = await client
    .from("media_assets")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(`listMedia: ${error.message}`);
  return data;
}

export async function getMedia(client: Client, id: string): Promise<MediaAsset | null> {
  const { data, error } = await client.from("media_assets").select("*").eq("id", id).maybeSingle();

  if (error) throw new Error(`getMedia(${id}): ${error.message}`);
  return data;
}

export async function createMedia(client: Client, media: NewMedia): Promise<void> {
  const { error } = await client.from("media_assets").insert(media);
  if (error) throw new Error(`createMedia(${media.filename}): ${error.message}`);
}

export async function updateMedia(
  client: Client,
  id: string,
  values: MediaEdit | { variants: MediaVariant[] },
): Promise<void> {
  const { error } = await client
    .from("media_assets")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", id)
    // .single() turns "no row matched" into an error instead of a silent no-op.
    .select("id")
    .single();

  if (error) throw new Error(`updateMedia(${id}): ${error.message}`);
}

export async function deleteMediaRow(client: Client, id: string): Promise<void> {
  const { error } = await client.from("media_assets").delete().eq("id", id);
  if (error) throw new Error(`deleteMediaRow(${id}): ${error.message}`);
}

/**
 * Stores one file. Called from the browser, straight to Storage: a server
 * action is capped at 3MB. The bucket enforces size, type and staff-only.
 */
export async function uploadMediaFile(client: Client, path: string, file: Blob): Promise<void> {
  const { error } = await client.storage.from(BUCKET).upload(path, file, {
    contentType: file.type,
    // A path is never reused, so browsers can keep it for a year.
    cacheControl: "31536000",
  });
  if (error) throw new Error(`uploadMediaFile(${path}): ${error.message}`);
}

export async function removeMediaFiles(client: Client, paths: string[]): Promise<void> {
  if (!paths.length) return;
  const { error } = await client.storage.from(BUCKET).remove(paths);
  if (error) throw new Error(`removeMediaFiles: ${error.message}`);
}

/**
 * Every place that can show a picture, as text to search. Drafts included:
 * a file an unpublished guide needs is still in use.
 */
export async function listMediaSources(client: Client): Promise<MediaSource[]> {
  const [content, collections, testimonials, wizards, tools, settings] = await Promise.all([
    client.from("content").select("id, title, body, body_html, cover_image, blocks"),
    client.from("collections").select("id, title, body_html, cover_image"),
    client.from("testimonials").select("id, author_name, quote_html"),
    client.from("wizards").select("slug, title, steps"),
    client.from("tools").select("slug, name, description_html"),
    client.from("site_settings").select("design_tokens"),
  ]);

  for (const { data, error } of [content, collections, testimonials, wizards, tools, settings]) {
    if (error) throw new Error(`listMediaSources: ${error.message}`);
    // Deleting trusts this list, so a cut-off one must not pass for "unused".
    if (data.length >= ROW_CAP) throw new Error("listMediaSources: more rows than one page holds.");
  }

  return [
    ...(content.data ?? []).map((row) => ({
      label: row.title,
      href: `/admin/content/${row.id}`,
      text: `${row.body ?? ""}\n${row.body_html ?? ""}\n${row.cover_image ?? ""}\n${JSON.stringify(row.blocks)}`,
    })),
    ...(collections.data ?? []).map((row) => ({
      label: `Collection: ${row.title}`,
      href: `/admin/collections/${row.id}`,
      text: `${row.body_html ?? ""}\n${row.cover_image ?? ""}`,
    })),
    ...(testimonials.data ?? []).map((row) => ({
      label: `Testimonial: ${row.author_name}`,
      href: `/admin/testimonials/${row.id}`,
      text: row.quote_html ?? "",
    })),
    ...(wizards.data ?? []).map((row) => ({
      label: `Walkthrough: ${row.title}`,
      href: `/walkthroughs/${row.slug}`,
      text: JSON.stringify(row.steps),
    })),
    ...(tools.data ?? [])
      .filter((row) => TOOL_LOGOS[row.slug] || row.description_html)
      .map((row) => ({
        label: row.name,
        href: `/tools/${row.slug}`,
        text: `${TOOL_LOGOS[row.slug] ? `/logos/${TOOL_LOGOS[row.slug]}` : ""}\n${row.description_html ?? ""}`,
      })),
    ...(settings.data ?? []).map((row) => ({
      label: "Site settings, Identity",
      href: "/admin/settings",
      // With the slash in front that findUses looks for.
      text: Object.values(parseDesignTokens(row.design_tokens).media ?? {})
        .map((path) => `/${path}`)
        .join("\n"),
    })),
    ...Object.entries(CODE_USES).map(([text, label]) => ({ label, text })),
  ];
}

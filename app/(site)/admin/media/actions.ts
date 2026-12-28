"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/integrations/supabase/server";
import { findUses } from "@/lib/media";
import {
  createMedia,
  deleteMediaRow,
  getMedia,
  listMediaSources,
  removeMediaFiles,
  updateMedia,
} from "@/lib/queries/media";
import { requireStaff } from "@/lib/staff";
import {
  mediaEdit,
  mediaVariants,
  mediaVariantsEdit,
  newMedia,
  type MediaEdit,
  type MediaVariant,
  type NewMedia,
} from "@/lib/validation/media";

/*
 * Every action checks requireStaff() so it answers like the page does. The
 * boundary is RLS: media_assets and the `media` bucket are staff-only.
 *
 * Failures come back as `error` rather than a throw, because the library
 * keeps the staff member's place and shows the message beside the asset.
 */
export type MediaResult = { error?: string };

const PAGE = "/admin/media";

async function attempt(work: () => Promise<void>, message: string): Promise<MediaResult> {
  try {
    await work();
  } catch (error) {
    console.error(error);
    return { error: message };
  }
  revalidatePath(PAGE);
  return {};
}

/** Records files the browser has already put in Storage. */
export async function createMediaAction(input: NewMedia): Promise<MediaResult> {
  await requireStaff(PAGE);
  const parsed = newMedia.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const client = await createClient();
  return attempt(() => createMedia(client, parsed.data), "The upload could not be saved.");
}

export async function saveMediaAction(id: string, input: MediaEdit): Promise<MediaResult> {
  await requireStaff(PAGE);
  const parsed = mediaEdit.safeParse(input);
  if (!z.uuid().safeParse(id).success) return { error: "Unknown asset." };
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const client = await createClient();
  return attempt(() => updateMedia(client, id, parsed.data), "The details could not be saved.");
}

/**
 * Points an asset at freshly made copies and deletes the ones they replace.
 * A copy that is in use somewhere is kept, so no page loses its picture.
 */
export async function replaceVariantsAction(
  id: string,
  variants: MediaVariant[],
): Promise<MediaResult> {
  await requireStaff(PAGE);
  const parsed = mediaVariantsEdit.safeParse({ id, variants });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const client = await createClient();
  return attempt(async () => {
    const [asset, sources] = await Promise.all([getMedia(client, id), listMediaSources(client)]);
    if (!asset) throw new Error(`replaceVariantsAction: no asset ${id}`);
    // Parsed before the write, so a failure here leaves the asset as it was.
    const previous = mediaVariants.parse(asset.variants);
    await updateMedia(client, id, { variants: parsed.data.variants });

    const kept = new Set(parsed.data.variants.map((variant) => variant.path));
    const old = previous
      .map((variant) => variant.path)
      .filter((path) => !kept.has(path) && !findUses(`/${path}`, sources).length);
    // The swap is done; a leftover file is harmless and must not report failure.
    await removeMediaFiles(client, old).catch(console.error);
  }, "The copies could not be replaced.");
}

/** Deletes an upload for good. Refused while any page still shows it. */
export async function deleteMediaAction(id: string): Promise<MediaResult> {
  await requireStaff(PAGE);
  if (!z.uuid().safeParse(id).success) return { error: "Unknown asset." };

  const client = await createClient();
  let uses: string[] = [];
  const result = await attempt(async () => {
    const [asset, sources] = await Promise.all([getMedia(client, id), listMediaSources(client)]);
    if (!asset) return;
    // Checked again here: the page's own list can be minutes old.
    uses = findUses(`/${id}/`, sources).map((use) => use.label);
    if (uses.length) return;

    // Files first. If that fails the row still points at them and it can be
    // retried; the other way round they would be stranded in the bucket.
    const copies = mediaVariants.parse(asset.variants).map((variant) => variant.path);
    await removeMediaFiles(client, [asset.path, ...copies]);
    await deleteMediaRow(client, id);
  }, "The asset could not be deleted.");

  return uses.length ? { error: `Still used on: ${uses.join(", ")}.` } : result;
}

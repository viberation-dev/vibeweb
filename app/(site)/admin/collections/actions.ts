"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { collectionColumns, collectionEditorHtml } from "@/lib/collection-body";
import { COLLECTION_GUIDES } from "@/lib/collection-guides";
import { BLANK_LEFT, unfilledBlank } from "@/lib/content-templates";
import { createClient } from "@/lib/integrations/supabase/server";
import {
  deleteCollection,
  getCollectionById,
  saveCollection,
  setCollectionStatus,
} from "@/lib/queries/collections";
import { requireStaff } from "@/lib/staff";
import { collectionEditorSchema } from "@/lib/validation/collection";

export type CollectionFormState = { error?: string };

/** Everywhere a collection shows up, except pages that only count them: those refresh hourly. */
function revalidateCollections() {
  revalidatePath("/collections", "layout");
  revalidatePath("/");
  revalidatePath("/new");
  revalidatePath("/admin/collections", "layout");
}

/**
 * Create or update one collection and the tools in it.
 *
 * `requireStaff()` answers like the page does. The boundary is RLS:
 * collections and collection_items are staff-write.
 */
export async function saveCollectionAction(
  id: string | null,
  _previous: CollectionFormState,
  formData: FormData,
): Promise<CollectionFormState> {
  await requireStaff("/admin/collections");

  const supabase = await createClient();
  const before = id ? await getCollectionById(supabase, id) : null;
  if (id && !before) {
    return { error: "This collection no longer exists. It may have been deleted." };
  }

  // The editor sends its HTML only when it changed. Without it the text stays as it is.
  const html = formData.get("body_html");
  const typed = typeof html === "string" ? collectionColumns(html) : null;
  const written = typed ?? {
    description: before?.description ?? "",
    body_html: before?.body_html ?? null,
    text: before ? collectionColumns(collectionEditorHtml(before)).text : "",
  };

  const parsed = collectionEditorSchema.safeParse({
    ...written,
    title: formData.get("title"),
    slug: formData.get("slug"),
    category: formData.get("category"),
    status: formData.get("status"),
    is_spotlight: formData.get("is_spotlight"),
    tool_ids: formData.getAll("tool_ids"),
    cover_image: formData.get("cover_image"),
    cover_alt: formData.get("cover_alt"),
    seo_title: formData.get("seo_title"),
    seo_description: formData.get("seo_description"),
    noindex: formData.get("noindex"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  // Its steps, checklist and next-stack links in lib/collection-guides.ts go by this slug.
  if (before && COLLECTION_GUIDES[before.slug] && parsed.data.slug !== before.slug) {
    return { error: "This collection's slug can't change: its steps and checklist are tied to it." };
  }

  try {
    await saveCollection(supabase, id, parsed.data);
  } catch (error) {
    if (error instanceof Error && error.message.includes("collections_slug_key")) {
      return { error: `The slug "${parsed.data.slug}" is already taken.` };
    }
    throw error;
  }

  revalidateCollections();

  // redirect() throws, so it must sit outside the try above.
  redirect("/admin/collections");
}

const listStatus = z.enum(["draft", "published"]);
const rowId = z.uuid();

/** Runs one staff write from the list; failures come back as text. */
async function staffWrite(
  failed: string,
  write: (client: Awaited<ReturnType<typeof createClient>>) => Promise<CollectionFormState | void>,
): Promise<CollectionFormState> {
  await requireStaff("/admin/collections");
  try {
    const refused = await write(await createClient());
    if (refused) return refused;
  } catch (error) {
    console.error(error);
    return { error: failed };
  }
  revalidateCollections();
  return {};
}

export async function setCollectionStatusAction(
  id: string,
  status: string,
): Promise<CollectionFormState> {
  return staffWrite("Couldn't change the status. Try again.", async (client) => {
    const next = listStatus.parse(status);
    // The editor refuses to publish a template's [[blanks]]; so does this button.
    if (next === "published") {
      const item = await getCollectionById(client, rowId.parse(id));
      if (item && unfilledBlank(collectionColumns(collectionEditorHtml(item)).text)) {
        return { error: BLANK_LEFT };
      }
    }
    await setCollectionStatus(client, rowId.parse(id), next);
  });
}

export async function deleteCollectionAction(id: string): Promise<CollectionFormState> {
  return staffWrite("Couldn't delete the collection. Try again.", (client) =>
    deleteCollection(client, rowId.parse(id)),
  );
}

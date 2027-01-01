"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { onlyContributorChanged } from "@/lib/content-diff";
import { BLANK_LEFT, unfilledBlank } from "@/lib/content-templates";
import { bodyColumns } from "@/lib/content-html";
import { createClient } from "@/lib/integrations/supabase/server";
import {
  createContent,
  deleteContent,
  getContentById,
  setContentStatus,
  updateContent,
  type Content,
} from "@/lib/queries/content";
import { requireStaff } from "@/lib/staff";
import { contentEditorSchema } from "@/lib/validation/content";

export type ContentFormState = { error?: string };

/** Form posts carry CRLF line breaks; stored text uses LF, and paragraphs split on it. */
const textField = (value: FormDataEntryValue | null) =>
  typeof value === "string" ? value.replace(/\r\n/g, "\n") : null;

/**
 * The body as this save leaves it. The visual editor sends `body_html` only
 * when the body changed, and a structured guide sends its plain intro as
 * `body`. Neither means the stored body stays exactly as it is.
 */
function readBody(formData: FormData, before: Content | null) {
  const html = textField(formData.get("body_html"));
  if (html !== null) return bodyColumns(html);
  return {
    body: textField(formData.get("body")) ?? before?.body ?? "",
    body_html: before?.body_html ?? null,
  };
}

function readForm(formData: FormData, before: Content | null) {
  return contentEditorSchema.safeParse({
    type: formData.get("type"),
    title: formData.get("title"),
    slug: formData.get("slug"),
    ...readBody(formData, before),
    role_level: formData.get("role_level"),
    audience: formData.get("audience"),
    pillar: formData.get("pillar"),
    status: formData.get("status"),
    contributor_key: formData.get("contributor_key"),
    cover_image: formData.get("cover_image"),
    cover_alt: formData.get("cover_alt"),
    seo_title: formData.get("seo_title"),
    seo_description: formData.get("seo_description"),
    noindex: formData.get("noindex"),
    announcement_kind: formData.get("announcement_kind"),
    announce_revision: formData.get("announce_revision"),
    clear_announcement: formData.get("clear_announcement"),
    revision_note: formData.get("revision_note"),
  });
}

/** Everywhere an article can show up: its page, the hubs, tags and the home feed. */
function revalidateContent() {
  revalidatePath("/learn", "layout");
  revalidatePath("/blog", "layout");
  revalidatePath("/docs");
  revalidatePath("/tags", "layout");
  // The skills hub lists guides tagged for it.
  revalidatePath("/skills", "layout");
  revalidatePath("/");
  revalidatePath("/new");
  revalidatePath("/admin/content", "layout");
  revalidatePath("/admin/announcements", "layout");
}

/** `slug` is unique on `content`, so a collision must be a form error, not a 500. */
function slugTaken(error: unknown): boolean {
  const message = error instanceof Error ? error.message : "";
  return /duplicate key|unique/i.test(message);
}

/**
 * Create or update one Learn article (VIB-59) or announcement.
 *
 * `requireStaff()` runs first so a member gets the same answer here as on the
 * page — it is not the boundary, RLS is: `content` is staff-write under
 * migration 03 and would reject this write regardless.
 */
export async function saveContentAction(
  id: string | null,
  _previous: ContentFormState,
  formData: FormData,
): Promise<ContentFormState> {
  await requireStaff("/admin/content");

  const supabase = await createClient();
  const before = id ? await getContentById(supabase, id) : null;
  if (id && !before) {
    return { error: "This article no longer exists. It may have been deleted." };
  }

  const parsed = readForm(formData, before);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  try {
    if (id && before) {
      /*
       * Crediting a contributor is not a revision — the words did not change,
       * and bumping `updated_at` would print a false "Updated" date under the
       * headline (VIB-238). Compared rather than exempting the column, so a
       * save that credits someone *and* edits the piece still counts.
       */
      const touch = !onlyContributorChanged(before, parsed.data);
      await updateContent(supabase, id, parsed.data, { touch });
    } else {
      await createContent(supabase, parsed.data);
    }
  } catch (error) {
    if (slugTaken(error)) {
      return { error: `The slug "${parsed.data.slug}" is already taken.` };
    }
    throw error;
  }

  revalidateContent();

  // redirect() throws, so it must sit outside the try above.
  redirect(parsed.data.type === "announcement" ? "/admin/announcements" : "/admin/content");
}

const listStatus = z.enum(["draft", "published"]);
const rowId = z.uuid();

/** Runs one staff write from the list or the editor; failures come back as text. */
async function staffWrite(
  failed: string,
  write: (client: Awaited<ReturnType<typeof createClient>>) => Promise<void>,
): Promise<ContentFormState> {
  await requireStaff("/admin/content");
  try {
    await write(await createClient());
    return {};
  } catch (error) {
    console.error(error);
    return { error: failed };
  }
}

export async function setContentStatusAction(id: string, status: string): Promise<ContentFormState> {
  let blankLeft = false;
  const result = await staffWrite("Couldn't change the status. Try again.", async (client) => {
    const next = listStatus.parse(status);
    // The editor refuses to publish a template's [[blanks]]; so does this button.
    if (next === "published") {
      const item = await getContentById(client, rowId.parse(id));
      blankLeft = unfilledBlank(item?.body ?? null) !== null;
      if (blankLeft) return;
    }
    await setContentStatus(client, rowId.parse(id), next);
  });
  if (blankLeft) return { error: BLANK_LEFT };
  if (!result.error) revalidateContent();
  return result;
}

export async function deleteContentAction(id: string): Promise<ContentFormState> {
  const result = await staffWrite("Couldn't delete the article. Try again.", (client) =>
    deleteContent(client, rowId.parse(id)),
  );
  if (!result.error) revalidateContent();
  return result;
}

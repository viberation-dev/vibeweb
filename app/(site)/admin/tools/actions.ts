"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/integrations/supabase/server";
import { listTags } from "@/lib/queries/tags";
import { createTool, getToolById, setToolUseCases, updateTool } from "@/lib/queries/tools";
import { requireStaff } from "@/lib/staff";
import { toolEditorSchema } from "@/lib/validation/tool";

export type ToolFormState = { error?: string };

/** `slug` is unique on `tools`, so a collision must be a form error, not a 500. */
function slugTaken(error: unknown): boolean {
  const message = error instanceof Error ? error.message : "";
  return /duplicate key|unique/i.test(message);
}

/** This form edits plain text, so changing the words drops the formatted copy rather than leave it out of date. */
async function sameDescription(
  client: Awaited<ReturnType<typeof createClient>>,
  id: string,
  description: string | null,
): Promise<boolean> {
  // A browser textarea sends CRLF line breaks.
  const plain = (text: string | null | undefined) => (text ?? "").replace(/\r\n/g, "\n").trim();
  return plain((await getToolById(client, id))?.description) === plain(description);
}

/**
 * Create or update one tool (VIB-59).
 *
 * Mirrors saveContentAction: requireStaff() so the action answers like the
 * page it was posted from, with RLS as the actual boundary — `tools` is
 * staff-write under migration 03.
 */
export async function saveToolAction(
  id: string | null,
  _previous: ToolFormState,
  formData: FormData,
): Promise<ToolFormState> {
  await requireStaff("/admin/tools");

  const parsed = toolEditorSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    category: formData.get("category"),
    tagline: formData.get("tagline"),
    description: formData.get("description"),
    pricing_tier: formData.get("pricing_tier"),
    // getAll: one entry per ticked box, and an empty array when none are.
    platform: formData.getAll("platform"),
    best_for: formData.get("best_for"),
    outbound_url: formData.get("outbound_url"),
    is_affiliate: formData.get("is_affiliate"),
    editor_pick: formData.get("editor_pick"),
    badge: formData.get("badge"),
    openrouter_family: formData.get("openrouter_family"),
    openrouter_id: formData.get("openrouter_id"),
    model_best_for: formData.get("model_best_for"),
    skills_sh_source: formData.get("skills_sh_source"),
    github_repo: formData.get("github_repo"),
    skill_category: formData.get("skill_category"),
    skill_agents_excluded: formData.getAll("skill_agents_excluded"),
    announce_revision: formData.get("announce_revision"),
    clear_announcement: formData.get("clear_announcement"),
    revision_note: formData.get("revision_note"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();

  // Only ids that are real use cases survive, so the form cannot attach
  // any other tag (or a made-up id) through this field.
  const useCaseIds = (await listTags(supabase, "use_case")).map(
    (tag) => tag.id,
  );
  const picked = formData
    .getAll("use_case")
    .filter(
      (value): value is string =>
        typeof value === "string" && useCaseIds.includes(value),
    );

  try {
    const tool = id
      ? await updateTool(supabase, id, {
          ...parsed.data,
          ...((await sameDescription(supabase, id, parsed.data.description)) ? {} : { description_html: null }),
        })
      : await createTool(supabase, parsed.data);
    await setToolUseCases(supabase, tool.id, picked, useCaseIds);
  } catch (error) {
    if (slugTaken(error)) {
      return { error: `The slug "${parsed.data.slug}" is already taken.` };
    }
    throw error;
  }

  // The directory, the tool's own page and the home feed can all show it.
  revalidatePath("/tools", "layout");
  // "layout" also clears the cached filter pages under /skills/directory.
  revalidatePath("/skills", "layout");
  revalidatePath("/tags", "layout");
  revalidatePath("/new");
  revalidatePath("/");
  revalidatePath("/admin/tools");

  // redirect() throws, so it must sit outside the try above.
  redirect("/admin/tools");
}

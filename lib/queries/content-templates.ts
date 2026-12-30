import type { SupabaseClient } from "@supabase/supabase-js";

import { BLANK, type TemplateType } from "@/lib/content-templates";
import type { ContentTemplateInput, TemplateDefaults } from "@/lib/validation/content-template";
import type { Database, Tables } from "@/types/supabase";

export type ContentTemplate = Tables<"content_templates">;

type Client = SupabaseClient<Database>;

/** Every template, oldest first so the ones that ship stay on top. Staff only, by RLS. */
export async function listContentTemplates(client: Client): Promise<ContentTemplate[]> {
  const { data, error } = await client
    .from("content_templates")
    .select("*")
    .order("built_in", { ascending: false })
    .order("created_at")
    .order("name");

  if (error) throw new Error(`listContentTemplates: ${error.message}`);
  return data;
}

/** The default template id for each type that has one. */
export async function getTemplateDefaults(client: Client): Promise<TemplateDefaults> {
  const { data, error } = await client.from("content_template_defaults").select("*");

  if (error) throw new Error(`getTemplateDefaults: ${error.message}`);
  return Object.fromEntries(data.map((row) => [row.content_type, row.template_id]));
}

/**
 * The text a new item opens with: the template asked for, or the type's
 * default. Null opens it empty, and so does a failed read, because a missing
 * starter must never stop somebody from writing.
 */
export async function getStarter(
  client: Client,
  type: TemplateType,
  requested?: string,
): Promise<string | null> {
  if (requested === BLANK) return null;

  let id = requested;
  if (!id) {
    const { data, error } = await client
      .from("content_template_defaults")
      .select("template_id")
      .eq("content_type", type)
      .maybeSingle();
    if (error) console.error(`getStarter: ${error.message}`);
    id = data?.template_id;
  }
  if (!id) return null;

  const { data, error } = await client
    .from("content_templates")
    .select("body")
    .eq("id", id)
    .maybeSingle();
  if (error) console.error(`getStarter: ${error.message}`);
  return data?.body ?? null;
}

/** Creates a template, or replaces the one with its id. */
export async function saveContentTemplate(
  client: Client,
  template: ContentTemplateInput,
): Promise<string> {
  const { data, error } = await client
    .from("content_templates")
    .upsert({ ...template, updated_at: new Date().toISOString() })
    .select("id")
    .single();

  if (error) throw new Error(`saveContentTemplate: ${error.message}`);
  return data.id;
}

/** Its defaults go with it, by foreign key. RLS keeps the ones that ship. */
export async function deleteContentTemplate(client: Client, id: string): Promise<void> {
  const { error } = await client.from("content_templates").delete().eq("id", id);
  if (error) throw new Error(`deleteContentTemplate: ${error.message}`);
}

export async function saveTemplateDefaults(
  client: Client,
  defaults: TemplateDefaults,
): Promise<void> {
  const entries = Object.entries(defaults);
  const set = entries.flatMap(([content_type, template_id]) =>
    template_id ? [{ content_type, template_id }] : [],
  );
  const cleared = entries.filter(([, id]) => !id).map(([type]) => type);

  if (set.length) {
    const { error } = await client.from("content_template_defaults").upsert(set);
    if (error) throw new Error(`saveTemplateDefaults: ${error.message}`);
  }
  if (cleared.length) {
    const { error } = await client
      .from("content_template_defaults")
      .delete()
      .in("content_type", cleared);
    if (error) throw new Error(`saveTemplateDefaults: ${error.message}`);
  }
}

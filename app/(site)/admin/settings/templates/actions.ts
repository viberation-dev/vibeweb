"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { isSuperAdmin } from "@/lib/app-role";
import { TEMPLATE_TYPE_IDS } from "@/lib/content-templates";
import { createClient } from "@/lib/integrations/supabase/server";
import {
  deleteContentTemplate,
  getTemplateDefaults,
  listContentTemplates,
  saveContentTemplate,
  saveTemplateDefaults,
} from "@/lib/queries/content-templates";
import { requireStaff } from "@/lib/staff";
import {
  contentTemplateSchema,
  templateDefaultsSchema,
  type ContentTemplateInput,
  type TemplateDefaults,
} from "@/lib/validation/content-template";

/*
 * Super admin only, like the page. RLS is the boundary: staff can read
 * templates, only super admins can write them.
 */
export type TemplateResult = { error?: string; id?: string };

const PAGE = "/admin/settings/templates";

async function attempt(
  message: string,
  work: (client: Awaited<ReturnType<typeof createClient>>) => Promise<TemplateResult>,
): Promise<TemplateResult> {
  const staff = await requireStaff(PAGE);
  if (!isSuperAdmin(staff.app_role)) return { error: "Only a super admin can change site settings." };

  try {
    const result = await work(await createClient());
    revalidatePath(PAGE);
    return result;
  } catch (error) {
    console.error(error);
    return { error: message };
  }
}

/**
 * Create or edit one template. `defaultFor` is for undoing a delete, which
 * took the template's defaults with it.
 */
export async function saveTemplateAction(
  input: ContentTemplateInput,
  defaultFor: string[] = [],
): Promise<TemplateResult> {
  const parsed = contentTemplateSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  return attempt("The template could not be saved.", async (client) => {
    const { types } = parsed.data;
    const id = await saveContentTemplate(client, parsed.data);

    const defaults = await getTemplateDefaults(client);
    const changes: TemplateDefaults = {};
    for (const type of TEMPLATE_TYPE_IDS) {
      // A template taken off a type stops being that type's default.
      if (defaults[type] === id && !types.includes(type)) changes[type] = null;
      else if (!defaults[type] && defaultFor.includes(type) && types.includes(type)) {
        changes[type] = id;
      }
    }
    await saveTemplateDefaults(client, changes);
    return { id };
  });
}

export async function deleteTemplateAction(id: string): Promise<TemplateResult> {
  if (!z.uuid().safeParse(id).success) return { error: "Unknown template." };

  return attempt("The template could not be deleted.", async (client) => {
    await deleteContentTemplate(client, id);
    return {};
  });
}

export async function saveTemplateDefaultsAction(input: TemplateDefaults): Promise<TemplateResult> {
  const parsed = templateDefaultsSchema.safeParse(input);
  if (!parsed.success) return { error: "Pick a template from the list." };

  return attempt("The defaults could not be saved.", async (client) => {
    const templates = await listContentTemplates(client);
    const attached = TEMPLATE_TYPE_IDS.every((type) => {
      const id = parsed.data[type];
      return !id || templates.some((item) => item.id === id && item.types.includes(type));
    });
    if (!attached) return { error: "A default has to be attached to its type first." };

    await saveTemplateDefaults(client, parsed.data);
    return {};
  });
}

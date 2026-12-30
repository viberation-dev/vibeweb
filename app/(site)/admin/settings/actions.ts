"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";

import {
  describeDesignChange,
  designContrastProblem,
  designTokensFromForm,
  DESIGN_MEDIA,
  DESIGN_MEDIA_NAMES,
  parseDesignTokens,
  resolveBrand,
  type DesignState,
} from "@/lib/design-tokens";
import { adSlotsFromForm } from "@/lib/ad-slots";
import { createClient } from "@/lib/integrations/supabase/server";
import { toPictureChoices } from "@/lib/media-choices";
import { listMedia } from "@/lib/queries/media";
import type { Profile } from "@/lib/queries/profiles";
import {
  DESIGN_TOKENS_TAG,
  SEO_SETTINGS_TAG,
  getDesignHistoryEntry,
  getSeoHistoryEntry,
  getSiteSettings,
  insertDesignHistory,
  insertSeoHistory,
  updateSiteSettings,
  type SiteSettings,
} from "@/lib/queries/settings";
import { isSuperAdmin } from "@/lib/app-role";
import { requireStaff } from "@/lib/staff";
import { describeSeoChange, seoOverrides, type SeoSettings } from "@/lib/seo-settings";
import {
  badgeSettingsSchema,
  designSettingsSchema,
  readSeoSettings,
  seoSettingsSchema,
} from "@/lib/validation/settings";

export type SettingsFormState = { error?: string; saved?: boolean };

const designStateOf = (settings: SiteSettings): DesignState => ({
  tokens: parseDesignTokens(settings.design_tokens),
  defaults: parseDesignTokens(settings.design_token_defaults),
});

/** The slots pointing at a picture that is no longer in the media library. */
async function missingPictures(client: Awaited<ReturnType<typeof createClient>>, state: DesignState) {
  const picked = (name: (typeof DESIGN_MEDIA_NAMES)[number]) =>
    [state.tokens.media?.[name], state.defaults.media?.[name]].filter((path) => path !== undefined);
  if (!DESIGN_MEDIA_NAMES.some((name) => picked(name).length)) return [];

  const known = new Set(
    toPictureChoices(await listMedia(client)).flatMap(({ paths }) => Object.values(paths)),
  );
  return DESIGN_MEDIA_NAMES.filter((name) => picked(name).some((path) => !known.has(path)));
}

/**
 * Records a design change (VIB-247) and drops the cached tokens, when the
 * save actually moved something. A save that changed nothing leaves no
 * history row.
 */
async function recordDesignChange(
  client: Awaited<ReturnType<typeof createClient>>,
  staff: Profile,
  before: DesignState,
  after: DesignState,
  prefix = "",
) {
  const summary = describeDesignChange(before, after);
  if (!summary) return;

  // The root layout paints the design tokens, so every page is affected.
  updateTag(DESIGN_TOKENS_TAG);
  revalidatePath("/", "layout");

  await insertDesignHistory(client, {
    ...after,
    summary: prefix + summary,
    actor_name: staff.username ?? staff.email ?? "Staff",
  });
}

/**
 * Save the card badge rules (VIB-187).
 *
 * Same shape as saveToolAction: requireStaff() so the action answers like the
 * page it was posted from, with the `site_settings_write` policy as the
 * actual boundary.
 *
 * It stays on the page rather than redirecting — this is one small form
 * somebody will nudge a couple of times in a row, so it reports "Saved"
 * instead of bouncing them back to the staff index.
 */
export async function saveBadgesAction(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const staff = await requireStaff("/admin/settings/badges");
  if (!isSuperAdmin(staff.app_role)) return { error: "Only a super admin can change site settings." };

  const parsed = badgeSettingsSchema.safeParse({
    tool_badge_mode: formData.get("tool_badge_mode"),
    badge_new_days: formData.get("badge_new_days"),
    badge_popular_views: formData.get("badge_popular_views"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  await updateSiteSettings(await createClient(), parsed.data);

  // Every surface that renders a tool card reads these.
  revalidatePath("/tools", "layout");
  revalidatePath("/skills", "layout");
  revalidatePath("/tags", "layout");
  revalidatePath("/search");
  revalidatePath("/collections", "layout");
  revalidatePath("/");

  return { saved: true };
}

/** Save the Design & Style area: the overrides and the defaults together. */
export async function saveDesignAction(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const staff = await requireStaff("/admin/settings");
  if (!isSuperAdmin(staff.app_role)) return { error: "Only a super admin can change site settings." };

  const parsed = designSettingsSchema.safeParse({
    design_tokens: designTokensFromForm(formData, "design_tokens"),
    design_token_defaults: designTokensFromForm(formData, "design_token_defaults"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const client = await createClient();
  const before = designStateOf(await getSiteSettings(client));
  const after: DesignState = {
    tokens: parsed.data.design_tokens,
    defaults: parsed.data.design_token_defaults,
  };
  const [missing] = await missingPictures(client, after);
  if (missing) {
    return {
      error: `${DESIGN_MEDIA[missing].label}: that file is no longer in the media library. Pick another.`,
    };
  }

  await updateSiteSettings(client, parsed.data);
  await recordDesignChange(client, staff, before, after);

  return { saved: true };
}

/**
 * Put the design back to how one history entry left it (VIB-247).
 *
 * The stored snapshot goes back through parseDesignTokens and the contrast
 * check like any other input: the token list and the stock palette may have
 * changed since it was written.
 */
export async function restoreDesignAction(formData: FormData): Promise<void> {
  const staff = await requireStaff("/admin/settings");
  if (!isSuperAdmin(staff.app_role)) throw new Error("Only a super admin can change site settings.");
  const id = z.coerce.number().int().positive().parse(formData.get("id"));

  const client = await createClient();
  const entry = await getDesignHistoryEntry(client, id);
  if (!entry) {
    throw new Error("That history entry no longer exists.");
  }

  const after: DesignState = {
    tokens: parseDesignTokens(entry.tokens),
    defaults: parseDesignTokens(entry.defaults),
  };
  const problem = designContrastProblem(after.tokens);
  if (problem) {
    throw new Error(`Cannot restore: ${problem}`);
  }
  // A picture deleted since then goes back to the shipped one, not to a gap.
  for (const name of await missingPictures(client, after)) {
    delete after.tokens.media?.[name];
    delete after.defaults.media?.[name];
  }

  const before = designStateOf(await getSiteSettings(client));
  await updateSiteSettings(client, {
    design_tokens: after.tokens,
    design_token_defaults: after.defaults,
  });
  await recordDesignChange(client, staff, before, after, "Restored. ");
}

/**
 * Switch hand-placed ad units on or off. Super admins only, like the rest of
 * this page. A plain admin with a stale tab gets a form error, not a 404. The `site_settings_write`
 * policy still allows any staff, so this check is the app's, not the
 * database's.
 */
export async function saveAdSlotsAction(
  _previous: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const staff = await requireStaff("/admin/settings/badges");
  if (!isSuperAdmin(staff.app_role)) return { error: "Only a super admin can change site settings." };

  const client = await createClient();
  await updateSiteSettings(client, { ad_slots: adSlotsFromForm(formData) });

  revalidatePath("/blog", "layout");
  revalidatePath("/tools", "layout");
  return { saved: true };
}

/**
 * Stores the SEO settings, drops what was cached from the old ones and adds
 * a history row. A save that changes nothing writes nothing.
 */
async function storeSeo(
  staff: Profile,
  next: (client: Awaited<ReturnType<typeof createClient>>, brandName: string) => Promise<SeoSettings>,
  prefix = "",
) {
  const client = await createClient();
  const settings = await getSiteSettings(client);
  const { name } = resolveBrand(parseDesignTokens(settings.design_tokens));
  const after = await next(client, name);
  const summary = describeSeoChange(readSeoSettings(settings.seo, name), after);
  if (!summary) return;

  const seo = seoOverrides(after, name);
  await updateSiteSettings(client, { seo });

  // Every page carries these in its head.
  updateTag(SEO_SETTINGS_TAG);
  revalidatePath("/", "layout");

  try {
    await insertSeoHistory(client, {
      seo,
      summary: prefix + summary,
      actor_name: staff.username ?? staff.email ?? "Staff",
    });
  } catch (error) {
    // The settings are already saved, so this must not read as a failed save.
    console.error(error);
  }
}

/**
 * Save the SEO & Indexing area. Takes the draft itself, not form fields:
 * the form is fully controlled, and a plain form post would reset it.
 */
export async function saveSeoAction(
  _previous: SettingsFormState,
  draft: SeoSettings,
): Promise<SettingsFormState> {
  const staff = await requireStaff("/admin/settings/seo");
  if (!isSuperAdmin(staff.app_role)) return { error: "Only a super admin can change site settings." };

  const parsed = seoSettingsSchema.safeParse(draft);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await storeSeo(staff, async () => parsed.data);
  } catch (error) {
    // An error page here would lose what was typed.
    console.error(error);
    return { error: "Could not save. Nothing was changed; try again." };
  }
  return { saved: true };
}

/** Put the SEO settings back to how one history entry left them. */
export async function restoreSeoAction(formData: FormData): Promise<void> {
  const staff = await requireStaff("/admin/settings/seo");
  if (!isSuperAdmin(staff.app_role)) throw new Error("Only a super admin can change site settings.");
  const id = z.coerce.number().int().positive().parse(formData.get("id"));

  await storeSeo(
    staff,
    async (client, brandName) => {
      const entry = await getSeoHistoryEntry(client, id);
      if (!entry) throw new Error("That history entry no longer exists.");
      return readSeoSettings(entry.seo, brandName);
    },
    "Restored. ",
  );
}

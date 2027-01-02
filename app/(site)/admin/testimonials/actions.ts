"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { cleanHtml, htmlToText } from "@/lib/content-html";
import { unfilledBlank } from "@/lib/content-templates";
import { createClient } from "@/lib/integrations/supabase/server";
import {
  createTestimonial,
  deleteTestimonial,
  getTestimonialById,
  publishTestimonial,
  updateTestimonial,
} from "@/lib/queries/testimonials";
import { requireStaff } from "@/lib/staff";
import { testimonialEditorSchema } from "@/lib/validation/testimonial";

export type TestimonialFormState = { error?: string };

function readForm(formData: FormData) {
  const html = cleanHtml(String(formData.get("quote_html") ?? ""));
  return testimonialEditorSchema.safeParse({
    quote: htmlToText(html),
    quote_html: html,
    author_name: formData.get("author_name"),
    location: formData.get("location"),
    initials: formData.get("initials"),
    speaking_as: formData.get("speaking_as"),
    source_url: formData.get("source_url"),
    consent_at: formData.get("consent_at"),
    published: formData.get("published") ?? "",
    sort_order: formData.get("sort_order"),
  });
}

/** Everywhere a quote shows: the homepage, /tools and the staff screens. */
function revalidateTestimonials() {
  revalidatePath("/");
  // With the route group, or it matches nothing and the cached page stays.
  revalidatePath("/(site)/tools", "layout");
  revalidatePath("/admin", "layout");
}

/**
 * Create or update one testimonial (VIB-102).
 *
 * `requireStaff()` runs first so a member gets the same answer here as on the
 * page — it is not the boundary, RLS is: `testimonials` is staff-write and
 * would reject this regardless.
 */
export async function saveTestimonialAction(
  id: string | null,
  _previous: TestimonialFormState,
  formData: FormData,
): Promise<TestimonialFormState> {
  await requireStaff("/admin/testimonials");

  const parsed = readForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();

  if (id) {
    await updateTestimonial(supabase, id, parsed.data);
  } else {
    await createTestimonial(supabase, parsed.data);
  }

  revalidateTestimonials();

  // redirect() throws, so it sits outside any try above it.
  redirect("/admin/testimonials");
}

/** Publish one draft from the dashboard's review list, and stay there. */
export async function publishTestimonialAction(formData: FormData): Promise<void> {
  await requireStaff("/admin");

  const id = z.uuid().parse(formData.get("id"));
  const supabase = await createClient();
  const item = await getTestimonialById(supabase, id);
  // The editor refuses to publish sample text, so this button opens it there.
  if (unfilledBlank(item?.quote ?? null)) redirect(`/admin/testimonials/${id}`);
  await publishTestimonial(supabase, id);

  revalidateTestimonials();
}

/**
 * Delete one testimonial.
 *
 * Unlike tools and articles there is no draft state to retreat to that would
 * serve here: a quote withdrawn by the person who gave it should leave, not
 * linger unpublished. Unpublishing stays available for the softer case.
 */
export async function deleteTestimonialAction(id: string): Promise<void> {
  await requireStaff("/admin/testimonials");

  const supabase = await createClient();
  await deleteTestimonial(supabase, id);

  revalidateTestimonials();
  redirect("/admin/testimonials");
}

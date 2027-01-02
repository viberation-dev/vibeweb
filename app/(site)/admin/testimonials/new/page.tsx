import type { Metadata } from "next";

import { saveTestimonialAction } from "@/app/(site)/admin/testimonials/actions";
import { TestimonialForm } from "@/components/features/admin/TestimonialForm";
import { TestimonialShell } from "@/components/features/admin/TestimonialShell";
import { createClient } from "@/lib/integrations/supabase/server";
import { loadMediaItems } from "@/lib/media-items";
import { listAllTestimonials } from "@/lib/queries/testimonials";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "New testimonial" };

export default async function NewTestimonialPage() {
  await requireStaff("/admin/testimonials/new");
  const supabase = await createClient();
  const [items, media] = await Promise.all([listAllTestimonials(supabase), loadMediaItems(supabase)]);

  return (
    <TestimonialShell tab="new" items={items}>
      <TestimonialForm testimonial={null} action={saveTestimonialAction.bind(null, null)} media={media} />
    </TestimonialShell>
  );
}

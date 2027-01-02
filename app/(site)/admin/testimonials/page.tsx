import type { Metadata } from "next";

import { TestimonialListing } from "@/components/features/admin/TestimonialListing";
import { TestimonialShell } from "@/components/features/admin/TestimonialShell";
import { createClient } from "@/lib/integrations/supabase/server";
import { listAllTestimonials } from "@/lib/queries/testimonials";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Testimonials" };

/** Every testimonial, drafts included — the staff list (VIB-102). */
export default async function AdminTestimonialsPage() {
  await requireStaff("/admin/testimonials");
  const items = await listAllTestimonials(await createClient());

  return (
    <TestimonialShell tab="listing" items={items}>
      <TestimonialListing items={items} />
    </TestimonialShell>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { saveTestimonialAction } from "@/app/(site)/admin/testimonials/actions";
import { TestimonialForm } from "@/components/features/admin/TestimonialForm";
import { TestimonialShell } from "@/components/features/admin/TestimonialShell";
import { createClient } from "@/lib/integrations/supabase/server";
import { loadMediaItems } from "@/lib/media-items";
import { listAllTestimonials } from "@/lib/queries/testimonials";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Edit testimonial" };

export default async function EditTestimonialPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireStaff(`/admin/testimonials/${id}`);

  const supabase = await createClient();
  const [items, media] = await Promise.all([listAllTestimonials(supabase), loadMediaItems(supabase)]);
  const testimonial = items.find((item) => item.id === id);
  if (!testimonial) notFound();

  return (
    <TestimonialShell tab="edit" items={items}>
      <TestimonialForm
        testimonial={testimonial}
        action={saveTestimonialAction.bind(null, testimonial.id)}
        media={media}
      />
    </TestimonialShell>
  );
}

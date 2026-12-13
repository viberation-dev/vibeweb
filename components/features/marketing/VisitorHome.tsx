import { MarketingHome } from "@/components/features/marketing/MarketingHome";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { LEARN_TYPE_VALUES } from "@/lib/learn";
import { newsletterFormEnabled } from "@/lib/newsletter";
import { listFeaturedCollections } from "@/lib/queries/collections";
import { listContent } from "@/lib/queries/content";
import { listPublishedTestimonials } from "@/lib/queries/testimonials";
import { listTools } from "@/lib/queries/tools";
import { listWalkthroughs } from "@/lib/queries/walkthroughs";
import { listWhatsNew } from "@/lib/queries/whats-new";
import { listRankedSkills } from "@/lib/skill-live";

/**
 * The signed-out homepage with its data. It reads no session, so `/` can be
 * served from the cache; members are rewritten to /home by middleware.
 *
 * The marketing page shows no counts (VIB-116). Real quotes, or none: the
 * proof section falls back to describing who the product is for rather than
 * inventing anyone (VIB-102).
 */
export async function VisitorHome() {
  const supabase = createAnonClient();

  const [
    collections,
    { items: latest },
    { tools: previewTools },
    walkthroughs,
    topSkills,
    { tools: appBuilders },
    testimonials,
    whatsNew,
  ] = await Promise.all([
    listFeaturedCollections(supabase),
    listContent(supabase, { types: LEARN_TYPE_VALUES, pageSize: 3 }),
    listTools(supabase, { sort: "popular", pageSize: 3 }),
    listWalkthroughs(supabase),
    // Cached per skill for an hour, ordered by stars when skills.sh is down.
    listRankedSkills(supabase, 3),
    listTools(supabase, { category: "app_builders", sort: "popular", pageSize: 3 }),
    listPublishedTestimonials(supabase),
    listWhatsNew(supabase, { limit: 6 }),
  ]);

  return (
    <MarketingHome
      previewTools={previewTools}
      collections={collections}
      testimonials={testimonials}
      latest={latest}
      whatsNew={whatsNew}
      topSkills={topSkills.map(({ tool }) => tool)}
      appBuilders={appBuilders}
      // §31 puts the flagship promo last; nothing renders when none is published.
      flagship={walkthroughs[0]}
      newsletterEnabled={newsletterFormEnabled()}
    />
  );
}

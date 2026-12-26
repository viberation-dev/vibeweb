import { MarketingHome } from "@/components/features/marketing/MarketingHome";
import { createAnonClient } from "@/lib/integrations/supabase/anon";
import { LANDING_GROUPS, WORKBENCH } from "@/lib/landing";
import { LEARN_TYPE_VALUES } from "@/lib/learn";
import { FEATURED_GUIDE } from "@/lib/learn-cards";
import { listFeaturedCollections } from "@/lib/queries/collections";
import { getContentBySlugs, listContent } from "@/lib/queries/content";
import { listPublishedTestimonials } from "@/lib/queries/testimonials";
import { getToolsBySlugs } from "@/lib/queries/tools";
import { listWalkthroughs } from "@/lib/queries/walkthroughs";
import { listWhatsNew } from "@/lib/queries/whats-new";
import { listRankedSkills } from "@/lib/skill-live";

/** Every tool the page names by hand, fetched together. */
const PICKED_TOOLS = [
  ...new Set([
    ...WORKBENCH.flatMap((tab) => tab.tools.map((tool) => tool.slug)),
    ...LANDING_GROUPS.flatMap((group) => group.spotlight.tools),
  ]),
];

/**
 * The signed-out homepage with its data. It reads no session, so `/` can be
 * served from the cache; members are rewritten to /home by middleware.
 *
 * The marketing page shows no counts (VIB-116).
 */
export async function VisitorHome() {
  const supabase = createAnonClient();

  const [
    collections,
    { items: guides },
    [featuredGuide],
    tools,
    walkthroughs,
    topSkills,
    testimonials,
    whatsNew,
  ] = await Promise.all([
    listFeaturedCollections(supabase),
    listContent(supabase, { types: LEARN_TYPE_VALUES, pageSize: 4 }),
    getContentBySlugs(supabase, [FEATURED_GUIDE.slug]),
    getToolsBySlugs(supabase, PICKED_TOOLS),
    listWalkthroughs(supabase),
    // Cached per skill for an hour, ordered by stars when skills.sh is down.
    listRankedSkills(supabase, 3),
    listPublishedTestimonials(supabase),
    listWhatsNew(supabase, { limit: 4 }),
  ]);

  return (
    <MarketingHome
      tools={new Map(tools.map((tool) => [tool.slug, tool]))}
      collections={collections}
      testimonials={testimonials}
      // The featured guide has its own card beside the directory.
      guides={guides
        .filter((item) => item.slug !== FEATURED_GUIDE.slug)
        .slice(0, 3)}
      featuredGuide={featuredGuide}
      whatsNew={whatsNew}
      topSkills={topSkills.map(({ tool }) => tool)}
      walkthroughs={walkthroughs}
    />
  );
}

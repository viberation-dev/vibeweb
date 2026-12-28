import { VisitorHome } from "@/components/features/marketing/VisitorHome";

/*
 * Home, signed out: the same page for everyone, so it is rendered once and
 * served from the cache, refreshed once a day or sooner when an admin save
 * calls revalidatePath("/"). Every hit used to run a server function, about
 * 440 a day, most of them Facebook's link-preview bot.
 *
 * A reader with an auth cookie never gets this page: middleware rewrites
 * them to /home, the member homepage, with the URL left as /.
 */
export const revalidate = 86400;

export default function HomePage() {
  return <VisitorHome />;
}

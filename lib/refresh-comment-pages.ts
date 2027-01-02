import { revalidatePath } from "next/cache";

/**
 * Rebuilds the public pages that show comments. They are cached for an hour,
 * so without this a comment hidden from an admin screen stays readable there.
 */
export function refreshCommentPages() {
  for (const section of ["blog", "learn", "walkthroughs"]) {
    revalidatePath(`/(site)/${section}/[slug]`, "page");
  }
}

import { saveContentAction } from "@/app/(site)/admin/content/actions";
import { AnnouncementShell } from "@/components/features/admin/AnnouncementShell";
import { ContentForm } from "@/components/features/admin/ContentForm";
import { ContentShell } from "@/components/features/admin/ContentShell";
import { textToHtml } from "@/lib/content-html";
import { BLANK } from "@/lib/content-templates";
import { createClient } from "@/lib/integrations/supabase/server";
import { loadMediaItems } from "@/lib/media-items";
import { listAllContent, type Content } from "@/lib/queries/content";
import { getTemplateDefaults, listContentTemplates } from "@/lib/queries/content-templates";
import { getSeoSettings } from "@/lib/queries/settings";

type Props = {
  content: Content | null;
  /** Only super admins may write templates; RLS says the same. */
  canManageTemplates: boolean;
  /** Writing for /blog, from the Announcements section. */
  announcement?: boolean;
  /** `?template=`: an id, or BLANK to open empty. */
  template?: string;
};

/** The article and announcement editor with everything it needs, for the New and Edit pages. */
export async function ContentComposer({ content, canManageTemplates, announcement = false, template }: Props) {
  const client = await createClient();
  const [rows, templates, defaults, media, seo] = await Promise.all([
    listAllContent(client),
    listContentTemplates(client),
    getTemplateDefaults(client),
    loadMediaItems(client),
    getSeoSettings(),
  ]);

  // Templates are plain text; the editor writes HTML.
  const starterTemplates = templates.map(({ id, name, types, body }) => ({
    id,
    name,
    types,
    html: textToHtml(body, false),
  }));
  const starterId = template || defaults[announcement ? "announcements" : "learn"];
  const starter =
    content || template === BLANK
      ? ""
      : (starterTemplates.find((item) => item.id === starterId)?.html ?? "");

  const items = rows.filter((row) => (row.type === "announcement") === announcement);
  const Shell = announcement ? AnnouncementShell : ContentShell;

  return (
    <Shell tab={content ? "edit" : "new"} items={items}>
      <ContentForm
        key={content?.id ?? template}
        content={content}
        action={saveContentAction.bind(null, content?.id ?? null)}
        templates={starterTemplates}
        starter={starter}
        announcement={announcement}
        canManageTemplates={canManageTemplates}
        media={media}
        titleTemplate={seo.titleTemplate}
      />
    </Shell>
  );
}

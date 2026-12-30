import { saveContentAction } from "@/app/(site)/admin/content/actions";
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
  /** `?type=announcement`, for a new piece. */
  announcement?: boolean;
  /** `?template=`: an id, or BLANK to open empty. */
  template?: string;
};

/** The article editor with everything it needs, for the New and Edit pages. */
export async function ContentComposer({ content, canManageTemplates, announcement = false, template }: Props) {
  const client = await createClient();
  const [items, templates, defaults, media, seo] = await Promise.all([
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
  const starter = (type: "learn" | "announcements", asked: boolean) => {
    if (content || template === BLANK) return "";
    // A template picked by link belongs to the type it was picked for.
    const id = (asked && template) || defaults[type];
    return starterTemplates.find((item) => item.id === id)?.html ?? "";
  };

  return (
    <ContentShell tab={content ? "edit" : "new"} items={items}>
      <ContentForm
        key={content?.id ?? `${announcement}-${template}`}
        content={content}
        action={saveContentAction.bind(null, content?.id ?? null)}
        templates={starterTemplates}
        starters={{ learn: starter("learn", !announcement), announcements: starter("announcements", announcement) }}
        initialType={announcement ? "announcement" : "article"}
        canManageTemplates={canManageTemplates}
        media={media}
        titleTemplate={seo.titleTemplate}
      />
    </ContentShell>
  );
}

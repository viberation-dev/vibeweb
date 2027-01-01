import { saveCollectionAction } from "@/app/(site)/admin/collections/actions";
import { CollectionForm } from "@/components/features/admin/CollectionForm";
import { CollectionShell } from "@/components/features/admin/CollectionShell";
import { collectionEditorHtml } from "@/lib/collection-body";
import { COLLECTION_GUIDES } from "@/lib/collection-guides";
import { loadCollectionRows } from "@/lib/collection-rows";
import { textToHtml } from "@/lib/content-html";
import { createClient } from "@/lib/integrations/supabase/server";
import { loadMediaItems } from "@/lib/media-items";
import { getCollectionEntries, type Collection } from "@/lib/queries/collections";
import { getStarter, listContentTemplates } from "@/lib/queries/content-templates";
import { getSeoSettings } from "@/lib/queries/settings";
import { listToolChoices } from "@/lib/queries/tools";

type Props = {
  collection: Collection | null;
  /** Only super admins may write templates; RLS says the same. */
  canManageTemplates: boolean;
  /** `?template=`: an id, or BLANK to open empty. */
  template?: string;
};

/** The collection editor with everything it needs, for the New and Edit pages. */
export async function CollectionComposer({ collection, canManageTemplates, template }: Props) {
  const client = await createClient();
  const [items, entries, toolChoices, templates, starter, media, seo] = await Promise.all([
    loadCollectionRows(client),
    collection ? getCollectionEntries(client, collection.id) : [],
    listToolChoices(client),
    listContentTemplates(client),
    collection ? null : getStarter(client, "collections", template),
    loadMediaItems(client),
    getSeoSettings(),
  ]);
  const tools = entries.flatMap((entry) => (entry.kind === "tool" ? [entry.tool.id] : []));

  return (
    <CollectionShell tab={collection ? "edit" : "new"} items={items}>
      <CollectionForm
        key={collection?.id ?? `new-${template}`}
        collection={collection}
        action={saveCollectionAction.bind(null, collection?.id ?? null)}
        initialHtml={collection ? collectionEditorHtml(collection) : textToHtml(starter ?? "", false)}
        initialTools={tools}
        otherMembers={entries.length - tools.length}
        slugLocked={Boolean(collection && COLLECTION_GUIDES[collection.slug])}
        toolChoices={toolChoices}
        // Templates are plain text; the editor writes HTML.
        templates={templates
          .filter(({ types }) => types.includes("collections"))
          .map(({ id, name, types, body }) => ({ id, name, types, html: textToHtml(body, false) }))}
        canManageTemplates={canManageTemplates}
        media={media}
        titleTemplate={seo.titleTemplate}
      />
    </CollectionShell>
  );
}

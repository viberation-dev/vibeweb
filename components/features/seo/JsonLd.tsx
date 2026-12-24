import { getSeoSettings } from "@/lib/queries/settings";

/**
 * Renders schema.org JSON-LD (VIB-183). `<` is escaped so authored text
 * containing `</script>` cannot close the tag early. SEO & Indexing can
 * switch it off for the whole site.
 */
export async function JsonLd({ data }: { data: object }) {
  if (!(await getSeoSettings()).jsonLd) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

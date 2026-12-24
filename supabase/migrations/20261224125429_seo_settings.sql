/*
 * SEO & Indexing settings, edited from /admin/settings/seo.
 *
 * Overrides only, as with design_tokens: a key that is missing uses the
 * default in lib/seo-settings.ts, so '{}' means the site behaves as before.
 * The app checks every value on read.
 *
 * No new policy or grant: site_settings_read / site_settings_write (super
 * admin) and the table-level grants from the tool_badges migration already
 * cover the column.
 */
alter table site_settings
  add column seo jsonb not null default '{}'::jsonb;

comment on column site_settings.seo is
  'SEO and indexing overrides (lib/seo-settings.ts). Empty = defaults.';

/*
 * Per-slot on/off switches for AdSense ad units, set from /admin/settings by
 * a super admin. Shape: { "blog-post-end": false, ... }. A slot missing from
 * the object is on, so a new slot shows without a migration and '{}' means
 * every slot is on.
 *
 * No new policy or grant: site_settings_read / site_settings_write and the
 * table-level grants from the tool_badges migration already cover the column.
 */
alter table site_settings
  add column ad_slots jsonb not null default '{}'::jsonb;

comment on column site_settings.ad_slots is
  'AdSense slot switches by slot id; missing = on (lib/ad-slots.ts).';

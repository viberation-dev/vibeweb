/*
 * Change history for the SEO & Indexing settings, like design_token_history:
 * one row per save that changed something, holding the overrides after it so
 * any row can be restored on its own.
 *
 * Super admin only both ways, matching the page. No update or delete policy
 * or grant: history is append-only. Nothing to anon.
 */
create table seo_settings_history (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  actor_name text not null,
  summary text not null,
  seo jsonb not null
);

comment on table seo_settings_history is
  'Every change to site_settings.seo, newest read first. Append-only.';

create index seo_settings_history_created_at_idx
  on seo_settings_history (created_at desc);

alter table seo_settings_history enable row level security;

create policy seo_settings_history_read on seo_settings_history
  for select using (is_super_admin());

create policy seo_settings_history_insert on seo_settings_history
  for insert with check (is_super_admin());

grant select, insert on seo_settings_history to authenticated;

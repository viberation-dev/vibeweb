/*
 * Site settings are super admin only (follow-up to PR #260).
 *
 * #260 put requireSuperAdmin() in front of /admin/settings and its actions,
 * but site_settings_write still allowed any staff, so a plain admin could
 * write the row through the Data API directly. RLS is the boundary; this
 * makes it match the app.
 *
 * design_token_history_insert is tightened for the same reason: only the
 * settings actions write history, and a plain admin should not be able to
 * forge entries. Read stays staff-wide.
 *
 * is_super_admin() mirrors is_staff(): security definer so the profiles
 * lookup is not itself subject to RLS.
 *
 * No grant changes: the table-level grants from tool_badges and the history
 * migration still apply; this only narrows who passes the policy.
 */
create or replace function is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles
    where id = auth.uid() and app_role = 'super_admin'
  );
$$;

drop policy site_settings_write on site_settings;
create policy site_settings_write on site_settings
  for all using (is_super_admin()) with check (is_super_admin());

drop policy design_token_history_insert on design_token_history;
create policy design_token_history_insert on design_token_history
  for insert with check (is_super_admin());

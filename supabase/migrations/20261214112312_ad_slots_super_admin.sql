-- ad_slots can only be changed by a super_admin.
--
-- site_settings_write lets any staff update the row, and RLS can't compare
-- old and new column values, so a trigger guards this one column (same
-- pattern as guard_app_role in migration 02). Calls with no signed-in user
-- (service role, migrations) are let through.
create or replace function guard_ad_slots()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.ad_slots is distinct from old.ad_slots
     and auth.uid() is not null
     and not exists (
       select 1 from profiles where id = auth.uid() and app_role = 'super_admin'
     ) then
    raise exception 'ad_slots can only be changed by a super admin'
      using errcode = '42501';
  end if;
  return new;
end; $$;

create trigger site_settings_guard_ad_slots
  before update on site_settings
  for each row execute function guard_ad_slots();

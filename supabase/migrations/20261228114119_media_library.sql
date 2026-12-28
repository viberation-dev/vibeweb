-- Media library (/admin/media).
--
-- Files staff upload live in a public Storage bucket; each has one row here
-- holding what Storage does not know: alt text, collection, focal point and
-- the resized copies made from it. Files that ship in public/ are not rows,
-- the page reads those from the build.
--
-- Additive: nothing the live site runs reads this table or bucket.
-- Applied to the live project on 2026-12-28, recorded as this version.

create table media_assets (
  id             uuid primary key,
  filename       text not null check (char_length(filename) between 1 and 200),

  -- '<id>/<name>.<ext>', so a row can only ever point inside its own folder.
  path           text not null unique
    check (path ~ ('^' || id::text || '/[a-z0-9._-]+$')),
  mime_type      text not null
    check (mime_type in ('image/webp', 'image/png', 'image/jpeg', 'image/svg+xml', 'video/mp4')),

  -- Null for SVG, which has no pixel size.
  width          int check (width > 0),
  height         int check (height > 0),
  bytes          bigint not null check (bytes > 0),
  -- Size of the file as it was picked, before WebP conversion.
  original_bytes bigint not null check (original_bytes > 0),

  collection     text not null default 'learn'
    check (collection in ('hero', 'logos', 'learn', 'brand')),
  -- Empty means "missing", which the library counts and flags.
  alt            text not null default '' check (char_length(alt) <= 500),
  -- A CSS object-position. Also decides how the social card is cropped.
  focal_point    text not null default '50% 50%'
    check (focal_point in ('50% 50%', '50% 15%', '20% 50%', '80% 50%')),
  -- [{kind, path, width, height, bytes}], shape in lib/validation/media.ts.
  variants       jsonb not null default '[]' check (jsonb_typeof(variants) = 'array'),

  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

comment on table media_assets is
  'Staff uploads in the public `media` bucket: alt text, collection, focal point and resized copies.';

alter table media_assets enable row level security;

-- Staff only, reads included: visitors load the files, never the rows.
create policy media_assets_staff on media_assets
  for all to authenticated using (is_staff()) with check (is_staff());

grant select, insert, update, delete on media_assets to authenticated;

-- Size and type are enforced by Storage whatever the client claims. SVG is
-- allowed here, unlike avatars: only staff can write, and the files are
-- served from Supabase's origin, not ours.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 20971520,
        array['image/webp', 'image/png', 'image/jpeg', 'image/svg+xml', 'video/mp4']);

-- No update policy: files are never overwritten, so the CDN cannot go stale.
create policy media_select_staff on storage.objects
  for select to authenticated using (bucket_id = 'media' and public.is_staff());

create policy media_insert_staff on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_staff());

create policy media_delete_staff on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_staff());

-- Collections editor (/admin/collections): drafts, a written guide, cover
-- artwork, per-page SEO and the spotlight on /collections.
--
-- Additive: the code live before this reads none of it.

alter table collections
  -- Sanitised HTML from the visual editor. `description` keeps its opening
  -- paragraph as plain text, which is what cards and search read. Null on
  -- collections that only have a description.
  add column body_html       text check (char_length(body_html) <= 500000),
  add column cover_alt       text not null default '' check (char_length(cover_alt) <= 500),
  -- Null means the collection's own title and description.
  add column seo_title       text check (char_length(seo_title) between 1 and 200),
  add column seo_description text check (char_length(seo_description) between 1 and 400),
  add column noindex         boolean not null default false,
  -- The one shown large on /collections. Not `is_featured`: that flag picks
  -- the homepage's three.
  add column is_spotlight    boolean not null default false,
  add column updated_at      timestamptz,
  -- Everything here today is live, so it starts published. New ones start as
  -- drafts, like `content` (default changed below).
  add column status          content_status not null default 'published',
  -- When it went live, for What's new. Null while a draft.
  add column published_at    timestamptz,
  -- A file in public/ or a URL from the media library.
  add constraint collections_cover_image_check check (cover_image ~ '^(/[^/]|https://)'),
  -- A draft at the top of /collections would leave visitors a gap there.
  add constraint collections_spotlight_is_live check (not is_spotlight or status = 'published');

-- Not now(): nothing was edited today.
update collections set updated_at = created_at, published_at = created_at;
alter table collections
  alter column status set default 'draft',
  alter column updated_at set default now(),
  alter column updated_at set not null;

-- The function only reads `status` and sets `published_at`, so `content`'s fits.
create trigger collections_published_at
  before update of status on collections
  for each row
  execute function set_content_published_at();
create trigger collections_published_at_insert
  before insert on collections
  for each row
  when (new.status = 'published')
  execute function set_content_published_at();

-- Drafts are for staff only, and so is what is in them.
drop policy collections_read on collections;
create policy collections_read on collections
  for select using (status = 'published' or is_staff());
drop policy collection_items_read on collection_items;
create policy collection_items_read on collection_items
  -- Reads `collections` as the caller, so the policy above decides.
  for select using (exists (select 1 from collections c where c.id = collection_id));

create unique index collections_one_spotlight on collections (is_spotlight) where is_spotlight;

-- Was a constant in lib/collections.ts.
update collections set is_spotlight = true where slug = 'solo-saas-launch-stack';

/*
 * Creates (p_id null) or updates one collection with its tools, in one
 * transaction: a half-done save would empty a live stack or leave
 * /collections without its spotlight.
 *
 * Runs as the caller, so the staff-write policies on both tables decide.
 * Guides and other members that are not tools are left alone.
 */
create function save_collection(p_id uuid, p_values jsonb, p_tool_ids uuid[])
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  new_values collections := jsonb_populate_record(null::collections, p_values);
  saved_id uuid;
begin
  if new_values.is_spotlight then
    update collections set is_spotlight = false
    where is_spotlight and id is distinct from p_id;
  end if;

  if p_id is null then
    insert into collections (
      title, slug, category, description, body_html, cover_image, cover_alt,
      seo_title, seo_description, noindex, is_spotlight, status
    ) values (
      new_values.title, new_values.slug, new_values.category, new_values.description,
      new_values.body_html, new_values.cover_image, new_values.cover_alt,
      new_values.seo_title, new_values.seo_description, new_values.noindex,
      new_values.is_spotlight, new_values.status
    )
    returning id into saved_id;
  else
    update collections set
      title = new_values.title,
      slug = new_values.slug,
      category = new_values.category,
      description = new_values.description,
      body_html = new_values.body_html,
      cover_image = new_values.cover_image,
      cover_alt = new_values.cover_alt,
      seo_title = new_values.seo_title,
      seo_description = new_values.seo_description,
      noindex = new_values.noindex,
      is_spotlight = new_values.is_spotlight,
      status = new_values.status,
      updated_at = now()
    where id = p_id
    returning id into saved_id;
    if saved_id is null then
      raise exception 'collection % not found', p_id using errcode = 'no_data_found';
    end if;
  end if;

  delete from collection_items where collection_id = saved_id and target_type = 'tool';
  insert into collection_items (collection_id, target_type, target_id, sort_order)
  select saved_id, 'tool', tool_id, position * 10
  from unnest(p_tool_ids) with ordinality as picked (tool_id, position);

  return saved_id;
end;
$$;

revoke execute on function save_collection(uuid, jsonb, uuid[]) from public, anon;
grant execute on function save_collection(uuid, jsonb, uuid[]) to authenticated;

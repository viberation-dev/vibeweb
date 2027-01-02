/*
 * /admin/submissions: one review queue for tools and skills sent in by visitors.
 *
 * Submitted tools were only emailed until now, so there was nothing to review.
 * They get a table like skill_submissions, with the same rules: a visitor can
 * add a row and nothing else, and only staff can read one.
 *
 * Additive, so the code that is live keeps working. Apply it before this code
 * ships: /admin, the media library and the submit form all use it.
 */
create table tool_submissions (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  status      text not null default 'pending'
              check (status in ('pending', 'needs_info', 'approved', 'declined')),
  name        text not null check (char_length(name) between 1 and 100),
  url         text not null check (url ~* '^https?://[^\s]+$' and char_length(url) <= 500),
  -- Null when the sender was not sure.
  category    tool_category,
  -- Mirrors SUGGESTION_PRICING in lib/validation/tool-suggestion.ts.
  pricing     text not null check (pricing in ('Free or open source', 'Freemium', 'Paid', 'Not sure')),
  description text not null check (char_length(description) between 10 and 300),
  email       text check (email ~ '^[^\s@]+@[^\s@]+$' and char_length(email) <= 320),
  note        text check (char_length(note) <= 2000),
  decided_at  timestamptz,
  tool_id     uuid references tools(id) on delete set null
);

comment on table tool_submissions is
  'Tools suggested with Submit a tool. Public insert, staff read. Approving one creates a tools row.';
comment on column tool_submissions.note is 'The moderator''s note. Emailed to the sender when more information is needed.';
comment on column tool_submissions.decided_at is 'When it was approved or declined. Null while it is open.';
comment on column tool_submissions.tool_id is 'The listing made from it.';

create index tool_submissions_status_idx on tool_submissions (status, created_at desc);
-- For the hourly limit below.
create index tool_submissions_created_at_idx on tool_submissions (created_at);

-- The same site-wide ceiling skill_submissions has, and the same known limit:
-- a flood also blocks real senders for the hour.
create function limit_tool_submissions()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from tool_submissions where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too many tool submissions this hour' using errcode = '54000';
  end if;
  return new;
end; $$;

revoke execute on function limit_tool_submissions() from public, anon, authenticated;

create trigger tool_submissions_limit
  before insert on tool_submissions
  for each row execute function limit_tool_submissions();

alter table tool_submissions enable row level security;

create policy tool_submissions_insert on tool_submissions
  for insert to anon, authenticated with check (status = 'pending');
create policy tool_submissions_read on tool_submissions
  for select to authenticated using (is_staff());
create policy tool_submissions_update on tool_submissions
  for update to authenticated using (is_staff()) with check (is_staff());

-- Named columns, so a sender cannot set the id, the date, the status or the note.
grant insert (name, url, category, pricing, description, email)
  on tool_submissions to anon, authenticated;
grant select on tool_submissions to authenticated;
grant update (status, note, decided_at, tool_id) on tool_submissions to authenticated;

-- Skills get the same review fields.
alter table skill_submissions drop constraint skill_submissions_status_check;
alter table skill_submissions
  add constraint skill_submissions_status_check
    check (status in ('pending', 'needs_info', 'approved', 'declined')),
  add column note       text check (char_length(note) <= 2000),
  add column decided_at timestamptz,
  add column tool_id    uuid references tools(id) on delete set null;

grant update (note, decided_at, tool_id) on skill_submissions to authenticated;

-- A description written with the formatted editor. `description` keeps the same
-- words as plain text, for search, cards and the word count.
alter table tools add column description_html text;
comment on column tools.description_html is
  'Formatted description. Null when it is plain text only. Cleaned on save and on render.';

/*
 * Skills sent in from /skills/submit, waiting in the staff review list.
 *
 * The first public form that writes to our own tables, so the limits live here
 * and not only in the app: anyone with the publishable key can insert directly.
 * A visitor can add a row and nothing else. They cannot read one back (it can
 * hold an email address), nor set its status.
 *
 * Additive. /admin reads this table, so apply it before the code ships.
 */
create table skill_submissions (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  name        text not null check (char_length(name) between 1 and 100),
  url         text not null check (url ~* '^https?://[^\s]+$' and char_length(url) <= 500),
  category    skill_category not null,
  license     text not null check (char_length(license) between 1 and 40),
  -- Mirrors SKILL_AGENTS in lib/skill-taxonomy.ts.
  agents      text[] not null check (
    cardinality(agents) between 1 and 20
    and agents <@ array[
      'claude-code', 'claude-ai', 'chatgpt', 'codex', 'cursor',
      'github-copilot', 'antigravity', 'gemini-cli'
    ]
  ),
  description text not null check (char_length(description) between 10 and 300),
  manifest    text check (char_length(manifest) <= 8000),
  email       text check (email ~ '^[^\s@]+@[^\s@]+$' and char_length(email) <= 320)
);

comment on table skill_submissions is
  'Skills suggested on /skills/submit. Public insert, staff read. Approving one creates a tools row.';

create index skill_submissions_status_idx on skill_submissions (status, created_at desc);
-- For the hourly limit below.
create index skill_submissions_created_at_idx on skill_submissions (created_at);

/*
 * A site-wide ceiling, so a script cannot fill the table.
 * ponytail: one limit for everybody, so a flood also blocks real senders for
 * the hour. Add a per-sender limit or Turnstile if that ever happens.
 */
create function limit_skill_submissions()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from skill_submissions where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'too many skill submissions this hour' using errcode = '54000';
  end if;
  return new;
end; $$;

revoke execute on function limit_skill_submissions() from public, anon, authenticated;

create trigger skill_submissions_limit
  before insert on skill_submissions
  for each row execute function limit_skill_submissions();

alter table skill_submissions enable row level security;

create policy skill_submissions_insert on skill_submissions
  for insert to anon, authenticated with check (status = 'pending');
create policy skill_submissions_read on skill_submissions
  for select to authenticated using (is_staff());
create policy skill_submissions_update on skill_submissions
  for update to authenticated using (is_staff()) with check (is_staff());

-- Named columns, so a sender cannot set the id, the date or the status.
grant insert (name, url, category, license, agents, description, manifest, email)
  on skill_submissions to anon, authenticated;
grant select on skill_submissions to authenticated;
grant update (status) on skill_submissions to authenticated;

-- Each step names its own icon and output file (docs/walkthrough-rules.md 8.1)
-- instead of the page guessing them from titles and checklist labels. The guess
-- read "Installed Node.js" as a file called Node.js.
--
-- Code from before these fields ignores unknown step keys, so this is safe to
-- apply ahead of the release that reads them.
do $$
declare
  expected int;
  changed int;
begin
  create temp table step_meta (slug text, key text, icon text, output text) on commit drop;
  insert into step_meta values
    ('ship-your-first-web-project', 'idea', 'idea', null),
    ('ship-your-first-web-project', 'setup', 'settings', null),
    ('ship-your-first-web-project', 'stack', 'stack', null),
    ('ship-your-first-web-project', 'github', 'github', null),
    ('ship-your-first-web-project', 'deploy', 'globe', null),
    ('ship-your-first-web-project', 'launch', 'rocket', null),
    ('build-an-agency-website', 'research', 'search', 'research.md'),
    ('build-an-agency-website', 'brief', 'brief', 'brief.md'),
    ('build-an-agency-website', 'blueprint', 'sitemap', 'blueprint.md'),
    ('build-an-agency-website', 'copy', 'document', 'copy.md'),
    ('build-an-agency-website', 'design', 'palette', 'design-system.md'),
    ('build-an-agency-website', 'behaviour', 'pointer', 'behaviour.md'),
    ('build-an-agency-website', 'data', 'form', 'data.md'),
    ('build-an-agency-website', 'build', 'code', null),
    ('build-an-agency-website', 'review', 'review', null),
    ('build-an-agency-website', 'launch', 'rocket', null),
    ('add-a-database-with-supabase', 'plan', 'idea', null),
    ('add-a-database-with-supabase', 'project', 'settings', null),
    ('add-a-database-with-supabase', 'table', 'table', null),
    ('add-a-database-with-supabase', 'connect', 'plug', 'app/guestbook/page.tsx'),
    ('add-a-database-with-supabase', 'live', 'rocket', null);

  -- On a fresh database seed.sql, which runs after the migrations, creates this
  -- walkthrough, so there is nothing to check or change yet.
  delete from step_meta
  where slug = 'ship-your-first-web-project'
    and not exists (select 1 from wizards where slug = 'ship-your-first-web-project');

  -- Every step is listed, and every listed step exists.
  select count(*) into expected from step_meta;
  select count(*) into changed
  from wizards w, jsonb_array_elements(w.steps) s
  join step_meta m on m.key = s->>'key'
  where m.slug = w.slug;
  if changed <> expected or exists (
    select 1 from wizards w, jsonb_array_elements(w.steps) s
    where w.slug in (select slug from step_meta)
      and not exists (select 1 from step_meta m where m.slug = w.slug and m.key = s->>'key')
  ) then
    raise exception 'step_meta does not match the live steps (% of %)', changed, expected;
  end if;

  update wizards w
  set steps = (
    select jsonb_agg(
      s.step || jsonb_strip_nulls(jsonb_build_object('icon', m.icon, 'output', m.output))
      order by s.ord
    )
    from jsonb_array_elements(w.steps) with ordinality s(step, ord)
    join step_meta m on m.slug = w.slug and m.key = s.step->>'key'
  )
  where w.slug in (select slug from step_meta);
end $$;

-- One-line summary under a walkthrough's title (walkthrough page redesign).
-- Nullable: the runner shows nothing when it is empty, so live code tolerates it.
alter table wizards add column description text;

update wizards set description = 'Go from an empty folder to a live link, with no deployment experience needed.'
  where slug = 'ship-your-first-web-project';
update wizards set description = 'Turn your positioning and real client proof into a focused agency site, saving one spec file per step.'
  where slug = 'build-an-agency-website';
update wizards set description = 'Give your project a real database with Supabase, so what people save is still there tomorrow.'
  where slug = 'add-a-database-with-supabase';

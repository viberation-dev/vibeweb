/*
 * Starter texts for the staff editors, managed in Site settings, Content
 * Templates. A new article, tool or comparison opens with the default for its
 * type already in the box.
 *
 * Staff read them, because every editor needs them. Only super admins change
 * them, matching the page. Nothing to anon: a template is never public.
 *
 * Additive, so the code that is live before this ships is not affected.
 */
create table content_templates (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 80),
  description text not null default '' check (char_length(description) <= 200),
  body text not null check (char_length(body) between 1 and 20000),
  -- The content types it is offered for. Matches lib/content-templates.ts.
  types text[] not null default '{}' check (
    types <@ array['learn', 'tools', 'collections', 'comparisons', 'announcements']
  ),
  -- Ships with the site: can be edited, not deleted.
  built_in boolean not null default false
);

comment on table content_templates is
  'Starter texts for the staff editors. Plain text in the format the editors save.';

-- One default per type, by primary key. No row means a new item starts blank.
create table content_template_defaults (
  content_type text primary key check (
    content_type in ('learn', 'tools', 'collections', 'comparisons', 'announcements')
  ),
  template_id uuid not null references content_templates (id) on delete cascade
);

create index content_template_defaults_template_id_idx
  on content_template_defaults (template_id);

comment on table content_template_defaults is
  'The template a new item of each content type starts from.';

alter table content_templates enable row level security;
alter table content_template_defaults enable row level security;

create policy content_templates_read on content_templates
  for select to authenticated using (is_staff());
create policy content_templates_insert on content_templates
  for insert to authenticated with check (is_super_admin());
create policy content_templates_update on content_templates
  for update to authenticated using (is_super_admin()) with check (is_super_admin());
create policy content_templates_delete on content_templates
  for delete to authenticated using (is_super_admin() and not built_in);

create policy content_template_defaults_read on content_template_defaults
  for select to authenticated using (is_staff());
create policy content_template_defaults_insert on content_template_defaults
  for insert to authenticated with check (is_super_admin());
create policy content_template_defaults_update on content_template_defaults
  for update to authenticated using (is_super_admin()) with check (is_super_admin());
create policy content_template_defaults_delete on content_template_defaults
  for delete to authenticated using (is_super_admin());

grant select, insert, update, delete on content_templates to authenticated;
grant select, insert, update, delete on content_template_defaults to authenticated;

-- [[Double brackets]] are blanks: the editors refuse to publish one.
with starters (name, description, types, default_for, body) as (
  values
    (
      'Step-by-step guide',
      'What it solves, what you need, numbered steps and a closing tip.',
      array['learn'],
      'learn',
      $t$[[In two sentences: what this guide helps the reader do, and who it is for.]]

What you need first:
- [[A tool, account or file]]
- [[Another, or delete this line]]

1. [[First step. One action, and what the reader should see when it works.]]

2. [[Second step. Put commands and file names in `backticks`.]]

3. [[Third step.]]

[[If it goes wrong: the most common problem and how to fix it.]]

Tip: [[One thing you learned doing this yourself.]]$t$
    ),
    (
      'Tool deep dive and verdict',
      'What it is, who it suits, price, our own experience and what to watch.',
      array['tools'],
      'tools',
      $t$[[What the tool is and what it does, in two or three plain sentences. This paragraph shows at the top of the page.]]

[[Who it suits, and who should pick something else.]]

[[What it costs, including the free plan and its limits.]]

[[What happened when we used it: what worked and what did not.]]

[[The main thing to watch out for.]]

[[When to choose a named alternative instead.]]$t$
    ),
    (
      'Curated stack intro',
      'Who the stack is for and how the pieces fit together.',
      array['collections'],
      'collections',
      $t$[[Who this stack is for, and what it helps them build.]]

[[How the pieces fit together: what each tool does in the stack.]]

[[Which piece to swap first if the reader already uses something else.]]$t$
    ),
    (
      'Head-to-head comparison',
      'The direct answer first, then what decides it. Fits the intro box.',
      array['comparisons'],
      'comparisons',
      $t$[[What both tools share, in one sentence.]] Pick [[first tool]] if [[the deciding reason]]. Pick [[second tool]] if [[the deciding reason]].$t$
    ),
    (
      'Quick tip and release note',
      'What changed, why it matters and where to try it.',
      array['announcements', 'learn'],
      'announcements',
      $t$[[What changed, in one sentence.]]

- [[The most useful part, and what it means for the reader]]
- [[Another part, or delete this line]]

[[Where to try it.]]$t$
    )
),
added as (
  insert into content_templates (name, description, types, body, built_in)
  select name, description, types, body, true from starters
  returning id, name
)
insert into content_template_defaults (content_type, template_id)
select starters.default_for, added.id
from added join starters using (name);

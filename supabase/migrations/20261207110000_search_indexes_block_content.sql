-- Search reads guide block content, not just title and body.
--
-- THE PROBLEM. `content.search_vector` has indexed `title` (weight A) and
-- `body` (weight C) since VIB-47. That was right when a row's prose lived in
-- `body`. It stopped being right when guides moved to `blocks` (VIB-192):
-- `body` became a two-sentence summary kept for generateMetadata and the
-- JSON-LD, and the actual guide — every heading, every paragraph, every
-- command — went into a jsonb column nothing indexes.
--
-- There are fourteen guides now. None of their content is findable. Search
-- for "context window" and the Playwright guide does not come back, even
-- though a whole section of it is about exactly that.
--
-- THE FIX. An immutable function flattens the content-bearing strings out of
-- `blocks`, and the generated column adds it at weight C, beside `body`.
-- `search_all` reads `c.search_vector` and needs no change.
--
-- Weight C rather than D: with blocks carrying the real prose and `body`
-- reduced to a summary, block text is the body equivalent, not a footnote
-- beneath it.
--
-- WHICH KEYS. The content-bearing ones only. Indexing every string in the
-- document would put `kind` and `tone` in the index, so every guide would
-- match a search for "callout" or "warning". The keys taken are title,
-- eyebrow, body, label, prompt, description, tip, options, code and
-- expected, which between them cover prose, headings, tab titles, copyable
-- prompts and commands across every block kind, including the generated
-- ones.
--
-- `description`, `tip` and `options` are easy to miss and all three are
-- real reading. A promptOption's `description` is shown under the picker and
-- says which version is yours; a promptPlaceholder's `tip` is the tooltip on
-- a blank, and its `options` are the example answers. All three were absent
-- from the first draft of this migration and a reviewer caught it.
--
-- THE GENERATED BLOCKS NEED THEIR INPUTS INDEXED. `mcp_install`,
-- `mcp_connect` and `skill_install` store parameters and build their tabs at
-- render time, so the text a reader sees is not the text in the column. The
-- Playwright guide stores `command: npx @playwright/mcp@latest` and the
-- Supabase guide stores its endpoint URL; both are the most distinctive
-- strings on those pages and neither would be findable if only the authored
-- prose were indexed. `server`, `command`, `url` and `repo` are therefore
-- taken, even though they look like configuration. A second reviewer catch:
-- the first draft dismissed them as machine ids, which was wrong.
--
-- Deliberately excluded: `kind`, `tone`, `level`, `language`, `key`,
-- `token`, `skill`, `clients`, `clis` and `agents` — structure and client
-- ids, not words anyone searches for. Also `owner`, which looks like it
-- belongs with `repo` but is reused by promptPlaceholder.setting for a
-- nested object; taking it would put the words "mine" and "client" in the
-- index. A skill is findable by its repo name without it.
--
-- JOINED WITH A STOP WORD, not a space. `to_tsvector` discards "the" but
-- still counts its position, so the gap it leaves stops the last word of one
-- block sitting adjacent to the first word of the next. Without it a quoted
-- phrase search could match across a boundary that does not exist in the
-- guide — a phrase the reader never wrote, spanning two unrelated blocks.
-- Nothing extra lands in the index, because the stop word is dropped.
--
-- `$.**` is the recursive accessor and lax mode unwraps arrays, so prose
-- nested inside a `tabs` block is reached as well as top-level prose. The
-- probe below proves that rather than assuming it.
--
-- The probe document is a *valid* guide block array, two tabs and all, and
-- not only because that is tidier: lib/validation/guide.test.ts reads every
-- jsonb literal in this directory and parses it through guideBlocksSchema.
-- A throwaway fixture that is not a real document fails that test, which is
-- the test working rather than a nuisance.
--
-- NOT TESTED AGAINST A LIVE DATABASE BEFORE COMMIT. The session that wrote
-- this had no Supabase write tools and no local Postgres, so the two DO
-- blocks are the substitute: the first proves the extraction mechanism on a
-- synthetic document, the second proves it reaches real rows. Either one
-- failing aborts the whole migration in its transaction rather than leaving
-- the table with an index built from nothing. If this migration runs
-- silently, it worked.
--
-- ORDERING NOTE. Changing a generated column's expression means dropping and
-- re-adding it, which drops `content_search_idx` with it. The index is
-- recreated below. The table rewrite is trivial at this size.

-- 1. The extractor.
create or replace function public.content_blocks_text(blocks jsonb)
returns text
language sql
immutable
parallel safe
as $$
  select coalesce(string_agg(part, ' the ' order by key_rank, part), '')
  from (
    select 1 as key_rank, v #>> '{}' as part
      from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.title') v
    union all
    select 2, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.eyebrow') v
    union all
    select 3, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.body') v
    union all
    select 4, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.label') v
    union all
    select 5, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.prompt') v
    union all
    select 6, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.description') v
    union all
    select 7, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.tip') v
    union all
    select 8, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.options[*]') v
    union all
    select 9, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.code') v
    union all
    select 10, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.expected') v
    union all
    select 11, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.server') v
    union all
    select 12, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.command') v
    union all
    select 13, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.url') v
    union all
    select 14, v #>> '{}' from jsonb_path_query(coalesce(blocks, '[]'::jsonb), '$.**.repo') v
  ) parts
$$;

comment on function public.content_blocks_text(jsonb) is
  'Content-bearing strings flattened out of content.blocks, for search_vector. Immutable so a generated column can call it.';

-- 2. Prove the mechanism on a synthetic document, before touching the table.
--    Covers the two things that would silently produce an empty index: not
--    descending into the top-level array, and not reaching prose nested
--    inside a tabs block.
do $$
declare
  probe text;
begin
  probe := public.content_blocks_text('[
    {"kind": "heading", "level": 2, "title": "ToplevelHeadingProbe"},
    {"kind": "text", "body": "ToplevelBodyProbe"},
    {"kind": "prompt", "label": "PromptLabelProbe", "prompt": "PromptTextProbe [blank]",
      "prompts": [
        {"title": "OptionOneProbe", "prompt": "PromptTextProbe", "description": "DescriptionProbe"},
        {"title": "OptionTwoProbe", "prompt": "SecondPromptTextProbe"}
      ],
      "placeholders": [
        {"token": "[blank]", "label": "BlankLabelProbe", "tip": "TipProbe", "options": ["ExampleAnswerProbe"]}
      ]},
    {"kind": "mcp_install", "server": "ServerNameProbe", "command": "CommandTextProbe"},
    {"kind": "mcp_connect", "server": "ConnectServerProbe", "url": "https://example.com/UrlPathProbe"},
    {"kind": "skill_install", "owner": "OwnerShouldNotAppearProbe", "repo": "RepoNameProbe"},
    {"kind": "tabs", "label": "TabsLabelProbe", "tabs": [
      {"key": "first", "title": "TabTitleProbe", "blocks": [
        {"kind": "text", "body": "NestedBodyProbe NeighbourWordProbe"},
        {"kind": "code", "language": "bash", "code": "NestedCodeProbe", "expected": "NestedExpectedProbe"}
      ]},
      {"key": "second", "title": "SecondTabTitleProbe", "blocks": [
        {"kind": "text", "body": "SecondNestedBodyProbe"}
      ]}
    ]}
  ]'::jsonb);

  if probe is null then
    raise exception 'content_blocks_text returned null on the probe document';
  end if;

  if position('ToplevelBodyProbe' in probe) = 0 then
    raise exception 'content_blocks_text does not reach top-level block prose. Got: %', probe;
  end if;

  if position('ToplevelHeadingProbe' in probe) = 0 then
    raise exception 'content_blocks_text does not reach heading titles. Got: %', probe;
  end if;

  if position('NestedBodyProbe' in probe) = 0
     or position('NestedCodeProbe' in probe) = 0
     or position('NestedExpectedProbe' in probe) = 0 then
    raise exception 'content_blocks_text does not reach prose nested inside a tabs block. Got: %', probe;
  end if;

  -- The three that were missing from the first draft: a promptOption's
  -- description, and a promptPlaceholder's tip and example options.
  if position('DescriptionProbe' in probe) = 0 then
    raise exception 'content_blocks_text misses the explanatory text under prompt choices. Got: %', probe;
  end if;

  if position('TipProbe' in probe) = 0 or position('ExampleAnswerProbe' in probe) = 0 then
    raise exception 'content_blocks_text misses placeholder tips or example answers. Got: %', probe;
  end if;

  -- The generated blocks' inputs. These never appear as authored prose:
  -- mcp_install and mcp_connect build their tabs at render time, so without
  -- these the command and endpoint a reader can see on the page are not in
  -- the index at all.
  if position('ServerNameProbe' in probe) = 0
     or position('CommandTextProbe' in probe) = 0
     or position('UrlPathProbe' in probe) = 0
     or position('RepoNameProbe' in probe) = 0 then
    raise exception 'content_blocks_text misses the inputs the generated blocks render from. Got: %', probe;
  end if;

  -- `owner` is excluded on purpose; see the header comment.
  if position('OwnerShouldNotAppearProbe' in probe) > 0 then
    raise exception 'content_blocks_text is taking `owner`, which is reused for a nested object. Got: %', probe;
  end if;

  -- Negative assertion. `language` is deliberately not extracted, so the
  -- probe's "bash" must NOT appear. If it does, the extraction is taking
  -- every string rather than the chosen keys, and `kind` and `tone` values
  -- are in the index too — every guide would then match a search for
  -- "callout" or "warning".
  if position('bash' in probe) > 0 then
    raise exception 'content_blocks_text is taking every string, not the content-bearing keys. Got: %', probe;
  end if;

  -- The phrase-boundary pair, asserted both ways so the gap cannot pass by
  -- accident. A phrase WITHIN one block must still match; a phrase spanning
  -- two blocks must not. OptionOneProbe and OptionTwoProbe are both titles,
  -- so they sort adjacent and would be neighbours without the stop word.
  if not (to_tsvector('english', probe) @@ phraseto_tsquery('english', 'NestedBodyProbe NeighbourWordProbe')) then
    raise exception 'the join separator broke phrase search inside a single block. Got: %', probe;
  end if;

  if to_tsvector('english', probe) @@ phraseto_tsquery('english', 'OptionOneProbe OptionTwoProbe') then
    raise exception 'blocks are joined with no position gap, so a quoted phrase can match across two unrelated blocks. Got: %', probe;
  end if;
end $$;

-- 3. Rebuild the generated column with block text alongside body.
alter table public.content drop column if exists search_vector;

alter table public.content
  add column search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(body, '')),  'C') ||
    setweight(to_tsvector('english', public.content_blocks_text(blocks)), 'C')
  ) stored;

create index if not exists content_search_idx on public.content using gin(search_vector);

-- 4. Prove it reached real rows, not just the probe.
--    Skipped rather than failed when no blocks-bearing guide exists, so a
--    fresh database built from migrations in order does not abort here.
do $$
declare
  sampled int;
  matched int;
begin
  select count(*) into sampled
  from public.content
  where blocks is not null;

  if sampled = 0 then
    raise notice 'No rows with blocks yet; extraction verified by the probe only.';
    return;
  end if;

  select count(*) into matched
  from public.content
  where blocks is not null
    and length(public.content_blocks_text(blocks)) > 200;

  if matched = 0 then
    raise exception
      'content_blocks_text produced nothing for any of the % rows carrying blocks. Aborting rather than shipping an empty index.',
      sampled;
  end if;

  raise notice 'Block content indexed for % of % rows carrying blocks.', matched, sampled;
end $$;

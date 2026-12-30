-- Devin Desktop facts, re-checked on Devin's own pages on 29 December 2026.
-- Devin Local is the main agent now and Cascade is legacy; paid plans include
-- Claude, GPT, Gemini, Grok and Cognition's SWE models in the allowance.
-- Data only, so it is safe to apply before the next release. On a fresh
-- database these rows come from seed.sql, which holds the same text.

update tools set
  description = 'Windsurf, renamed by Cognition in June 2026. An AI editor with a built-in agent, Devin Local, and access to Devin''s cloud agents on paid plans. Paid plans let you pick between Claude, GPT, Gemini and Grok models, as well as Cognition''s own SWE models.',
  key_facts = '[
    {"label": "Free plan", "value": "A light allowance that refreshes daily and weekly, with fewer models"},
    {"label": "Paid plans from", "value": "$20 a month (Pro); Max is $200, Teams is $80 for up to 100 people"},
    {"label": "Models", "value": "Claude, GPT, Gemini, Grok and SWE, included in the paid allowance"},
    {"label": "Built on", "value": "A fork of VS Code; renamed from Windsurf in June 2026"},
    {"label": "Agent", "value": "Devin Local; the older Cascade agent is now legacy"},
    {"label": "Good for", "value": "People moving over from Windsurf, or already using Devin"}
  ]'::jsonb,
  updated_at = now()
where slug = 'devin-desktop';

update tool_comparisons set
  intro = 'Grok Build, formerly Cursor, and Devin Desktop are both AI editors built on VS Code, and both are free to start. The main difference is the models. Grok Build''s paid plans start at $8 a month and include Grok and Composer, while Claude, GPT and Gemini need the $30 Premium plan and are billed on top. Devin Desktop, formerly Windsurf, has paid plans from $20 a month, with Claude, GPT and Gemini included in the usage allowance.',
  updated_at = now()
where slug = 'cursor-vs-devin-desktop';

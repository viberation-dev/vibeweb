-- Devin (cloud agent) facts, re-checked on Devin's own pages on 30 December 2026.
-- The Core plan and its per-unit price are gone, and Jira now needs Enterprise.
-- Also corrects the Devin Desktop models line: Teams pays from shared credits,
-- so "included in the paid allowance" was only right for Pro and Max.
-- Data only, so it is safe to apply before the next release. On a fresh
-- database these rows come from seed.sql, which holds the same text.

update tools set
  description = 'Describe a task in the web app, Slack or Linear, and Devin plans it, writes the code and tests it on its own machine in the cloud, then opens a pull request. It answers review comments too. Paid plans include usage, and you can buy credits if you need more.',
  key_facts = '[
    {"label": "What it is", "value": "A cloud agent: it works on its own computer while you do something else"},
    {"label": "Do you need to code?", "value": "No, but you should be able to review the code it writes"},
    {"label": "Free plan", "value": "A light agent allowance; Devin''s cloud agents need a paid plan"},
    {"label": "Paid plans from", "value": "$20 a month (Pro); Max is $200, Teams is $80 for up to 100 people"},
    {"label": "Beyond your plan", "value": "Prepaid credits, which roll over and don''t expire"},
    {"label": "Free mode", "value": "On paid plans, 2 cloud sessions at a time at no cost (4 on Max), using Devin''s SWE-2 model"},
    {"label": "How you give it work", "value": "The web app, Slack or Linear; Jira and Microsoft Teams need Enterprise"},
    {"label": "What you get back", "value": "A pull request on GitHub, and replies to your review comments"},
    {"label": "Good for", "value": "Handing off well-defined tickets"}
  ]'::jsonb,
  updated_at = now()
where slug = 'devin';

update tools set
  key_facts = '[
    {"label": "Free plan", "value": "A light allowance that refreshes daily and weekly, with fewer models"},
    {"label": "Paid plans from", "value": "$20 a month (Pro); Max is $200, Teams is $80 for up to 100 people"},
    {"label": "Models", "value": "Claude, GPT, Gemini, Grok and SWE on paid plans"},
    {"label": "Built on", "value": "A fork of VS Code; renamed from Windsurf in June 2026"},
    {"label": "Agent", "value": "Devin Local; the older Cascade agent is now legacy"},
    {"label": "Good for", "value": "People moving over from Windsurf, or already using Devin"}
  ]'::jsonb,
  updated_at = now()
where slug = 'devin-desktop';

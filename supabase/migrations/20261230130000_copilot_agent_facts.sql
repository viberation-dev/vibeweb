-- GitHub Copilot coding agent facts, re-checked on GitHub's own pages on
-- 30 December 2026: its new name, all paid prices, AI credits and compute.
-- Also drops Jules, which closes on 31 December, from AGENTS.md's "Read by",
-- and the 50 chat messages GitHub no longer states for Copilot Free from
-- Visual Studio Code.
-- Data only, so it is safe to apply before the next release. On a fresh
-- database the Copilot and VS Code rows come from seed.sql, which holds the
-- same text; the AGENTS.md row comes from an earlier migration.

update tools set
  description = 'GitHub now calls this Copilot in the cloud. It picks up an issue, plans the work, writes the code, runs the tests and opens a pull request, then revises it from your review comments. Included with paid Copilot plans, and handy if your work already lives in GitHub issues.',
  key_facts = '[
    {"label": "What it is", "value": "A cloud agent built into GitHub"},
    {"label": "Do you need to code?", "value": "No, but you should be able to review the code it writes"},
    {"label": "Free plan", "value": "Not included in Copilot Free; free for verified students"},
    {"label": "Paid plans from", "value": "$10 a month (Pro); Pro+ is $39 and Max is $100"},
    {"label": "Usage included", "value": "Monthly AI credits worth $15 on Pro, $70 on Pro+ and $200 on Max; you can pay for more"},
    {"label": "Running time", "value": "Uses your GitHub account''s monthly compute allowance, separate from AI credits"},
    {"label": "How you give it work", "value": "Assign a GitHub issue to Copilot, start from the Agents tab, or mention @copilot on a pull request"},
    {"label": "What you get back", "value": "A pull request, revised from your review comments"},
    {"label": "Good for", "value": "Projects that already track work in GitHub issues"}
  ]'::jsonb,
  updated_at = now()
where slug = 'copilot-coding-agent';

update tools set
  key_facts = replace(key_facts::text, 'coding agent, Jules, Devin', 'coding agent, Devin')::jsonb,
  updated_at = now()
where slug = 'agents-md';

update tools set
  key_facts = replace(key_facts::text, '2,000 completions and 50 chat messages a month', '2,000 completions a month, with limited chat')::jsonb,
  updated_at = now()
where slug = 'vs-code';

-- Cursor and Replit facts, re-checked on the makers' own pages on 29 December 2026.
-- Cursor: now called Grok Build, with new plans, and Claude, GPT and Gemini
-- billed separately. The listing takes the new name, with "formerly
-- called Cursor" in the tagline, and keeps the cursor slug.
-- Replit: the free Starter plan closed to new users in November 2026.
-- Grok: the chat app now shares its plans with Grok Build and X.
-- Data only, so it is safe to apply before the next release. On a fresh
-- database these rows come from seed.sql, which holds the same text.

update tools set
  name = 'Grok Build',
  tagline = 'The AI code editor formerly called Cursor.',
  description = 'Grok Build is the new name for Cursor, and the desktop app still downloads as Cursor. It is an editor built on VS Code, with inline edits, codebase chat and an agent that can work across your whole project. Paid plans include Grok and Composer models. Claude, GPT and Gemini need the Premium plan or above and cost extra.',
  key_facts = '[
    {"label": "Free plan", "value": "Limited Agent and Chat requests"},
    {"label": "Paid plans from", "value": "$8 a month (Plus); Premium is $30, Super $100 and Ultra $200"},
    {"label": "Built on", "value": "VS Code, and it can import your VS Code extensions"},
    {"label": "Models", "value": "Grok and Composer, included in paid plans"},
    {"label": "Claude, GPT and Gemini", "value": "Premium and above only, billed separately at API prices"},
    {"label": "Your own API key", "value": "Premium and above: OpenAI, Anthropic, Google, Azure and Bedrock"},
    {"label": "Local models", "value": "No"},
    {"label": "Older Cursor plans", "value": "Existing Pro, Pro+ and Ultra subscriptions carry on"},
    {"label": "Good for", "value": "Everyday AI coding on any stack"}
  ]'::jsonb,
  updated_at = now()
where slug = 'cursor';

update tools set
  pricing_tier = 'Paid',
  description = 'A browser IDE with hosting built in. Replit Agent builds an app from a description, using models from Anthropic, OpenAI and others, and deploys it without you setting up anything locally. New accounts need a paid plan, because the free Starter plan closed to new users in November 2026.',
  key_facts = '[
    {"label": "Free plan", "value": "Closed to new users since November 2026"},
    {"label": "Free trial", "value": "3 days of Core, for eligible new accounts"},
    {"label": "Paid plans from", "value": "$20 a month (Core), or $18 a month billed yearly"},
    {"label": "Builds", "value": "Web apps, mobile apps and scripts"},
    {"label": "Code it writes", "value": "Most languages; JavaScript and Python by default"},
    {"label": "Own your code", "value": "Yes, GitHub sync or download"},
    {"label": "Backend", "value": "Built-in database and logins"},
    {"label": "Hosting", "value": "Included, billed by usage"},
    {"label": "Custom domains", "value": "On paid plans"}
  ]'::jsonb,
  updated_at = now()
where slug = 'replit';

delete from tool_tags
where tool_id = (select id from tools where slug = 'replit')
  and tag_id = (select id from tags where slug = 'free-tier');

update tool_comparisons set
  intro = 'Grok Build, formerly Cursor, and Devin Desktop are both AI editors built on VS Code, and both are free to start. The main difference is the models. Grok Build''s paid plans start at $8 a month and include Grok and Composer, while Claude, GPT and Gemini need the $30 Premium plan and are billed on top. Devin Desktop, formerly Windsurf, has paid plans from $20 a month and lets you pick between Claude, GPT and Gemini.',
  pick_a = 'You want an AI editor for everyday coding with a low starting price, are happy with Grok and Composer models, or plan to use your own API key on the Premium plan.',
  pick_b = 'You want to choose between Claude, GPT and Gemini, are moving over from Windsurf, or already use Devin for agent work.',
  updated_at = now()
where slug = 'cursor-vs-devin-desktop';

update tool_comparisons set
  intro = 'Lovable and Replit both build a working app from a description in your browser, with a database, logins and hosting included, and both let you keep your code on GitHub. Lovable is the quicker path to a polished web app, and has a free plan. Replit builds web apps, mobile apps and scripts in more languages, with a full editor in the browser, but its free plan closed to new users in November 2026.',
  pick_a = 'You want to start on a free plan, want a web app that looks good fast, are happy with React and Tailwind, or want to connect your own Supabase project and keep your code in two-way sync with GitHub.',
  updated_at = now()
where slug = 'lovable-vs-replit';

update tool_links set note = 'one of the models behind Replit Agent'
where tool_id = (select id from tools where slug = 'claude')
  and linked_tool_id = (select id from tools where slug = 'replit');

update tool_links set note = 'a similar editor, built around Grok models'
where tool_id = (select id from tools where slug = 'qoder')
  and linked_tool_id = (select id from tools where slug = 'cursor');

update tools set
  key_facts = '[
    {"label": "Free plan", "value": "Yes, with usage limits"},
    {"label": "Paid plans from", "value": "$8 a month (Plus); Premium is $30, Super $100 and Ultra $200"},
    {"label": "One plan covers", "value": "Grok chat, Grok Build and X benefits"},
    {"label": "Video generation", "value": "Premium and above"},
    {"label": "Older plans", "value": "Existing SuperGrok and X Premium subscriptions carry on"},
    {"label": "Models", "value": "Grok"},
    {"label": "Good for", "value": "A blunt second opinion, and what people are posting right now"}
  ]'::jsonb,
  updated_at = now()
where slug = 'grok';

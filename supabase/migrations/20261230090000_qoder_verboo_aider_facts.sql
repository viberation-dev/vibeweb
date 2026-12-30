-- Qoder, Verboo Code and Aider facts, re-checked on the makers' own pages on
-- 30 December 2026.
-- Qoder: the Quest window left the editor in October 2026, and there is a $10 Lite plan.
-- Verboo Code: new prices, and speed limits ("stamina") instead of a dedicated GPU.
-- Aider: says plainly that releases have slowed.
-- Data only, so it is safe to apply before the next release. On a fresh database
-- the Aider row comes from seed.sql, which holds the same text.
-- Qoder's description stays over the word count in lib/thin-tools.ts, so the page stays indexed.

update tools set
  tagline = 'A coding agent for your editor, desktop, terminal and phone.',
  description = 'Qoder is a coding agent from Alibaba that you can use in several places: a desktop app that takes on whole tasks, an editor built on VS Code, a JetBrains plugin, a CLI and a phone app. One account and one set of credits covers them all. Its most useful feature is Repo Wiki, which writes documentation for your codebase, updates it as the code changes and gives the agent a map to work from. It needs a Git project of up to 10,000 files, is off until you switch it on and uses credits.

Check the models before you switch. You choose between Qwen, DeepSeek, GLM, Kimi and MiniMax, or let Qoder pick, and there is no Claude, GPT or Gemini. The free plan has basic models with daily and monthly limits, and paid plans start at $10 a month. If you have read about Quest mode, its window was retired from the editor in October 2026, and Qoder now points people to the desktop app instead. Its privacy policy allows your content to be used to improve the service with identifying details removed, so look for the Share & Improve setting first.',
  key_facts = '[
    {"label": "Made by", "value": "Alibaba"},
    {"label": "Free plan", "value": "Basic models, with daily and monthly limits"},
    {"label": "Paid plans from", "value": "$10 a month (Lite); Pro is $20, Pro+ $60 and Ultra $200"},
    {"label": "Free trial", "value": "14 days of Pro with 300 credits, for eligible new accounts"},
    {"label": "Built on", "value": "VS Code"},
    {"label": "Models", "value": "Qwen, DeepSeek, GLM, Kimi and MiniMax, or picked for you"},
    {"label": "Your own API key", "value": "Yes, for providers such as DeepSeek, Kimi and Alibaba Cloud"},
    {"label": "Also available as", "value": "A desktop app, a JetBrains plugin, a CLI and a phone app"},
    {"label": "Worth knowing", "value": "Unused credits do not roll over to the next month"}
  ]'::jsonb,
  updated_at = now()
where slug = 'qoder';

update tools set
  tagline = 'A coding agent with fixed monthly prices and no token meter.',
  description = 'Verboo Code is a coding agent from Brazil with fixed monthly prices instead of a token meter. On the Pro, Max and Ultra plans the limit is speed: heavy work uses up a reserve called stamina, the AI slows down, and it recovers when you take a break. The models are open ones such as DeepSeek and GLM, with no Claude or Gemini. The desktop app runs on Windows, Mac and Linux, is open source and is still marked alpha. Worth pricing up if your agent bills are unpredictable. The trial is ten million tokens.',
  key_facts = '[
    {"label": "Made by", "value": "Verbeux, Brazil"},
    {"label": "Paid plans from", "value": "$20 a month (Lite, limited use); Pro is $49, Max $119 and Ultra $199"},
    {"label": "First month", "value": "Pro $29, Max $89 and Ultra $149"},
    {"label": "Free trial", "value": "10 million tokens; a card may be requested to verify you"},
    {"label": "Install", "value": "Download the app from verboo.ai"},
    {"label": "Limits", "value": "Speed and request slots, not tokens"},
    {"label": "Models", "value": "DeepSeek, GLM and other open models, depending on the plan"},
    {"label": "Separate API", "value": "Pay as you go, for any client that speaks the OpenAI API"}
  ]'::jsonb,
  updated_at = now()
where slug = 'verboo-code';

update tools set
  description = 'Aider edits files in your local git repo and commits as it goes, so every AI change is a reviewable commit you can undo. It works with nearly any model, including ones running on your own computer. Development has slowed: the last release on its GitHub page is from August 2025, so you may need to type in the names of newer models yourself.',
  key_facts = '[
    {"label": "Free plan", "value": "Free and open source; you pay your model provider"},
    {"label": "Install", "value": "python -m pip install aider-install, then aider-install"},
    {"label": "Models", "value": "Claude, GPT, Gemini, DeepSeek and dozens more"},
    {"label": "Your own API key", "value": "Yes, required"},
    {"label": "Local models", "value": "Yes, through Ollama"},
    {"label": "Git", "value": "Commits every change with a written message"},
    {"label": "Last GitHub release", "value": "August 2025"},
    {"label": "Good for", "value": "Careful pair programming where every edit is a reviewable commit"}
  ]'::jsonb,
  updated_at = now()
where slug = 'aider';

update tool_links set note = 'can use Verboo''s pay-as-you-go API for its models'
where tool_id = (select id from tools where slug = 'verboo-code')
  and linked_tool_id = (select id from tools where slug = 'opencode');

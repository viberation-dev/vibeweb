-- Seven tool pages, re-checked on the makers' own pages on 30 December 2026.
-- Qwen Chat: data is stored in Singapore, not China, and there are paid plans.
-- Google Antigravity: your own Gemini key works, and Claude models need a paid plan.
-- Sixth: $8 a month is the yearly price; paying monthly is $10.
-- ChatGPT and Claude desktop apps: early Linux versions, and which plans get what.
-- OpenCode: the Go plan, more providers, phone apps, and its open default permissions.
-- VS Code: your own API key is not limited to Copilot Business and Enterprise.
-- Data only, so it is safe to apply before the next release. On a fresh database Sixth
-- comes from an earlier migration, and the rest from seed.sql, which holds the same text.

update tools set
  tagline = 'Alibaba''s chat app for its Qwen models.',
  description = 'A chat app for the Qwen model family, which is widely used in other tools. You can start for free, and there are paid plans with their own usage limits. Handy as a second opinion when your main tool is rate limited. Qwen''s privacy policy says your data is stored in Singapore, and its terms allow your content to be used for training unless you email to opt out.',
  pricing_tier = 'Freemium',
  key_facts = '[
    {"label": "Free plan", "value": "Yes, free to start; paid plans are priced in the app"},
    {"label": "Models", "value": "Qwen"},
    {"label": "Where your data goes", "value": "Singapore; check your employer''s rules before pasting work code in"},
    {"label": "Training on your content", "value": "Yes, unless you email Qwen to opt out"},
    {"label": "Good for", "value": "A second opinion when your main tool hits its limit"}
  ]'::jsonb,
  updated_at = now()
where slug = 'qwen-chat';

update tools set
  description = 'A VS Code-style editor where agents plan, write and check code across your project while you review their work. The free Individual plan includes agent access with weekly limits and runs on Google''s Gemini models, which makes it one of the cheapest ways to try an agentic IDE. Claude models need a paid plan. This is the editor: the standalone Antigravity app, listed here as Antigravity 2.0, is separate.',
  key_facts = '[
    {"label": "Free plan", "value": "Individual: agent access with weekly limits, unlimited Tab completions"},
    {"label": "Paid plans from", "value": "$19.99 a month (Google AI Pro); Ultra starts at $99.99"},
    {"label": "Built on", "value": "A fork of VS Code"},
    {"label": "Models", "value": "Gemini on every plan; Claude Sonnet and Opus on paid plans, not in trials"},
    {"label": "Your own API key", "value": "Yes, a Gemini key on personal accounts"},
    {"label": "Good for", "value": "Handing whole tasks to agents and reviewing the result"}
  ]'::jsonb,
  updated_at = now()
where slug = 'google-antigravity';

update tools set
  description = 'Sixth is a coding agent that installs as an extension in VS Code or Cursor. It plans before it writes, in a mode it calls Deep Planning, runs sub-agents in parallel for research and checking, and asks before it edits files unless you turn that off. The unusual part is remote control: start a task on your computer, then watch, approve and redirect it from Telegram on your phone. It supports MCP, skills and hooks, and its cheapest paid plan costs $10 a month, or $8 a month if you pay for a year. The free plan is a monthly request allowance.',
  key_facts = '[
    {"label": "Free plan", "value": "50 agent or chat requests and 2,000 completions a month"},
    {"label": "Paid plans from", "value": "$10 a month (Pro), or $8 a month billed yearly"},
    {"label": "Works in", "value": "VS Code and Cursor"},
    {"label": "Models", "value": "Claude, GPT, Gemini and others"},
    {"label": "Your own API key", "value": "Yes"},
    {"label": "Remote control", "value": "Watch and approve tasks from Telegram, on paid plans"},
    {"label": "Supports", "value": "MCP, skills and hooks"}
  ]'::jsonb,
  updated_at = now()
where slug = 'sixth';

update tools set
  description = 'The ChatGPT app for Mac and Windows, with an early Linux version. Beyond the chat you get Codex for work on local files, repositories and your terminal, Work for making documents and spreadsheets, and voice on paid plans from Plus up. It replaces an older app, now called ChatGPT Classic, which is due to be retired on 30 January 2027.',
  platform = '{macos,windows,linux}',
  key_facts = '[
    {"label": "Runs on", "value": "macOS and Windows, with Linux in preview; Intel Mac support ends 15 January 2027"},
    {"label": "Cost", "value": "Free to install; it uses whichever ChatGPT plan you are on"},
    {"label": "Includes", "value": "Codex, for local files, repositories and your terminal; light use on Free and Go"},
    {"label": "Voice", "value": "On Plus and above, with a hotkey you choose"},
    {"label": "Share your screen", "value": "Appshots sends the window you are looking at into the chat"},
    {"label": "Good for", "value": "One app for everyday chat and for work on real code"}
  ]'::jsonb,
  updated_at = now()
where slug = 'chatgpt-desktop';

update tools set
  description = 'The Claude app for Mac and Windows, with a beta for Ubuntu and Debian Linux. It works with files in the folders you choose and connects to apps like GitHub, Notion and Slack. On a paid plan it also runs Claude Code without a terminal, and Cowork, the agent that goes away and does a whole task. Signed in with the same plan as the website.',
  platform = '{macos,windows,linux}',
  key_facts = '[
    {"label": "Runs on", "value": "macOS and Windows, with a beta for Ubuntu and Debian Linux"},
    {"label": "Cost", "value": "Free to install; it uses whichever Claude plan you are on"},
    {"label": "Your files", "value": "Reads and edits folders you give it access to"},
    {"label": "Connects to", "value": "GitHub, Notion, Slack and more, through MCP servers"},
    {"label": "Install an MCP server", "value": "One click, with a Desktop Extension (.mcpb) file"},
    {"label": "Agent", "value": "Cowork and Claude Code, both on paid plans"},
    {"label": "Good for", "value": "Stopping the copy-and-paste between a chat and your project"}
  ]'::jsonb,
  updated_at = now()
where slug = 'claude-desktop';

update tools set
  tagline = 'Open-source coding agent that works with nearly any provider.',
  description = 'An open-source agent with Plan and Build modes that runs in your terminal, a desktop app or the browser. Bring your own provider, such as OpenAI, Google or Anthropic, sign in with a ChatGPT or GitHub Copilot plan, or start with its free models. By default it edits files and runs commands without asking, so set its permissions before you use it on real work.',
  key_facts = '[
    {"label": "Free plan", "value": "Free and open source, with some free models that need no account"},
    {"label": "Paid plans from", "value": "Optional: OpenCode Go, $10 a month"},
    {"label": "Install", "value": "curl -fsSL https://opencode.ai/install | bash"},
    {"label": "Also runs as", "value": "A desktop app for Mac, Windows and Linux, a web version, and iPhone and Android apps"},
    {"label": "Models", "value": "200+ providers, including OpenAI, Google and open models"},
    {"label": "Your own API key", "value": "Yes"},
    {"label": "Local models", "value": "Yes, through Ollama or LM Studio"},
    {"label": "Good for", "value": "One coding agent that is not tied to a single model company"}
  ]'::jsonb,
  updated_at = now()
where slug = 'opencode';

update tools set
  description = 'Free, extensible, and the assumed baseline for nearly every AI coding plugin. GitHub Copilot is built in, and you can add your own API key for chat or connect a model on your own computer. A safe home base if you would rather add AI to a familiar editor than switch editors.',
  key_facts = '[
    {"label": "Free plan", "value": "The editor is free; GitHub Copilot Free adds 2,000 completions a month, with limited chat"},
    {"label": "Paid plans from", "value": "GitHub Copilot Pro, $10 a month"},
    {"label": "Built on", "value": "Code OSS, Microsoft''s open-source editor"},
    {"label": "Models", "value": "Claude, GPT, Gemini and others through GitHub Copilot"},
    {"label": "Your own API key", "value": "Yes, for chat; on Copilot Business and Enterprise an admin has to allow it"},
    {"label": "Local models", "value": "Yes, for chat, with no Copilot plan needed"},
    {"label": "Extensions", "value": "The largest marketplace, and the first place most AI tools ship"},
    {"label": "Good for", "value": "A free, flexible editor that works with every AI extension"}
  ]'::jsonb,
  updated_at = now()
where slug = 'vs-code';

insert into tool_tags (tool_id, tag_id)
select t.id, g.id from tools t cross join tags g
where t.slug in ('claude-desktop', 'chatgpt-desktop') and g.slug = 'linux'
on conflict do nothing;

update tool_links set note = 'Mac, Windows and Linux'
where note = 'Mac and Windows'
  and linked_tool_id in (select id from tools where slug in ('claude-desktop', 'chatgpt-desktop'));

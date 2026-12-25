-- A tool's own GitHub repository, for the live star count on comparisons. A
-- pointer, not a count, for the same reason as skills_sh_source: stars change
-- daily, and lib/integrations/github.ts reads them at request time.
-- Additive and nullable, so the code that is live today ignores it. Apply it
-- before the release that carries the code: the admin tool form writes it.
alter table tools add column github_repo text;

-- The same shape lib/skill-facts.ts checks (GITHUB_REPO).
alter table tools add constraint tools_github_repo_shape check (
  github_repo ~ '^[A-Za-z0-9][A-Za-z0-9._-]*/[A-Za-z0-9][A-Za-z0-9._-]*$'
);

comment on column tools.github_repo is
  'owner/repo for live GitHub stars. Null when outbound_url or skills_sh_source already names the repository, or there is none.';

-- Open-source tools whose link is a website rather than the repository. Each
-- was checked against GitHub on 2026-12-23. Left out: model families (no one
-- repository), Konsole and Ptyxis (not on GitHub), Error Lens (archived fork).
update tools t set github_repo = v.repo
from (values
  ('agents-md', 'agentsmd/agents.md'),
  ('aider', 'Aider-AI/aider'),
  ('alacritty', 'alacritty/alacritty'),
  ('autogen', 'microsoft/autogen'),
  ('bb', 'get-bb/bb'),
  ('cline', 'cline/cline'),
  ('codex', 'openai/codex'),
  ('composer', 'composer/composer'),
  ('continue', 'continuedev/continue'),
  ('create-t3-app', 't3-oss/create-t3-app'),
  ('crewai', 'crewAIInc/crewAI'),
  ('eslint', 'microsoft/vscode-eslint'),
  ('firecrawl-mcp', 'firecrawl/firecrawl-mcp-server'),
  ('ghostty', 'ghostty-org/ghostty'),
  ('git-bash', 'git-for-windows/git'),
  ('gitlens', 'gitkraken/vscode-gitlens'),
  ('google-adk', 'google/adk-python'),
  ('iterm2', 'gnachman/iTerm2'),
  ('kilo-code', 'Kilo-Org/kilocode'),
  ('kitty', 'kovidgoyal/kitty'),
  ('langchain', 'langchain-ai/langchain'),
  ('langgraph', 'langchain-ai/langgraph'),
  ('live-server', 'ritwickdey/vscode-live-server'),
  ('llms-txt', 'AnswerDotAI/llms-txt'),
  ('mastra', 'mastra-ai/mastra'),
  ('nextjs', 'vercel/next.js'),
  ('openai-agents-sdk', 'openai/openai-agents-python'),
  ('opencode', 'anomalyco/opencode'),
  ('powershell', 'PowerShell/PowerShell'),
  ('prettier', 'prettier/prettier-vscode'),
  ('printing-press', 'mvanhorn/cli-printing-press'),
  ('rainbow-csv', 'mechatroner/vscode_rainbow_csv'),
  ('shadcn-ui', 'shadcn-ui/ui'),
  ('shopify-liquid', 'Shopify/theme-tools'),
  ('skild', 'Peiiii/skild'),
  ('skillkit', 'rohitg00/skillkit'),
  ('supabase', 'supabase/supabase'),
  ('tabby', 'Eugeny/tabby'),
  ('tailwind-intellisense', 'tailwindlabs/tailwindcss-intellisense'),
  ('tastecode', 'Leonxlnx/tastecode'),
  ('typesense', 'typesense/typesense'),
  ('vs-code', 'microsoft/vscode'),
  ('wave-terminal', 'wavetermdev/waveterm'),
  ('wezterm', 'wezterm/wezterm'),
  ('windows-terminal', 'microsoft/terminal'),
  ('wsl', 'microsoft/WSL'),
  ('zed', 'zed-industries/zed')
) as v(slug, repo)
where t.slug = v.slug;

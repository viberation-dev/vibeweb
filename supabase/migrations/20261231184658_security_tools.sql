-- Five security tools: Semgrep, Snyk, Socket, TruffleHog and Aikido.
--
-- Facts and prices read off each maker's own pages on 31 December 2026. We have
-- not used them ourselves, and no description says we have. Data only, so it is
-- safe to apply before the next release. Applied to the live site on 31 December 2026.
--
-- On a fresh database the tags and the linked tools come partly from seed.sql,
-- which runs later, so seed.sql repeats the tags and links below.

insert into tools (name, slug, category, tagline, description, pricing_tier, outbound_url, platform, best_for, github_repo, key_facts)
values
  ('Semgrep', 'semgrep', 'tools',
   'Finds security holes in your code, including code an AI just wrote.',
   'Semgrep reads your code and points out security mistakes, such as user input that reaches a database query unchecked. It can also check the packages you depend on and look for secrets left in your files. You can run it from the command line, connect it to GitHub or GitLab, or let your coding agent call it.

It suits people whose project has outgrown a quick look by eye. The part that matters most here is Guardian, its plugin for coding agents. It checks files as the agent writes them, so a problem can be fixed before you move on. The recommended setups are Claude Code, Codex and GitHub Copilot.

To try it, sign up with GitHub or GitLab, install the command line tool, sign in, then run "semgrep ci" in your project folder. That scan runs on your own computer. Semgrep says your code is not uploaded, only the findings. You need Python 3.10 or newer, and Windows support is still in beta.

The free plan covers up to 10 private repositories and 10 contributors, which is plenty for one person. The Teams plan starts at $30 per contributor a month for code checks, with package checks another $30. Semgrep''s pricing page only offers a contact button for it, but its help pages say you can upgrade by card from the billing settings of a free account.

There is also an open source version that needs no account. It looks at one function or one file at a time, so it misses problems that travel between files. Signing in to the free plan adds the deeper analysis and more rules, so start there.

Expect some findings that turn out not to matter. Ask your agent to explain each one before it changes anything, and test the app after a fix.',
   'Freemium', 'https://semgrep.dev', array['web', 'macos', 'linux', 'windows'], 'intermediate', 'semgrep/semgrep',
   '[{"label": "Made by", "value": "Semgrep, Inc."}, {"label": "Free plan", "value": "10 private repositories, 10 contributors"}, {"label": "Paid plans from", "value": "$30 per contributor a month (Teams)"}, {"label": "Checks", "value": "Your code, your packages and leaked secrets"}, {"label": "Works with", "value": "Claude Code, Codex and GitHub Copilot"}, {"label": "Watch out", "value": "Windows support is in beta"}]'::jsonb),

  ('Snyk', 'snyk', 'tools',
   'Checks your code, packages and containers for known security problems.',
   'Snyk looks for security problems in the parts that make up an app: the code you wrote, the open source packages you installed, your containers and your cloud setup files. You can use it on the web, from the command line or inside your editor.

It suits people who want one well-known tool for all of those checks, and who are comfortable running a few commands. If you only want to know whether a package is safe before you install it, Socket is a simpler place to start.

To try it, create a free account, install the command line tool and sign in. Then run "snyk test" in your project folder to check your packages, or "snyk code test" to check your own code. Some projects have to be built before the package check will work.

Snyk also works with coding agents. Snyk Studio lets Claude Code, Codex, Cursor and Gemini CLI run its scans through a local MCP server, so the agent can check its own work.

The free plan covers 5 projects. Each month you get 200 package tests, 100 code tests, 300 cloud setup tests and 100 container tests. Public repositories don''t count towards those limits. An agent that scans after every change can use up 100 code tests quickly, so ask it to scan when a feature is finished instead.

The Team plan is $25 a month for each developer, with a minimum of five, so it really starts at $125 a month. It is sold by card without a sales call. For one person or a pair, the free plan is the sensible choice.

One small catch: the access tokens Snyk recommends expire after 90 days at most. If scans suddenly stop working, sign in again before you look for a bigger problem.',
   'Freemium', 'https://snyk.io', array['web', 'macos', 'linux', 'windows'], 'intermediate', null,
   '[{"label": "Made by", "value": "Snyk"}, {"label": "Free plan", "value": "5 projects, 100 code tests a month"}, {"label": "Paid plans from", "value": "$25 per developer a month, minimum 5 (Team)"}, {"label": "Checks", "value": "Code, packages, containers and cloud setup files"}, {"label": "Works with", "value": "Claude Code, Codex, Cursor and Gemini CLI"}, {"label": "Watch out", "value": "Access tokens expire within 90 days"}]'::jsonb),

  ('Socket', 'socket', 'tools',
   'Stops bad packages before they get into your project.',
   'Socket checks the open source packages your project installs. Most apps rely on a long list of them, and attackers sometimes publish harmful ones or take over ones people trust. Socket looks at what a package does and warns you, or blocks it, before it reaches your project.

It suits anyone building with AI, beginners included. Coding agents install packages without much ceremony, and sometimes suggest a name that is wrong or doesn''t exist. This is a check on that step.

The easiest way in is Socket Firewall Free, which needs no account. Install it with "npm i -g sfw", then put "sfw" in front of your usual command, such as "sfw npm install". It works with npm, yarn, pnpm, pip, uv and cargo. You can also add the GitHub app to your repositories, or connect the MCP server so Claude Code or another agent can look up a package before choosing it.

The free plan is for one developer and includes 1,000 scans a month and the MCP server. The Team plan costs $25 per developer a month with a minimum of five, so $125 a month in practice. For one person the free plan is the one to use.

Know what the free firewall doesn''t do. It blocks packages confirmed as malware, but only warns about ones its AI finds suspicious. It skips packages already saved in your cache, so clear that first. It also sends package names and your GitHub organisation name to Socket, and you can''t turn that off.

Socket checks other people''s code, not yours. For mistakes in your own code, add Semgrep or Snyk.',
   'Freemium', 'https://socket.dev', array['web', 'macos', 'linux', 'windows'], 'beginner', null,
   '[{"label": "Made by", "value": "Socket"}, {"label": "Free plan", "value": "1 developer, 1,000 scans a month"}, {"label": "Paid plans from", "value": "$25 per developer a month, minimum 5"}, {"label": "Checks", "value": "npm, yarn, pnpm, pip, uv and cargo installs"}, {"label": "Try it", "value": "Socket Firewall Free, no account needed"}, {"label": "Watch out", "value": "Doesn''t check the code you write"}]'::jsonb),

  ('TruffleHog', 'trufflehog', 'tools',
   'Finds leaked passwords and API keys, and tells you which still work.',
   'TruffleHog searches your project for passwords, API keys and other secrets that should never have been saved there. It looks through your Git history as well as your current files, which matters because deleting a key from a file doesn''t remove it from older commits.

It suits anyone about to make a repository public, and anyone who has ever pasted a key into their code to get something working. It runs from the command line and needs no account, but there is no app to click through. If you have never used a terminal, ask your coding agent to run it for you.

Its best feature is checking whether a key is live. When it finds one, it can test it with the service it belongs to and mark it as verified. A verified result is a real, working key, so deal with it first.

To scan a folder, run "trufflehog filesystem" followed by its path. Add "--results=verified" to see only the live ones, because the normal output includes guesses and can be noisy. On a Mac you can install it with Homebrew. On Windows, use the download on its GitHub page or Docker.

It is free and open source, made by Truffle Security, which also sells an enterprise version for companies.

Two things to know. The results show the secret itself, so don''t paste them into a chat or a public issue. And finding a key is only half the job. Go to the service, cancel the old key and make a new one. Removing it from your code is not enough once it has been shared.',
   'Open source', 'https://github.com/trufflesecurity/trufflehog', array['macos', 'linux', 'windows'], 'intermediate', 'trufflesecurity/trufflehog',
   '[{"label": "Made by", "value": "Truffle Security"}, {"label": "Cost", "value": "Free, open source (AGPL-3.0)"}, {"label": "Account", "value": "Not needed"}, {"label": "Checks", "value": "Files, Git history, GitHub, GitLab, Docker images and more"}, {"label": "Runs as", "value": "Command line tool, Docker image or GitHub Action"}, {"label": "Watch out", "value": "Results show the secret, so keep them private"}]'::jsonb),

  ('Aikido', 'aikido', 'tools',
   'One dashboard for the security of your code, packages and cloud.',
   'Aikido puts several security checks behind one dashboard. It looks at your code, your packages, leaked secrets and your cloud account, then gives you one list to work through.

It suits people who don''t want to choose and set up separate tools. Everything starts in the browser: sign up with your Git account, pick the repositories to check, and Aikido says the first results arrive within a minute. If you''d rather not connect your own code yet, you can look around with a demo repository.

The free plan covers 2 users, 10 repositories, 1 domain and 1 cloud account, with no card needed. It checks your projects again every three days, and includes 10 automatic fixes a month. That is generous for one person with a few projects.

The Basic plan is $350 a month and covers 10 users. That is a big jump from free, so it only makes sense for a team. Prices in euros and pounds are set separately, at €300 and £275.

Aikido also has plugins for editors such as VS Code and Cursor, and an MCP plugin that connects it to coding agents including Claude Code, Codex and Gemini CLI. We couldn''t confirm whether the MCP plugin is part of the free plan, so check before you rely on it.

Know how it handles your code. Aikido says scanning uses read-only access and a temporary copy that it deletes afterwards. Automatic fixes on GitHub use a separate app that can write to your code, so only add it if you want them. If your code can''t leave your computer, use a tool that scans locally, such as Semgrep.

Treat the automatic fixes as suggestions. They arrive as pull requests, so read the change and test your app before you accept one.',
   'Freemium', 'https://www.aikido.dev', array['web'], 'beginner', null,
   '[{"label": "Made by", "value": "Aikido Security"}, {"label": "Free plan", "value": "2 users, 10 repositories, no card needed"}, {"label": "Paid plans from", "value": "$350 a month for 10 users (Basic)"}, {"label": "Checks", "value": "Code, packages, secrets and cloud accounts"}, {"label": "Works with", "value": "VS Code, Cursor, Claude Code, Codex and more"}, {"label": "Watch out", "value": "Free plan checks again every 3 days, not daily"}]'::jsonb)
on conflict (slug) do nothing;

insert into tool_tags (tool_id, tag_id)
select t.id, g.id
from (values
  ('semgrep', array['security', 'security-checks', 'testing-review', 'free-tier', 'remote-mcp']),
  ('snyk', array['security', 'security-checks', 'testing-review', 'free-tier', 'local-mcp', 'containers']),
  ('socket', array['security', 'security-checks', 'free-tier', 'beginner-friendly', 'remote-mcp']),
  ('trufflehog', array['security', 'security-checks', 'open-source', 'local-files']),
  ('aikido', array['security', 'security-checks', 'testing-review', 'free-tier', 'github-sync', 'opens-prs'])
) as m(slug, tag_slugs)
join tools t on t.slug = m.slug
join tags g on g.slug = any(m.tag_slugs)
on conflict (tool_id, tag_id) do nothing;

insert into tool_links (tool_id, linked_tool_id, kind, note, sort_order)
select a.id, b.id, 'pairs_with', n.note, n.sort_order
from (values
  ('semgrep', 'claude-code', 'runs its checks as Claude writes code', 0),
  ('semgrep', 'coderabbit', 'for bugs and style, where Semgrep covers security', 1),
  ('snyk', 'claude-code', 'runs Snyk scans through its MCP server', 0),
  ('snyk', 'cursor', 'the same scans from your editor', 1),
  ('socket', 'claude-code', 'looks up packages through its MCP server', 0),
  ('socket', 'supply-chain-risk-auditor', 'the skill that reviews the packages you already have', 1),
  ('trufflehog', 'claude-code', 'can run the scan and help you clean up', 0),
  ('trufflehog', 'aws-secrets', 'where to keep AWS keys instead', 1),
  ('aikido', 'claude-code', 'connects through its MCP plugin', 0),
  ('aikido', 'coderabbit', 'for bugs and style on the same pull requests', 1)
) as n(slug, linked_slug, note, sort_order)
join tools a on a.slug = n.slug
join tools b on b.slug = n.linked_slug
on conflict (tool_id, linked_tool_id) do nothing;

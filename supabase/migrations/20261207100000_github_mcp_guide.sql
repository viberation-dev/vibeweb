-- Guide: GitHub MCP, scoped.
--
-- The third MCP guide, and it leads on scope rather than on trust. The two
-- are different questions and the site now answers them in different places:
-- "should I run this server at all" is the mcp-server-trust guide, which
-- already has a "Narrow what a server can do" section. Repeating that
-- argument here would be a second copy to keep in step. What is specific to
-- GitHub, and covered nowhere else, is that the remote server encodes its
-- own permissions in the URL path, so narrowing it is a one-line change the
-- reader can actually make.
--
-- The connect block is authored with /readonly rather than the bare
-- endpoint. Same pedagogy as the Supabase guide: a beginner who copies
-- without reading should land on the narrow setting, not the wide one. The
-- prose then widens it on purpose.
--
-- `mcp_connect` expands from lib/mcp-clients.ts at render time, so the ten
-- client tabs are generated rather than authored. That block kind is already
-- deployed (VIB-218), so unlike the VIB-217/218 migrations this one does not
-- need to wait on a renderer.
--
-- Inserted as a draft. One Supabase project serves production and every
-- deploy preview, so a published row is live the moment this runs, with no
-- window to read it first. A follow-up publishes it.
--
-- Facts verified against github.com/github/github-mcp-server and its
-- docs/remote-server.md on 2026-12-07. The URL path table and the toolset
-- names are quoted from that file. No Linear issue: issue creation has been
-- blocked on the free plan since 2026-10-12.
insert into content (type, title, slug, body, role_level, pillar, status, blocks) values
(
  'guide',
  'GitHub MCP, without handing over every repository',
  'github-mcp-guide',
  'GitHub MCP lets your AI tool read issues, review pull requests and search code without you pasting anything in. The part worth getting right first is scope: the default connection reaches every repository your account can reach, and it can write. The URL you connect to is what decides that, so this guide starts narrow.',
  'beginner',
  'tool_reviews',
  'draft',
  '[
    {"kind": "text", "body": "Half of working with GitHub is fetching context. What does this issue say. What changed in that pull request. Where is this function used. You open tabs, copy things out, paste them into a chat, and by the time your AI tool has the picture you have done the work twice.\n\nGitHub MCP removes that step. Your tool reads the issue, the diff and the code itself, and answers from what is actually there."},
    {"kind": "heading", "level": 2, "title": "What the default connection grants"},
    {"kind": "text", "body": "Here is the part that is easy to miss, because connecting is so quick.\n\nThe plain endpoint gives your AI tool the same reach your GitHub account has. Every repository you can see, including private ones and anything you can reach through an organisation. And not only reading: opening issues, pushing branches, commenting on pull requests."},
    {"kind": "callout", "tone": "warning", "body": "Whatever it does, it does as you.\n\nA comment it writes carries your name. A pull request it opens is from you. Your colleagues have no way to tell which of your actions you typed and which your AI tool decided on. That is worth knowing before it has write access to a repository other people depend on."},
    {"kind": "heading", "level": 2, "title": "Start read-only"},
    {"kind": "text", "body": "Connect with the read-only endpoint first. Your tool can read everything it needs to be useful and cannot change anything while you work out what it is good at.\n\nPick your tool below. Nothing here needs a token: you sign in through your browser the first time and approve access."},
    {"kind": "mcp_connect", "server": "github", "url": "https://api.githubcopilot.com/mcp/readonly", "label": "Connect it in"},
    {"kind": "callout", "tone": "tip", "body": "There is no access token to create, paste or keep out of a commit. The first connection opens a browser window where you sign in to GitHub and approve the access.\n\nYou can use a personal access token instead, and in a CI environment you have to. For working at your own machine, the browser sign-in is fewer moving parts and nothing secret ends up in a file."},
    {"kind": "heading", "level": 2, "title": "The URL is the permission"},
    {"kind": "text", "body": "This is the idea worth taking away, and it is unusual enough to be worth saying plainly: with GitHub''s remote server, what your tool is allowed to do is decided by the address you point it at. Narrowing it is editing a URL, not hunting through a settings screen."},
    {"kind": "code", "language": "text", "code": "https://api.githubcopilot.com/mcp/              everything, read and write\nhttps://api.githubcopilot.com/mcp/readonly      everything, read only\nhttps://api.githubcopilot.com/mcp/x/issues      issues only\nhttps://api.githubcopilot.com/mcp/x/issues/readonly   issues only, read only", "expected": "Swap the URL in your config and reconnect. The tools your AI offers change to match."},
    {"kind": "text", "body": "The part after /x/ is a toolset. The ones most people want are issues, pull_requests, repos, actions and code_security. There are two dozen in all, covering discussions, gists, notifications, projects, orgs and the rest.\n\nOne toolset per URL. If you want two, connect to the wider endpoint and accept that, or set the X-MCP-Toolsets header if your tool lets you send headers."},
    {"kind": "callout", "tone": "info", "body": "Pick the narrowest thing that does the job, and widen when something you actually wanted fails. That is a faster way to find the right setting than reading the full toolset list and guessing, and you end up at a narrower place than you would have chosen up front."},
    {"kind": "heading", "level": 2, "title": "When you need it to write"},
    {"kind": "text", "body": "Drop the /readonly and reconnect. Worth doing for a piece of work rather than leaving on afterwards, for the same reason you would not leave a key in a door.\n\nRead what it proposes before approving it. An AI tool that has misunderstood a task writes a confident and wrong pull request description as readily as a correct one, and that one has your name on it."},
    {"kind": "heading", "level": 2, "title": "Is this server safe to run at all?"},
    {"kind": "text", "body": "That is a different question from this one, and a broader one: what an MCP server can do to you generally, why text your tool reads from somewhere else can end up acting like an instruction, and what to check before installing any of them.\n\nIt has its own guide rather than a paragraph here."},
    {"kind": "links", "links": [
      {"label": "Running MCP servers you do not fully trust", "href": "/learn/mcp-server-trust"}
    ]},
    {"kind": "heading", "level": 2, "title": "When it goes wrong"},
    {"kind": "text", "body": "It answers about repositories that are not yours, or invents an issue. It is not connected and is working from memory. Check the MCP list in your tool and reconnect.\n\nIt says it cannot do that. If you connected to a /readonly or /x/ URL, that is the setting working. Widen the URL deliberately rather than by default.\n\nNothing happens at a work account. Organisations can switch MCP off for their members, and some repositories are out of reach regardless of the URL. Ask whoever administers the organisation."},
    {"kind": "links", "links": [
      {"label": "GitHub MCP Server in the directory", "href": "/tools/github-mcp-server"},
      {"label": "Official documentation", "href": "https://github.com/github/github-mcp-server"},
      {"label": "What an MCP server is", "href": "/learn/mcp-servers-explained"},
      {"label": "More MCP servers", "href": "/tools?category=mcp_servers"}
    ]}
  ]'::jsonb
)
on conflict (slug) do update set
  title      = excluded.title,
  body       = excluded.body,
  role_level = excluded.role_level,
  pillar     = excluded.pillar,
  blocks     = excluded.blocks,
  updated_at = now();

-- Tagged narrowly, as the other two guides are. The related-reading query on
-- a tool page matches *any* shared facet tag, so `official` (on dozens of
-- tools) would scatter this across the directory. remote-mcp and
-- read-only-mode are the two that describe this guide specifically, and they
-- are the pair the Supabase MCP guide carries, which is correct: the two
-- guides are genuinely each other''s related reading.
insert into content_tags (content_id, tag_id)
select c.id, t.id
from content c
join tags t on t.slug in ('remote-mcp', 'read-only-mode')
where c.slug = 'github-mcp-guide'
on conflict do nothing;

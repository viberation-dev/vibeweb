-- Collection categories for the /collections filter chips, and seven new
-- stacks beside the six that were already there (collections page redesign).
-- Nullable: a collection with no category still shows under "All collections".
-- Additive only, so the code already live tolerates it.
alter table collections add column category text
  check (category in ('starter', 'coding', 'growth', 'opensource', 'design'));

update collections set category = 'coding' where slug = 'local-ai-stack';
update collections set category = 'starter' where slug in (
  'starter-set', 'starter-set-intermediate', 'starter-set-expert',
  'ship-your-first-web-project', 'free-tier-only'
);

-- None is `is_featured`: that flag picks the home feed's three, which stay as
-- they are. The page's spotlight is chosen by slug in lib/collections.ts.
insert into collections (title, slug, category, description) values
  ('Solo SaaS Launch Stack', 'solo-saas-launch-stack', 'starter',
   'What one builder needs to go from a prompt to a deployed product, with a database, transactional email and a launch video.'),
  ('Terminal & Coding Agent Stack', 'terminal-coding-agents', 'coding',
   'A long-context model, the CLI agents worth trying, and the GitHub connection for working in real repositories.'),
  ('Marketing & Growth Stack', 'marketing-growth-stack', 'growth',
   'Landing page builders, copy and SEO skills, and launch video tools for getting a product seen.'),
  ('Open-Source Indie Kit', 'open-source-indie-kit', 'opensource',
   'Open-source skills, coding agents and building blocks you can inspect, self-host or fork.'),
  ('MCP & Context Powerups', 'mcp-context-powerups', 'coding',
   'Connect your agent directly to GitHub, Supabase, Linear, Notion, a real browser and your hosting.'),
  ('Visual & Launch Video Studio', 'visual-launch-studio', 'design',
   'Image and video generation, voiceover, motion effects and scripted product demos.'),
  ('UI & Design Engineering', 'ui-design-engineering', 'design',
   'Component kits, taste skills and AI prototyping tools for building clean React interfaces.');

insert into collection_items (collection_id, target_type, target_id, sort_order)
select c.id, 'tool', t.id, m.sort_order
from (values
  ('solo-saas-launch-stack', 'claude', 10),
  ('solo-saas-launch-stack', 'atoms', 20),
  ('solo-saas-launch-stack', 'resend', 30),
  ('solo-saas-launch-stack', 'product-launch-video', 40),
  ('solo-saas-launch-stack', 'supabase', 50),
  ('solo-saas-launch-stack', 'vercel', 60),
  ('terminal-coding-agents', 'claude', 10),
  ('terminal-coding-agents', 'claude-code', 20),
  ('terminal-coding-agents', 'aider', 30),
  ('terminal-coding-agents', 'github-mcp-server', 40),
  ('terminal-coding-agents', 'codex', 50),
  ('terminal-coding-agents', 'opencode', 60),
  ('terminal-coding-agents', 'gemini-cli', 70),
  ('marketing-growth-stack', 'xpage', 10),
  ('marketing-growth-stack', 'product-launch-video', 20),
  ('marketing-growth-stack', 'digup-ai', 30),
  ('marketing-growth-stack', 'llms-txt', 40),
  ('marketing-growth-stack', 'framer', 50),
  ('marketing-growth-stack', 'relume', 60),
  ('marketing-growth-stack', 'copywriting', 70),
  ('marketing-growth-stack', 'page-cro', 80),
  ('marketing-growth-stack', 'seo-audit', 90),
  ('marketing-growth-stack', 'seo-local', 100),
  ('marketing-growth-stack', 'higgsfield', 110),
  ('marketing-growth-stack', 'canvas-design', 120),
  ('marketing-growth-stack', 'resend', 130),
  ('open-source-indie-kit', 'internal-comms', 10),
  ('open-source-indie-kit', 'product-launch-video', 20),
  ('open-source-indie-kit', 'opencode', 30),
  ('open-source-indie-kit', 'aider', 40),
  ('open-source-indie-kit', 'cline', 50),
  ('open-source-indie-kit', 'shadcn-ui', 60),
  ('open-source-indie-kit', 'create-t3-app', 70),
  ('open-source-indie-kit', 'typesense', 80),
  ('mcp-context-powerups', 'claude', 10),
  ('mcp-context-powerups', 'firecrawl-mcp', 20),
  ('mcp-context-powerups', 'supabase-mcp-server', 30),
  ('mcp-context-powerups', 'playwright-mcp', 40),
  ('mcp-context-powerups', 'github-mcp-server', 50),
  ('mcp-context-powerups', 'linear-mcp', 60),
  ('mcp-context-powerups', 'notion-mcp', 70),
  ('mcp-context-powerups', 'netlify-mcp', 80),
  ('mcp-context-powerups', 'vercel-mcp', 90),
  ('visual-launch-studio', 'higgsfield', 10),
  ('visual-launch-studio', 'digup-ai', 20),
  ('visual-launch-studio', 'product-launch-video', 30),
  ('visual-launch-studio', 'hyperframes-slideshow', 40),
  ('visual-launch-studio', 'canvas-design', 50),
  ('visual-launch-studio', 'unicorn-studio', 60),
  ('ui-design-engineering', 'claude', 10),
  ('ui-design-engineering', 'shadcn-ui', 20),
  ('ui-design-engineering', 'nextjs', 30),
  ('ui-design-engineering', 'taste-skill', 40),
  ('ui-design-engineering', 'v0', 50)
) as m(collection_slug, tool_slug, sort_order)
join collections c on c.slug = m.collection_slug
join tools       t on t.slug = m.tool_slug;

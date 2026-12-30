-- Help page 'What the tool categories mean': covers every category with examples,
-- where to look first, and why one name can have several listings.
-- Every block kind used here is already in the live code. Slug and title are
-- unchanged.

update content set
  body = 'The directory groups tools by what they are, not what you might use them for. Here is what each category means, with examples, and how to pick the right one when you are not sure where to look.',
  blocks = '[
    {"kind": "heading", "level": 2, "title": "How the categories work"},
    {"kind": "text", "body": "Each tool sits in one category, based on what kind of thing it is. What you might use it for is covered by tags instead, and a tool can have several of those.\n\nSo if you know the kind of tool you want, start with a category. If you only know the job, such as building a front end or storing data, start with a tag."},
    {"kind": "heading", "level": 2, "title": "If you are starting out"},
    {"kind": "text", "body": "You can ignore most of the list for now. Pick the line that sounds like you."},
    {"kind": "list", "items": [{"body": "\"I have an idea and I do not want to touch code.\" Look in App Builders."}, {"body": "\"I want to ask questions and plan before I build.\" Look in Chats."}, {"body": "\"I want to see and edit the code, with help.\" Look in IDEs."}, {"body": "\"I have built something and want other people to see it.\" Look in Hosting."}]},
    {"kind": "heading", "level": 2, "title": "AI you talk to"},
    {"kind": "list", "items": [{"body": "Models are the AI itself, such as Claude, GPT and Gemini. You rarely open a model directly. You choose one inside another tool."}, {"body": "Chats are the apps you talk to a model in, usually in a browser. ChatGPT and Claude.ai are both here."}, {"body": "Desktop Apps are AI you install. They can work with files on your computer, so check what you are letting them open. Claude for desktop is one."}]},
    {"kind": "heading", "level": 2, "title": "Tools you build with"},
    {"kind": "list", "items": [{"body": "App Builders turn a description in plain English into a working app. Lovable and Replit are here."}, {"body": "IDEs are code editors. You see the files, and most of the ones we list have AI built in. Visual Studio Code is a common first choice."}, {"body": "Terminals are the windows you type commands into, such as Warp or Git Bash."}, {"body": "CLIs are AI coding assistants that run inside a terminal, such as Claude Code and Codex. The terminal is the window. The CLI is what you run in it."}, {"body": "Agents take a task and work through the steps with less input from you. Devin is one. You will also find kits here for building agents of your own."}]},
    {"kind": "heading", "level": 2, "title": "Add-ons for a tool you already use"},
    {"kind": "text", "body": "These are easy to mix up, because all of them give an AI tool something extra."},
    {"kind": "list", "items": [{"body": "Skills are written instructions. They teach your tool a way of doing something, such as reviewing a design."}, {"body": "MCP Servers are connections. They let your tool reach something outside itself, such as a browser or a database."}, {"body": "Plugins are extensions you install into an editor or an AI tool. GitHub Copilot is here."}]},
    {"kind": "callout", "tone": "tip", "body": "If your tool does not know how to do something, look for a skill. If it cannot reach something, look for an MCP server."},
    {"kind": "heading", "level": 2, "title": "Things to start from"},
    {"kind": "list", "items": [{"body": "Frameworks are the foundation an app is built on, such as Next.js."}, {"body": "Templates are starter code you copy and change, so you do not begin with an empty folder."}, {"body": "Workflows join apps and steps together so a job runs by itself. n8n and Zapier are here."}]},
    {"kind": "heading", "level": 2, "title": "Putting it online, and everything else"},
    {"kind": "list", "items": [{"body": "Hosting gives your project a link other people can open. Netlify and Vercel are here."}, {"body": "Tools do one job in a build, such as Supabase for your database and sign-in."}, {"body": "Utilities are smaller extras, such as places to find skills or prompts."}]},
    {"kind": "heading", "level": 2, "title": "Why one name can appear more than once"},
    {"kind": "text", "body": "Some companies make several products under one name, and each product gets its own listing. Claude is the clearest example:"},
    {"kind": "list", "items": [{"body": "Claude in Models is the AI."}, {"body": "Claude.ai in Chats is where you talk to it in a browser."}, {"body": "Claude for desktop in Desktop Apps is the version you install."}, {"body": "Claude Code in CLIs is the one that edits your project from a terminal."}]},
    {"kind": "text", "body": "When a guide says \"use Claude\", check which of these it means before you sign up or install anything."},
    {"kind": "heading", "level": 2, "title": "When you cannot find something"},
    {"kind": "list", "items": [{"body": "Search for it by name. We may have put it in a different category from the one you expected."}, {"body": "If you do not have a name, use a tag for the job you want done."}, {"body": "If the list is too long, use the pricing filter to narrow it by cost."}]},
    {"kind": "text", "body": "Some tools could fit in two places. Replit, for example, lets you edit code as well as describe an app. Treat the category as a starting point, and read the tool''s own page before you decide."},
    {"kind": "heading", "level": 2, "title": "Read next"},
    {"kind": "links", "links": [{"label": "Browse all tools", "href": "/tools"}, {"label": "Choosing your first AI coding setup", "href": "/learn/choosing-your-first-setup"}, {"label": "Skills: teaching your tool your way of working", "href": "/learn/skills-explained"}, {"label": "MCP servers: giving your AI tool hands", "href": "/learn/mcp-servers-explained"}, {"label": "Coding CLIs: the terminal as the interface", "href": "/learn/coding-clis-explained"}]}
  ]'::jsonb,
  updated_at = now()
where slug = 'help-tool-categories';

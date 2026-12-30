-- First-hand write-ups for three tool pages: Claude Code, Supabase and Grok Build
-- (formerly Cursor). Each passes the 150 words in lib/thin-tools.ts, so the page
-- can be indexed again. Prices checked on each maker's own pages on 29 December 2026.
-- Data only, so it is safe to apply before the next release. seed.sql holds the same text.

update tools set
  description = 'Claude Code is Anthropic''s coding agent. You describe a job in plain language, and it reads your project, plans the change, edits the files and runs the commands to check its work. It started in the terminal and now also runs in VS Code and JetBrains editors, a desktop app, and the browser. The same project instructions and settings follow you between them.

It suits people who already have a project, or are happy to start one in a folder on their own computer. Tasks that touch several files are where it earns its place: adding a feature, tracing a bug, writing tests, or tidying code you inherited. If you have never opened a terminal, start with the desktop app. If you want a finished app without seeing any code, an app builder such as Lovable is a gentler first step.

There is no free plan for it. Pro costs $20 a month, or $200 for a year paid up front, and Max and Ultra cost $100 and $200 a month for more use. Every plan shares two limits, one that resets every five hours and one that resets weekly, although Ultra drops the five-hour one for verified accounts. Long sessions and large files use them up faster. You can also pay per token through the API. Anthropic says companies average about $13 per developer on each active day, so a subscription is the more predictable choice for one person.

We built Viberation with it, along with other projects. It has been strongest on big changes that touch many files, and on finding and fixing bugs. We use the Pro plan and we do hit its limits, so expect some waiting if you build most days.

Three habits make a real difference. Write a short CLAUDE.md file with your project''s rules, so you stop repeating yourself. Ask for a plan before a big change. Clear the conversation between unrelated jobs, because old context costs usage and muddies the next answer.

The main thing to watch is trust. It runs real commands on your real files, so keep the project in Git, read what it wants to run, and review the changes before you ship them. It also only uses Claude models. If you want to switch between companies'' models, or run one locally, look at OpenCode or Aider instead.',
  updated_at = now()
where slug = 'claude-code';

update tools set
  description = 'Supabase gives an app the parts that sit behind the screen: a database, user logins, file storage, live updates and small server functions. Underneath is ordinary Postgres, one of the most widely used databases, so what you learn carries over and your data can move elsewhere later.

It suits anyone building an app that needs to remember things or let people sign in. AI coding tools know it well and some app builders connect to it directly, which makes it a common choice for the first real backend. If your site is only pages of text, you don''t need it yet.

The free plan covers two active projects, each with a 500 MB database, plus 50,000 monthly users and 1 GB of files. That is enough to learn on and to launch something small. There are two catches. A free project is paused after a week without activity, and free projects have no backups. Don''t keep anything you can''t afford to lose on it.

Viberation runs on Supabase, on the free plan for now, and we plan to upgrade as the site grows. Day to day it mostly just works. Claude does much of the database work for us, and the dashboard is easy enough to check or change things by hand.

Pro starts at $25 a month. It stops the pausing, keeps daily backups for seven days and raises the limits. The price includes $10 of computing credit, which covers one small project. A second small project adds about $10, so two come to roughly $35 a month. A spend cap is on by default, which protects you from a surprise bill.

The part to get right is row level security, and it is the one that has caught us out. Your app talks to the database directly from the browser, so the database itself has to decide who can see each row. A table exposed without those rules can be read, and even changed, by people who should never see it. Turn it on for every table, then write a rule for each kind of access. When an AI tool creates a table for you, check this first, and test it by signing in as a second user and trying to open the first user''s data.

Choose Firebase instead if you are building around Google''s services or prefer storing documents to tables. Choose Supabase if you want SQL, open source code and a clear way out.',
  updated_at = now()
where slug = 'supabase';

update tools set
  description = 'Cursor is the AI code editor that many people tried first. It has since been renamed Grok Build, and its website and docs now live on grok.com, although the app still downloads as Cursor. It is built on VS Code, so the layout will feel familiar and there is a guide for moving your setup across.

It suits people who want to stay in an editor and see every change as it happens. You can ask about your code, have an agent plan and build a change across several files, then get the edits reviewed line by line. There is also a terminal version for people who prefer that. If you have never looked at code, an app builder is an easier start.

The free plan gives you a limited number of chat and agent requests, enough to see if you like it. Plus is $8 a month, Premium is $30, Super is $100 and Ultra is $200. Paid plans share one weekly allowance, and the higher plans mostly buy a bigger one: Premium gives four times what Plus does. When it runs out you can wait for the weekly reset, add prepaid credit or upgrade.

Check which models you want before you pay, because this is what changed most. The allowance covers Grok and Composer models only. Claude, GPT and Gemini need Premium or above, and are then charged separately at their normal API prices. Plus also leaves out cloud agents, automated code review and using your own API key. For someone who came to Cursor to use Claude, $8 a month will not do that.

If you already had a Cursor subscription, older plans such as Pro, Pro+ and Ultra carry on for existing customers with their own usage rules. Compare what you have with the new plans before switching, since the two work differently.

We used Cursor before the rename and have since moved on, but we would still recommend it to a beginner. We haven''t compared Grok and Composer with Claude on our own work. Pick it if you like working in an editor and are happy with Grok''s models. If you mainly want Claude, going straight to Claude Code is simpler. If you want to choose any model with your own key, look at an open source tool such as OpenCode.',
  updated_at = now()
where slug = 'cursor';

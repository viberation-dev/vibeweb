# Viberation — Repo Conventions for Claude Code

This file is for any Claude Code session working in this repo. Read it before touching code. Full rationale lives in Notion Bible §34 — this is the operational summary.

## Code structure

Next.js/React is component + hook based, not class-based — these are OOP principles translated, not class hierarchies forced onto the framework.

- **Never call `supabase.from(...)` directly from a component.** Every table gets typed query functions in `lib/queries/[table].ts` (e.g. `lib/queries/tools.ts`, `lib/queries/bookmarks.ts`). This is the encapsulation layer — if the schema changes, you change one file, not every component that touched that table.
- **Folder structure:**
  - `components/ui/` — shadcn primitives. **May carry brand styling; must not carry product knowledge.** See below.
  - `components/features/[domain]/` — composed components (e.g. `ResourceCard`, `WalkthroughStepper`). One reusable card component across tools/learning/collections, not one per content type.
  - `lib/queries/` — the query layer described above
  - `lib/integrations/` — third-party service adapters (see below)
  - `types/` — generated Supabase types + hand-written domain types
- **Adapter pattern for third-party services:** every external service (Supabase Auth OAuth, Resend, the eventual `tsvector → Typesense` search swap) lives behind one typed module in `lib/integrations/[service].ts`. Swapping a provider later should touch one file, not every call site.

## Routing / account IA

Account routes live under **`/account`** as a tab shell: `/account` (Overview) · `/account/bookmarks` · `/account/history` · `/account/settings`. Each tab is a real nested route under `app/account/layout.tsx`, not client-side tab state — deep links, back/forward and server-rendered queries all keep working.

This reverses the 2026-08-27 flat-route decision. Ali confirmed the tabbed IA on 2026-08-31 (Bible §14 Decision Log) and it shipped in VIB-69. `/profile`, `/bookmarks` and `/history` remain as permanent redirects into the shell — don't delete them, they are in browser histories and old `?redirectTo=` links.

Middleware gates the whole subtree with a single `/account` prefix, and every page under it still re-checks the session itself. A layout is not a gate.

## Staff roles

`app_role` is member | admin | super_admin (`lib/app-role.ts`). Both staff roles pass `is_staff()`, so both can open `/admin` and edit content, media, tools, testimonials, comments and comparisons.

Super admin only, decided 2026-12-15 (PRs #258-#262):
- **Site settings** (`/admin/settings`, ad slots included): `requireSuperAdmin()` in the app, and `is_super_admin()` in the `site_settings_write` and `design_token_history_insert` RLS policies.
- **The `/admin` landing** after sign-in (`landingPath()`), when no `redirectTo` was given.
- **The admin nav**: the tab bar on admin pages and the sidebar's Admin group.
- Changing anyone's `app_role` (`set_app_role` RPC) and seeing the roadmap items in the sidebar, as before.

Both staff roles get the header role badge ("Super Admin" / "Admin") and the Staff dashboard link in the avatar menu. A new super-admin-only feature needs the RLS check as well as the app check: the app gate alone is not a boundary.

## components/ui — styling yes, domain no

The old rule said "shadcn primitives, **unmodified**". PR #37 modified four of them anyway — button heights, hover as a colour swap rather than an opacity change, a new `outbound` variant, card radius, input height — because those requirements are not expressible as CSS tokens alone. The rule and the code disagreed, which is worse than either.

Resolved 2026-09-03 (VIB-74): **`components/ui/` may be restyled to the design system, but must know nothing about this product.** A primitive can gain a variant, a size or a token; it must not know what a `role_level` is, what a tool is, or how this app labels anything.

The test is whether the file would still make sense in a different product. `Button` with an `outbound` variant would. `DifficultyBadge` would not — it knows the `role_level` enum and that `expert` displays as "Advanced" — so it moved to `components/features/resource/`.

Consequence worth knowing: `npx shadcn add` will conflict on the restyled files. That is the accepted cost of a themed design system; re-apply the brand changes rather than taking the stock version.

## Icons

**Tabler (`@tabler/icons-react`), not Lucide.** `viberation-mockups_3.html` is drawn with the Tabler webfont, so the mockups and the app now use the same set — `ti-robot` is `IconRobot`, `ti-stack-2` is `IconStack2`, and so on, one for one.

Lucide was the shadcn default and shipped here first; it was removed on 2026-09-02 when the mismatch surfaced, so the repo has one icon set rather than two. Neither the handoff nor §31 had named a set, which is how they drifted apart in the first place — this note is the decision.

## Security

- **RLS is the actual security boundary**, not the API layer — it's already built into migrations 02/03/05. Don't add app-code checks as a substitute for RLS; add them as defense in depth if you want, but RLS is what actually protects the data.
- **A new table reaches the app only if the migration grants it.** Since migration 20 (VIB-60) `public` no longer hands `anon` and `authenticated` privileges on newly created tables automatically, so a `create table` alone produces a table the Data API cannot see. Grant what the table's RLS policies assume — `select` to `anon, authenticated` for public-read, writes to `authenticated` only, nothing to `anon` for owner-scoped data — in the same migration. The symptom of forgetting is `42501 permission denied`, not a security hole.
- Never expose the Supabase service-role key client-side.
- Validate all form/API input with `zod` — server-side validation is the security control; client-side is UX only.
- Secrets live in Netlify env vars (Project configuration → Environment variables). Never commit `.env` or hardcode a key.

## Hosting

The site runs on **Netlify** (Personal plan since 2026-12-28), moved from Vercel on 2026-11-27 after Vercel suspended the project for going over the Hobby CPU limit. `www.viberation.dev` is the primary domain and `viberation.dev` redirects to it. DNS stays at Porkbun.

- Netlify detects Next.js on its own. **Merging to `main` does not go live.** A production deploy costs 15 credits (Personal plan: 1,000 a month), so `netlify.toml` skips every production build the build hook did not start, and `.github/workflows/release.yml` calls the hook every **Monday 06:00 UTC** (11:00 Ali's time) when something that ships changed since the `production` tag and CI passed on `main`. Changes under `docs/`, `supabase/`, `.github/` and root `*.md` files never trigger a release. To release now, run the Release workflow by hand (`gh workflow run release.yml`): that costs 15 credits, so only when Ali asks. Deploy previews are unaffected. The hook URL is the `NETLIFY_BUILD_HOOK` repository secret; Netlify's own "Trigger deploy" button is skipped by the ignore rule.
- Migrations are applied to the live database by hand, but the code that needs them ships on Monday. A migration that would break the code currently live waits for the release; one the live code tolerates can go in at merge.
- **After applying a migration through the Supabase MCP, correct its version straight away.** `apply_migration` records the time it ran, not the version in the filename, so the live history drifts from `supabase/migrations/`: 65 files had by 2026-12-26, when the history was corrected to match. Run `update supabase_migrations.schema_migrations set version = '<version in the filename>' where name = '<name>' and version = '<version it recorded>';`, and check that it changed one row. If you applied the SQL another way, insert the missing row. Never run `supabase db push` while a file is deliberately waiting for a release: it applies every file the history does not list.
- The two daily crons are Netlify scheduled functions in `netlify/functions/` (09:00 and 09:30 UTC). They call the `/api/cron/*` routes with the `CRON_SECRET` bearer header. `CRON_SECRET` in Netlify must match the `welcome_cron` row in `private.app_secrets`; if you rotate one, upsert the other (see the welcome_emails migration), or both crons return 500.
- `DEPLOY_ENV` is `production` on the live site and `preview` everywhere else. It decides indexing (`app/robots.ts`) and newsletter behaviour, so keep it set per deploy context.
- `hosting-backup/` holds the old Vercel and Cloudflare configs. Nothing in it runs. Its README says how to switch back.
- The full story (why Vercel suspended us, why Cloudflare Workers and Oracle were ruled out, the free-tier limits each host has, and what to update on a host move) is the **Hosting history** page in the Notion Bible. Read it before changing hosts or deploy setup.

## GitHub workflow

- Trunk-based: `main` is protected, one short-lived branch per Linear issue.
- PR and commit titles reference the Linear issue ID (e.g. `feat(tools): add category filter [VIB-23]`).
- Every PR gets a Netlify deploy preview automatically at `deploy-preview-<PR number>--viberation.netlify.app` — always open a PR, even for a small change, since that preview link is how Ali reviews your work. Previews are private to the Netlify team, so you need to be signed in to Netlify to open one. Supabase allows them as login redirect URLs, so signing in on a preview works.
- Lint + typecheck + tests + build run in CI on every PR (the `verify` check). A second check, `fresh-database`, applies every migration and then both seed files to an empty database. Both are required to merge.
- **A migration must not depend on rows that only `seed.sql` creates.** Seeds run after all migrations, so on a fresh database those rows don't exist yet, even though they do on the live one. If a migration edits or checks such a row, skip that part only when the row is missing, and still raise when it exists but isn't what you expected. `20261222090000_walkthrough_step_icon_output.sql` is an example.
- **Squash is the only merge method.** Merge commits and rebase merges are switched off on the repository (2026-09-25), so a branch lands as one commit whose message is the PR title — which is why the Linear ID belongs in that title. Head branches delete themselves on merge, and auto-merge is available: arm it and the PR lands by itself once CI is green. Arm it only when Ali asks.
- **Before any merge, tell Ali what it will do.** In a few lines: whether it ships and when (the next Monday release, or never, for docs-only), what it costs in Netlify credits and the balance left if you can see it (Usage & billing), any migration to apply and when, and anything else it sets off (crons, emails, auto-merge). Do this even when he asked for the merge, and for every PR in a batch. If the merge spends credits now or changes the live database, wait for his go-ahead after telling him. On 2026-12-14 two AdSense merges spent 30 of the last 46 credits before a reset, with no warning.

## Working across sessions

- **One Linear issue = one branch = one active session on those files.** Don't run two sessions against the same files concurrently.
- Pull current `main` and re-check the Notion Bible before starting a slice — don't assume a previous session's summary is still accurate. This exact failure mode (working from a stale or fabricated version of something instead of the real current state) has already happened twice in this project's planning docs and been caught and fixed. Don't let it happen in the codebase.
- Open a PR as a real checkpoint, not a formality, even when self-reviewing.

## Explicitly out of scope — do not build

- **No plugin/add-on code-execution system.** No sandboxing, no third-party code running inside the app, no plugin marketplace hooks. That's a v2.0 concept requiring its own dedicated security design pass — don't half-build it into the MVP schema or app.
- Third-party *API* integration (not code execution) is in scope — that's what `lib/integrations/` is for.
- Nothing from Phase 1.5 or v2.0 (see Bible §28) — MVP scope only, even if a feature looks easy to add now.

## Walkthroughs

**Read `docs/walkthrough-rules.md` before writing or editing a walkthrough.** It holds the rules Ali's review feedback has established: every blank in a prompt has a tip and example answers, every prompt can be opened as a filled-in example, and so on.

When Ali gives feedback on one walkthrough, turn it into a general rule in that file and apply it to every published walkthrough in the same change. Fixing only the walkthrough he was looking at is the failure this section exists to prevent.

## Talking to Ali

Keep answers short and plain. Report what changed and what it means in a few lines — no walkthroughs, no design notes, no reasoning tours unless Ali asks for them or a decision genuinely needs explaining (a real trade-off, a risk, or something that changes what he'd choose). Technical terms are fine where they're the actual name of a thing; explain them when they carry the point. When more depth would help, offer it in one line rather than delivering it unasked. This holds until Ali says otherwise.

## Thin tool pages

Tool and skill pages whose `description` is under 150 words are noindexed, left out of `sitemap.xml` and carry no ads (`lib/thin-tools.ts`), after AdSense rejected the site for "Low value content" on 2026-12-29. Writing a proper description (aim for 300 original words) brings a page back by itself. Never quote more than a short excerpt of someone else's SKILL.md.

## Documentation

No separate docs system — migration 03's `content` table already covers it:
- `content.type = help_article | role_guide`, `content.audience = enduser | author | admin | seller`
- Visitor-facing and member-facing help → rows in `content`, surfaced at **`/docs`** (VIB-104)
- Internal engineering docs (README, this file, architecture notes) → repo + Notion Bible, **not** `content` rows

"No separate docs system" still holds and means what it always meant: no second store, no Nextra/Mintlify, no second editor. `/docs` is a *view* over `content`, the same way `/blog` is — §28 calls it the "Docs/Help IA section, distinct from Learn (which teaches vibe-coding, not the platform)". Before VIB-104 that help surfaced through the Learn hub; it now has its own route, and `lib/learn.ts` still excludes `role_guide` from the Learn indexes for the same reason as before.

The three utility-bar routes and where their content lives:
- `/blog` — `content` rows of type `announcement`, newest first, with their own detail route at `/blog/[slug]`. Announcements are product news and are deliberately **out of** `LEARN_TYPES`, the way `role_guide` is (VIB-106). Still the same table: one store, several surfaces. Written at `/admin/announcements`, which shares its list and editor with Learn content; the post's type (release note, blog post, changelog, community) is `content.announcement_kind`.
- `/docs` — `content` rows of type `help_article | role_guide`, grouped by audience.
- `/changelog` — a repo constant in `lib/changelog.ts`, **not** the database. A changelog entry is written by whoever ships the change, in the PR that causes it. Add the entry in the same PR as the change.

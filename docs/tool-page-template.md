# Tool page template

Every tool uses one page, `app/(site)/tools/[slug]/page.tsx`. Nothing is laid
out per tool: fill in the row in `/admin/tools` and each part appears when its
data exists. An empty field drops its part; it never prints a dash or a guess.

| Part of the page | Where it comes from |
|---|---|
| Heading and intro | Name, tagline, description |
| Chips | "Made by" key fact, pricing tier, model count or category |
| Four glance cards | Model families: live OpenRouter numbers. Others: pricing, best for, platform, free tier |
| Pick a Model tab | OpenRouter family, plus the featured model (the "Flagship Pick") |
| Line on a model card | "Model best-for lines", else a default for its price tier |
| Key info | Pricing, platform and best for, then the key facts in order |
| Apps & Integrations tab | Tool links: official, runs in, pairs with |
| Starter Prompts tab | Prompts linked to the tool |
| Guides & Alternatives tab | Walkthroughs, comparisons, same-category tools, Learn articles sharing a tag |

- A key fact longer than 32 characters reads as a sentence, and stacks under
  its label on phones.
- On phones the model inspector sits between the task picker and the model
  list. From `lg` it is the sticky right column.
- The hero picture is shared by every tool (`public/images/tool-hero.webp`); the
  tool's own logo sits on it, or its category icon when it has none.

## Skills

A row in the `skills` category uses the same URL with its own layout,
`components/features/skills/SkillDetail.tsx`:

| Part of the page | Where it comes from |
|---|---|
| Install card | The skills.sh source, and the agents not ruled out in "Works in" |
| Version, permissions, SKILL.md | The skill's own file: skills.sh, else its GitHub repository |
| Independent security checks | skills.sh audits |
| Where it comes from | GitHub, plus the latest audit date |
| Everything below | Key info, tool links, prompts and guides, as on any tool |

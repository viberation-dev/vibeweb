# Guide template

Every Learn page uses one template. Its content is a list of blocks in
`content.blocks`; the page, the "On this page" list and the "Included in this
guide" card are all built from them. The schemas, with every field explained,
are in `lib/validation/blocks.ts`. `mcp-server-trust` uses most of them.

| To get | Use |
|---|---|
| Hero picture | `figure` as the first block |
| Section, and its line in "On this page" | `heading`, with `nav` for a shorter name and `description` for the line under it |
| Side-by-side points | `cards`; `highlight` tints one |
| Ticked points | `list` |
| Note, tip or warning | `callout`; the first paragraph is the point, the rest is smaller |
| Command with its result | `code` with `title` and `expected` |
| One command, two versions | `code_choices` |
| Diagram with named parts and full-size view | `figure` with `legend` and `title` |
| Screencast with chapters and transcript | `video` (needs a real recording) |
| Tick boxes, risk level, matching prompts | `audit` |
| Related guides | `links` as the last block; without one, the newest from the same pillar |

- Wrap commands and flags in backticks. That is the only markup text gets.
- Pictures go in `public/images/learn/` as 1376 x 768 WebP.
- **A new block kind ships before the content that uses it.** Live code that
  does not know a kind drops the whole guide to its summary, so apply the
  content migration after the Monday release, not at merge.

A video block:

```json
{
  "kind": "video",
  "src": "/video/playwright-isolated.mp4",
  "poster": "/images/learn/playwright-isolated.webp",
  "alt": "Terminal recording of a sandboxed Playwright MCP install",
  "duration": 90,
  "captions": "/video/playwright-isolated.vtt",
  "chapters": [{ "start": 0, "title": "Overview" }, { "start": 28, "title": "--isolated flag" }],
  "transcript": [{ "start": 0, "body": "By default, browser servers inherit your profile." }]
}
```

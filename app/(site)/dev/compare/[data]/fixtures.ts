import type { compareMatrix } from "@/lib/compare";
import type { Tool } from "@/lib/queries/tools";

/*
 * Data for the comparison workbench's stress page. Names, taglines and facts
 * have no length limit in the schema or the admin form, so the worst case is
 * long but believable. Rows are what the live query returns, cut to what the
 * page reads.
 */
export type CompareFixture = Pick<
  Tool,
  "id" | "slug" | "name" | "tagline" | "outbound_url"
> &
  Parameters<typeof compareMatrix>[0][number];

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const fact = (label: string, value: string) => ({ label, value });

const demo: CompareFixture[] = [
  {
    id: id(1), slug: "cursor", name: "Cursor", tagline: "An AI-first fork of VS Code.",
    outbound_url: "https://example.com", category: "ides", pricing_tier: "Freemium",
    platform: ["macos", "windows", "linux"], best_for: "beginner", tag_slugs: [], stars: null,
    key_facts: [fact("Paid plans from", "$20 a month"), fact("Local models", "No")],
  },
  {
    id: id(2), slug: "cline", name: "Cline", tagline: "An open-source coding agent.",
    outbound_url: "https://example.com", category: "plugins", pricing_tier: "Open source",
    platform: ["macos", "windows", "linux"], best_for: "intermediate", tag_slugs: ["open-source"], stars: "72.3K",
    key_facts: [fact("Paid plans from", "Free, pay per token"), fact("Local models", "Yes")],
  },
];

const worst: CompareFixture[] = [
  {
    id: id(1), slug: "github-copilot",
    name: "Microsoft Azure AI Foundry Agent Service for Visual Studio Code",
    tagline: null,
    outbound_url: "https://example.com", category: "plugins", pricing_tier: "Freemium",
    platform: ["macos", "windows", "linux", "web", "ios", "android"], best_for: "expert",
    tag_slugs: [], stars: null,
    key_facts: [
      fact("Paid plans from", "$1,250.00 a seat a month, billed yearly, 25-seat minimum"),
      fact("Install", "code --install-extension ms-windows-ai-studio.windows-ai-studio"),
      fact("Where your data goes when training is switched off", "Your own Azure region"),
    ],
  },
  {
    // A real shape: MCP servers are often listed under their package name.
    id: id(2), slug: "sequential-thinking",
    name: "@modelcontextprotocol/server_sequential_thinking_extended",
    tagline:
      "Reads one file, first match wins: .rules, .cursorrules, .windsurfrules, .clinerules, .github/copilot-instructions.md, AGENT.md, then AGENTS.md",
    outbound_url: "https://example.com", category: "mcp_servers", pricing_tier: "Open source",
    platform: ["macos"], best_for: null, tag_slugs: ["open-source"], stars: "1,284.6K",
    key_facts: [
      fact("Add it with", "https://mcp.example.com/v2/workspaces/9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f/mcp"),
      fact("Paid plans", "Hobby | Pro | Team"),
      fact("Benachrichtigungseinstellungen", "Yes"),
    ],
  },
  {
    // Everything optional is missing.
    id: id(3), slug: "bb-unknown", name: "bb", tagline: null, outbound_url: "",
    category: "ides", pricing_tier: null, platform: [], best_for: null, tag_slugs: [], stars: null, key_facts: [],
  },
  {
    id: id(4), slug: "tro-ly", name: "Trợ lý Lập trình Đặng Thị Ngọc Hân",
    tagline: "Hỗ trợ <b>viết mã</b> &amp; gỡ lỗi.",
    outbound_url: "https://example.com", category: "desktop_apps", pricing_tier: "Paid",
    platform: ["windows"], best_for: "beginner", tag_slugs: [], stars: null,
    key_facts: [
      fact("Models", "Claude Opus, Claude Sonnet, GPT, Gemini Pro, Gemini Flash, Grok, DeepSeek, Qwen, Kimi, GLM, Llama, Mistral and any OpenAI-compatible endpoint"),
      fact("Local models", "yes"),
      fact("Free | Pro limits", "50 | 500 a day"),
    ],
  },
];

/** Two tools with nothing filled in: one row, and it agrees. */
const bare: CompareFixture[] = [
  { ...worst[2], id: id(1), slug: "bare-a", name: "J" },
  { ...worst[2], id: id(2), slug: "bare-b", name: "J" },
];

export const FIXTURES = { demo, worst, bare };

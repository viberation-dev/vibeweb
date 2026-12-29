/*
 * Reading a SKILL.md: its frontmatter, what it may do, and a safe outline of
 * its body for the skill page.
 *
 * Pure and alias-free so it runs under plain `node --test`, like
 * lib/skill-facts.ts. The input is third-party text, so everything here
 * returns plain strings: the page renders them as text nodes, never as HTML,
 * and links in the file are reduced to their words.
 */

export type SkillFrontmatter = {
  name: string | null;
  version: string | null;
  license: string | null;
  compatibility: string | null;
  /** Null when the file does not say. An empty list means it says "none". */
  allowedTools: string[] | null;
};

const unquote = (value: string) => value.trim().replace(/^(["'])([\s\S]*)\1$/, "$2").trim();

/** Drops a YAML comment. A `#` inside quotes, or with no space before it, is part of the value. */
const stripComment = (value: string) =>
  value.replace(/^("[^"]*"|'[^']*'|\[[^\]]*\])\s+#.*$/, "$1").replace(/^(?!["'[])(.*?)(?:^|\s)#.*$/, "$1");

/**
 * True when the text stops before its frontmatter closes, as a preview can.
 * Every field then reads as unknown, which must not be shown as "asks for nothing".
 */
export function isFrontmatterCut(text: string): boolean {
  return /^\uFEFF?---[ \t]*(?:\r?\n|$)/.test(text) && !splitSkillMd(text).frontmatter;
}

/** Splits the leading `---` block from the body. Frontmatter is "" when there is none. */
export function splitSkillMd(text: string): { frontmatter: string; body: string } {
  const match = text.replace(/^\uFEFF/, "").match(/^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
  return match
    ? { frontmatter: match[1], body: text.replace(/^\uFEFF/, "").slice(match[0].length) }
    : { frontmatter: "", body: text };
}

/**
 * `Read, Bash(git diff *), Grep`, `Read Edit Bash(npm run:*)` or
 * `[Read, Grep]` as a list. Commas and spaces inside brackets belong to the
 * pattern, so they do not split it.
 */
export function splitTools(value: string): string[] {
  const tools: string[] = [];
  let current = "";
  let depth = 0;
  for (const char of unquote(value).replace(/^\[([\s\S]*)\]$/, "$1")) {
    if (char === "(") depth += 1;
    if (char === ")") depth = Math.max(0, depth - 1);
    if (depth === 0 && /[\s,]/.test(char)) {
      if (current) tools.push(unquote(current));
      current = "";
    } else {
      current += char;
    }
  }
  if (current) tools.push(unquote(current));
  return tools.filter(Boolean);
}

/**
 * The handful of fields the page shows. Not a YAML parser: it reads top-level
 * keys, one level of nesting under `metadata`, block lists and folded text,
 * which is every shape the listed skills use. Anything else reads as unknown.
 */
export function parseSkillFrontmatter(text: string): SkillFrontmatter {
  const fields = new Map<string, string>();
  const lists = new Map<string, string[]>();
  let parent = "";
  // In `>` and `|` text a # is just a character, not a comment.
  let literal = false;
  for (const line of splitSkillMd(text).frontmatter.split(/\r?\n/)) {
    const top = line.match(/^([A-Za-z][\w-]*):(?:\s+(.*))?$/);
    if (top) {
      parent = top[1].toLowerCase();
      const value = stripComment((top[2] ?? "").trim()).trim();
      literal = /^[>|][+-]?$/.test(value);
      if (value && !literal) fields.set(parent, value);
      continue;
    }
    const text = literal ? line : line.replace(/\S.*$/, stripComment);
    const item = text.match(/^\s*-\s+(.+)$/);
    if (item && !fields.has(parent)) {
      lists.set(parent, [...(lists.get(parent) ?? []), unquote(stripComment(item[1]))]);
      continue;
    }
    const nested = parent === "metadata" ? text.match(/^\s+([A-Za-z][\w-]*):\s+(.+)$/) : null;
    if (nested) {
      fields.set(`metadata.${nested[1].toLowerCase()}`, stripComment(nested[2]));
    } else if (/^\s+\S/.test(text) && parent) {
      fields.set(parent, `${fields.get(parent) ?? ""} ${text.trim()}`.trim());
    }
  }

  const get = (key: string) => {
    const value = fields.get(key);
    return value ? unquote(value) || null : null;
  };
  const tools = fields.get("allowed-tools");
  return {
    name: get("name"),
    version: get("version") ?? get("metadata.version"),
    license: get("license"),
    compatibility: get("compatibility"),
    allowedTools: tools !== undefined ? splitTools(tools) : (lists.get("allowed-tools") ?? null),
  };
}

// ---------------------------------------------------------------------------
// What it can do

export type AccessKind = "read" | "write" | "run" | "web" | "other";

export type SkillAccess = {
  kind: AccessKind;
  title: string;
  /** The exact entries behind it: tool names, or the commands a pattern allows. */
  scope: string;
};

const ACCESS: Record<AccessKind, { title: string; tools: readonly string[] }> = {
  read: { title: "Read and search files", tools: ["read", "grep", "glob", "ls", "notebookread"] },
  write: { title: "Create and edit files", tools: ["write", "edit", "multiedit", "notebookedit"] },
  run: { title: "Run terminal commands", tools: ["bash", "shell", "powershell"] },
  web: { title: "Use the web", tools: ["webfetch", "websearch"] },
  other: { title: "Use other tools", tools: [] },
};

const kindOf = (tool: string): AccessKind => {
  const name = tool.replace(/\([\s\S]*$/, "").toLowerCase();
  return (Object.keys(ACCESS) as AccessKind[]).find((kind) => ACCESS[kind].tools.includes(name)) ?? "other";
};

/**
 * `allowed-tools` grouped into plain-language cards. A command pattern shows
 * the command itself; an unrestricted Bash says so, because that is the
 * difference a reader is looking for.
 */
export function skillAccess(tools: readonly string[]): SkillAccess[] {
  const groups = new Map<AccessKind, string[]>();
  for (const tool of tools) {
    const kind = kindOf(tool);
    const pattern = tool.match(/^[^(]+\(([\s\S]*)\)$/)?.[1];
    // `Bash`, `Bash()`, `Bash(*)` and `Bash(:*)` all allow everything.
    const label = kind === "run" ? (/^[\s:*]*$/.test(pattern ?? "") ? "any command" : pattern!) : tool;
    groups.set(kind, [...new Set([...(groups.get(kind) ?? []), label])]);
  }
  return (Object.keys(ACCESS) as AccessKind[]).flatMap((kind) => {
    const entries = groups.get(kind);
    return entries ? [{ kind, title: ACCESS[kind].title, scope: entries.join(", ") }] : [];
  });
}

const SCRIPT =
  /\.(sh|bash|zsh|fish|ksh|ps1|psm1|bat|cmd|com|exe|msi|jar|py|pyw|ipynb|js|mjs|cjs|jsx|ts|mts|cts|tsx|rb|pl|php|lua|r|go|rs|swift|kts?|java|scala|cs|c|cpp|vbs|applescript|scpt|wasm|dll|so|dylib)$/i;

/** What a scripts folder holds that is not run: documents, data, images and licence files. */
const NOT_RUN =
  /(\.(md|mdx|txt|json|jsonl|ya?ml|toml|ini|cfg|lock|csv|tsv|xml|xsd|html?|css|svg|png|jpe?g|gif|webp|ico|pdf|ttf|otf|woff2?)|(^|\/)(\.[^/]+|licen[cs]e|readme|notice|copying))$/i;

/**
 * Files in the skill's folder an agent could execute. In a scripts or bin
 * folder anything that is not plainly a document counts, because a script
 * needs no extension.
 */
export function scriptFiles(files: ReadonlyArray<{ path: string }>): string[] {
  return files
    .map((file) => file.path)
    .filter((path) => SCRIPT.test(path) || (/(^|\/)(scripts?|bin)\//i.test(path) && !NOT_RUN.test(path)));
}

// ---------------------------------------------------------------------------
// Finding the folder in a repository

/** Where the skills CLI looks before it searches the whole repository. */
const CLI_FOLDERS = ["skills/", ".agents/skills/", ".claude/skills/"];

/** Lower is sooner: the CLI's standard folders, then a top-level folder, then anywhere else. */
const cliOrder = (path: string) => {
  const standard = CLI_FOLDERS.findIndex((folder) => path.startsWith(folder));
  if (standard !== -1) return standard;
  return path.split("/").length <= 2 ? CLI_FOLDERS.length : CLI_FOLDERS.length + 1;
};

/**
 * Where `skill` probably lives, best guess first. skills.sh names a skill by
 * its frontmatter, which is usually the folder name but sometimes adds the
 * maker's prefix (`vercel-composition-patterns` in `composition-patterns/`),
 * so the caller confirms a loose match against the file's own `name`.
 *
 * Of several copies, the one the install command would fetch comes first.
 */
export function skillMdCandidates(
  paths: readonly string[],
  skill: string,
): { path: string; exact: boolean }[] {
  const want = skill.toLowerCase();
  return paths
    .filter((path) => /(^|\/)SKILL\.md$/.test(path))
    .map((path) => {
      const folder = path.split("/").at(-2)?.toLowerCase() ?? "";
      const exact = folder === want;
      const near = folder !== "" && (want.endsWith(`-${folder}`) || folder.endsWith(`-${want}`));
      // The last resort still goes by shared words, so a big repo is not read file by file.
      const shared = folder.split("-").filter((word) => word.length > 2 && want.includes(word)).length;
      return { path, exact, rank: exact ? 0 : near ? 1 : folder === "" ? 2 : shared ? 3 : 9, shared };
    })
    .filter((candidate) => candidate.rank < 9)
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        b.shared - a.shared ||
        cliOrder(a.path) - cliOrder(b.path) ||
        a.path.split("/").length - b.path.split("/").length ||
        a.path.localeCompare(b.path),
    )
    .map(({ path, exact }) => ({ path, exact }));
}

// ---------------------------------------------------------------------------
// The body, as an outline the page can render

export type SkillBlock =
  | { kind: "heading"; level: number; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; start: number; items: string[] }
  | { kind: "code"; code: string };

/** Links to their words, emphasis marks dropped. Backticks stay for InlineCode. */
export function plainInline(text: string): string {
  return text
    .split(/(`[^`]*`)/)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
            .replace(/(\*\*|__)(?=\S)(.*?\S)\1/g, "$2")
            .replace(/(^|[^\w*])\*(?=\S)([^*]*?\S)\*(?![\w*])/g, "$1$2"),
    )
    .join("")
    .trim();
}

/** Characters of someone else's SKILL.md a page quotes. */
export const SKILL_EXCERPT = 600;

/**
 * The opening of the body, cut at a line end where there is one in the second
 * half, otherwise at a word. Short on purpose: the file is its author's
 * writing, so the page quotes it and links to the rest.
 */
export function skillExcerpt(text: string): { text: string; cut: boolean } {
  const body = splitSkillMd(text).body.trim();
  if (body.length <= SKILL_EXCERPT) return { text: body, cut: false };
  const head = body.slice(0, SKILL_EXCERPT);
  const line = head.lastIndexOf("\n");
  const end = line > SKILL_EXCERPT / 2 ? line : head.lastIndexOf(" ");
  const kept = (end > 0 ? head.slice(0, end) : head).trimEnd();
  // Never end on a heading whose section was cut away.
  return { text: kept.replace(/(?:\n+#{1,6} [^\n]*)+$/, "").trimEnd(), cut: true };
}

/**
 * Headings, paragraphs, lists and code. Tables, HTML and anything else fall
 * through as the text they are, which is the point: nothing here can become
 * markup of its own.
 */
export function parseSkillBody(text: string): SkillBlock[] {
  const blocks: SkillBlock[] = [];
  let paragraph: string[] = [];
  let code: string[] | null = null;
  let fence = "";

  const flush = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", text: plainInline(paragraph.join(" ")) });
    paragraph = [];
  };

  for (const line of splitSkillMd(text).body.split(/\r?\n/)) {
    if (code) {
      if (line.trim().startsWith(fence)) {
        blocks.push({ kind: "code", code: code.join("\n") });
        code = null;
      } else {
        code.push(line);
      }
      continue;
    }
    const open = line.match(/^\s*(`{3,}|~{3,})/);
    if (open) {
      flush();
      fence = open[1];
      code = [];
      continue;
    }
    if (!line.trim() || /^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      flush();
      continue;
    }
    // A table keeps its columns only as preformatted text.
    if (/^\s*\|/.test(line)) {
      flush();
      const last = blocks.at(-1);
      if (last?.kind === "code" && last.code.startsWith("|")) last.code += `\n${line.trim()}`;
      else blocks.push({ kind: "code", code: line.trim() });
      continue;
    }
    const heading = line.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (heading) {
      flush();
      blocks.push({ kind: "heading", level: heading[1].length, text: plainInline(heading[2]) });
      continue;
    }
    const item = line.match(/^\s*(?:[-*+]|(\d+)[.)])\s+(.+)$/);
    if (item) {
      flush();
      const ordered = item[1] !== undefined;
      const last = blocks.at(-1);
      if (last?.kind === "list" && last.ordered === ordered) last.items.push(plainInline(item[2]));
      else blocks.push({ kind: "list", ordered, start: Number(item[1] ?? 1), items: [plainInline(item[2])] });
      continue;
    }
    const last = blocks.at(-1);
    // An indented line under a list item continues that item.
    if (/^\s{2,}/.test(line) && !paragraph.length && last?.kind === "list") {
      last.items[last.items.length - 1] += ` ${plainInline(line)}`;
      continue;
    }
    paragraph.push(line.trim().replace(/^>\s?/, ""));
  }
  flush();
  // The preview can stop mid-fence.
  if (code?.length) blocks.push({ kind: "code", code: code.join("\n") });
  return blocks;
}

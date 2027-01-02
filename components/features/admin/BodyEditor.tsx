"use client";

import {
  IconBlockquote,
  IconBold,
  IconBrowser,
  IconClock,
  IconCode,
  IconEraser,
  IconH1,
  IconH2,
  IconH3,
  IconH4,
  IconHighlight,
  IconInfoCircle,
  IconItalic,
  IconKeyboard,
  IconLink,
  IconList,
  IconListDetails,
  IconListNumbers,
  IconMinus,
  IconPhoto,
  IconPilcrow,
  IconSelector,
  IconStrikethrough,
  IconSubscript,
  IconSuperscript,
  IconTable,
  IconTemplate,
  IconTerminal2,
  IconTextCaption,
  IconTextSize,
  IconUnderline,
  IconVideo,
  IconBookmarkPlus,
  IconWand,
  type Icon,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { saveTemplateAction } from "@/app/(site)/admin/settings/templates/actions";
import { chipButtonClass } from "@/components/features/admin/content-styles";
import type { MediaItem } from "@/components/features/admin/MediaParts";
import { MediaPicker } from "@/components/features/admin/MediaPicker";
import { bodyColumns, cleanHtml, embedUrl, EMBED_HOSTS, htmlToText } from "@/lib/content-html";
import { countLabel } from "@/lib/plural";
import type { TemplateType } from "@/lib/content-templates";
import { cn } from "@/lib/utils";

/** A starter text from Site settings, Content Templates, made into HTML. */
export type StarterTemplate = { id: string; name: string; types: string[]; html: string };

const MODES = [
  { id: "visual", label: "Visual" },
  { id: "html", label: "HTML" },
  { id: "preview", label: "Preview" },
] as const;
type Mode = (typeof MODES)[number]["id"];

type Command = {
  label: string;
  icon: Icon;
  /** Opening tag, closing tag, and what goes between them with nothing selected. */
  wrap: readonly [open: string, close: string, fallback: string];
  /** The browser's own command for it, which toggles and keeps nested formatting. */
  exec?: readonly [name: string, value?: string];
  /** Stands on its own line, so typing carries on in a new paragraph after it. */
  block?: true;
};

const heading = (level: 1 | 2 | 3 | 4, icon: Icon): Command => ({
  label: `Heading ${level}`,
  icon,
  wrap: [`<h${level}>`, `</h${level}>`, "Heading"],
  exec: ["formatBlock", `h${level}`],
});

const inline = (label: string, icon: Icon, tag: string, fallback: string, exec?: string): Command => ({
  label,
  icon,
  wrap: [`<${tag}>`, `</${tag}>`, fallback],
  ...(exec ? { exec: [exec] as const } : {}),
});

/** The toolbar's three groups. Links and media ask a question first, so they are handled apart. */
const TEXT: Command[] = [
  { label: "Paragraph", icon: IconPilcrow, wrap: ["<p>", "</p>", "Paragraph"], exec: ["formatBlock", "p"] },
  heading(1, IconH1),
  heading(2, IconH2),
  heading(3, IconH3),
  heading(4, IconH4),
];
const INLINE: Command[] = [
  inline("Bold", IconBold, "strong", "bold text", "bold"),
  inline("Italic", IconItalic, "em", "italic text", "italic"),
  inline("Underline", IconUnderline, "u", "underlined text", "underline"),
  inline("Strikethrough", IconStrikethrough, "s", "struck text", "strikeThrough"),
  inline("Subscript", IconSubscript, "sub", "2", "subscript"),
  inline("Superscript", IconSuperscript, "sup", "1", "superscript"),
  inline("Highlight", IconHighlight, "mark", "highlighted text"),
  inline("Small text", IconTextSize, "small", "fine print"),
  inline("Inline code", IconCode, "code", "code"),
  inline("Keyboard key", IconKeyboard, "kbd", "Ctrl+K"),
];
const BLOCKS: Command[] = [
  {
    label: "Bulleted list",
    icon: IconList,
    wrap: ["<ul>\n  <li>", "</li>\n</ul>", "List item"],
    exec: ["insertUnorderedList"],
  },
  {
    label: "Numbered list",
    icon: IconListNumbers,
    wrap: ["<ol>\n  <li>", "</li>\n</ol>", "First step"],
    exec: ["insertOrderedList"],
  },
  {
    label: "Definition list",
    icon: IconListDetails,
    wrap: ["<dl><dt>Term</dt><dd>", "</dd></dl>", "Definition"],
    block: true,
  },
  {
    label: "Blockquote",
    icon: IconBlockquote,
    wrap: ["<blockquote>", "</blockquote>", "Quote"],
    exec: ["formatBlock", "blockquote"],
  },
  { label: "Code block", icon: IconTerminal2, wrap: ["<pre><code>", "</code></pre>", "npm run build"], block: true },
  {
    label: "Callout box",
    icon: IconInfoCircle,
    wrap: ['<aside class="callout"><p><strong>Note:</strong> ', "</p></aside>", "A tip or a warning."],
    block: true,
  },
  {
    label: "Collapsible section",
    icon: IconSelector,
    wrap: ["<details open><summary>Show more</summary><p>", "</p></details>", "Hidden until opened."],
    block: true,
  },
];
const TABLE: Command = {
  label: "Table",
  icon: IconTable,
  wrap: [
    "<table><thead><tr><th>Column A</th><th>Column B</th></tr></thead><tbody><tr><td>",
    "</td><td>Value B</td></tr></tbody></table>",
    "Value A",
  ],
  block: true,
};
const DIVIDER: Command = {
  label: "Divider",
  icon: IconMinus,
  wrap: ["<hr />", "", ""],
  exec: ["insertHorizontalRule"],
};

const SAMPLE = `<h2>Section heading</h2>
<p>Open with the <strong>one thing</strong> the reader came for, then show <code>inline code</code> and a shortcut like <kbd>Ctrl+K</kbd>.</p>
<ol><li>First step.</li><li>Second step, with the command below.</li></ol>
<pre><code>npm run build</code></pre>
<aside class="callout"><p><strong>Tip:</strong> Keep each guide to one task.</p></aside>
<table><thead><tr><th>Mode</th><th>Best for</th></tr></thead><tbody><tr><td>Visual</td><td>Writing</td></tr><tr><td>HTML</td><td>Exact tags</td></tr></tbody></table>
<details><summary>Something went wrong?</summary><p>Answer the likeliest question here.</p></details>`;

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const BLOCK_TAGS =
  "p,h1,h2,h3,h4,div,ul,ol,li,dl,dt,dd,blockquote,pre,aside,details,summary,figure,figcaption,video,iframe,table,tr,th,td,hr";
const countTags = (html: string) => html.match(/<[a-z]/gi)?.length ?? 0;
const barClass = "bg-secondary flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-sm";

function Separator() {
  return <span aria-hidden className="bg-border mx-1 h-4 w-px" />;
}

function ToolButton({ label, icon: ToolIcon, onClick }: { label: string; icon: Icon; onClick: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      // Keeps the selection in the text while the button is clicked.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="text-muted-foreground hover:bg-card hover:text-foreground focus-visible:ring-ring/50 inline-flex size-7 items-center justify-center rounded-md outline-none focus-visible:ring-3"
    >
      <ToolIcon aria-hidden className="size-4" />
    </button>
  );
}

/**
 * Writes an article's HTML three ways: formatted, as source, and as readers
 * will see it. `value` is what the editor holds; the server cleans it again
 * on save, so nothing here is a security control.
 */
export function BodyEditor({
  value,
  onChange,
  title,
  label = "Body",
  noun = "article",
  hint = "Text, lists, tables, pictures, video and embeds. Scripts and styles are removed.",
  sample = SAMPLE,
  paneClassName = "min-h-[340px]",
  templates,
  templateType,
  canManageTemplates = false,
  media,
}: {
  value: string;
  onChange: (html: string) => void;
  /** The page's title, to suggest a template name. */
  title: string;
  label?: string;
  /** What is being written, for the labels inside. */
  noun?: string;
  /** The line under the text. */
  hint?: string;
  /** What the Sample button fills in. */
  sample?: string;
  /** The height of the writing area. */
  paneClassName?: string;
  /** Left out where templates do not apply, which hides their buttons. */
  templates?: StarterTemplate[];
  /** What a template saved here is attached to. */
  templateType?: TemplateType;
  canManageTemplates?: boolean;
  media: MediaItem[];
}) {
  const [mode, setMode] = useState<Mode>("visual");
  /*
   * What the visual pane was last filled with. The browser owns that pane's
   * DOM while someone types, so it is refilled by remounting it, never by
   * rendering `value` into it on each keystroke.
   */
  const [seed, setSeed] = useState(() => ({ html: cleanHtml(value), key: 0 }));
  const [bar, setBar] = useState<"templates" | "save" | "clear" | null>(null);
  const [replacing, setReplacing] = useState<StarterTemplate | null>(null);
  const [cleared, setCleared] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [message, setMessage] = useState<{ error?: string; done?: string }>({});
  const [picking, setPicking] = useState<"image" | "video" | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const visual = useRef<HTMLDivElement>(null);
  const source = useRef<HTMLTextAreaElement>(null);
  /** Where the cursor was, for when a dialog has taken focus since. */
  const range = useRef<Range | null>(null);

  // Enter starts a <p>, not a <div>.
  useEffect(() => {
    document.execCommand("defaultParagraphSeparator", false, "p");
  }, []);

  const clean = cleanHtml(value);
  const text = htmlToText(clean);
  const words = text ? text.split(/\s+/).length : 0;
  // The save's own test, so a lone picture or video counts as written.
  const hasBody = bodyColumns(clean).body_html !== null;
  const dropsTags = countTags(clean) < countTags(value);

  /** Replaces the whole body from outside the visual pane. */
  function replaceBody(html: string) {
    range.current = null;
    onChange(html);
    setSeed(({ key }) => ({ html: cleanHtml(html), key: key + 1 }));
  }

  function switchMode(next: Mode) {
    if (next === mode) return;
    if (next === "visual") setSeed(({ key }) => ({ html: clean, key: key + 1 }));
    range.current = null;
    setMode(next);
  }

  function rememberRange() {
    const selection = window.getSelection();
    if (selection?.rangeCount && visual.current?.contains(selection.anchorNode)) {
      range.current = selection.getRangeAt(0).cloneRange();
    }
  }

  /**
   * Focuses the visual pane at its own selection. The remembered one is only
   * for when a dialog took that away: one left over from a cancelled dialog
   * must not pull the cursor back.
   */
  function focusVisual() {
    const pane = visual.current;
    const selection = window.getSelection();
    if (!pane || !selection) return;
    const live = selection.rangeCount > 0 && pane.contains(selection.anchorNode);
    pane.focus();
    if (live) return;
    const target = range.current ?? document.createRange();
    if (!range.current) {
      target.selectNodeContents(pane);
      target.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(target);
  }

  /** The top-level element a node is in; null when it is the pane itself. */
  function lineOf(node: Node): Node | null {
    const pane = visual.current;
    let line: Node | null = node;
    while (line && line !== pane && line.parentNode !== pane) line = line.parentNode;
    return line === pane ? null : line;
  }

  /**
   * The selection with its links and formatting, empty when nothing is
   * selected, or null when it spans blocks and so can't go inside one tag.
   */
  function selectedHtml(): string | null {
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return "";
    const at = selection.getRangeAt(0);

    // A triple click also takes in the very start of the next paragraph.
    const first = lineOf(at.startContainer);
    const last = lineOf(at.endContainer);
    if (first && last && first !== last) {
      const tail = document.createRange();
      tail.setStart(last, 0);
      tail.setEnd(at.endContainer, at.endOffset);
      const next = first instanceof Element ? first.nextElementSibling : first.nextSibling;
      if (next === last && tail.collapsed) at.setEnd(first, first.childNodes.length);
    }

    const holder = document.createElement("div");
    holder.append(at.cloneContents());
    return holder.querySelector(BLOCK_TAGS) ? null : holder.innerHTML;
  }

  /**
   * Puts a block on its own line, in place of the selection. Not insertHTML,
   * which unwraps the block into whichever paragraph the cursor is in.
   */
  function insertBlock(html: string) {
    const pane = visual.current;
    const selection = window.getSelection();
    if (!pane || !selection?.rangeCount) return;
    const at = selection.getRangeAt(0);
    at.deleteContents();
    const holder = document.createElement("template");
    holder.innerHTML = html;
    const added = holder.content.firstElementChild;
    if (!added) return;

    const line = lineOf(at.startContainer);
    if (!line) at.insertNode(added);
    else if (line instanceof HTMLElement && !line.textContent && !line.querySelector("img,video,iframe,table,hr")) {
      line.replaceWith(added);
    } else pane.insertBefore(added, line.nextSibling);

    // Somewhere to carry on typing.
    let next = added.nextElementSibling;
    if (!next) {
      next = document.createElement("p");
      next.append(document.createElement("br"));
      added.after(next);
    }
    selection.collapse(next, 0);
  }

  function insert({ wrap: [open, close, fallback], exec, block }: Omit<Command, "label" | "icon">) {
    if (mode === "html") {
      const area = source.current;
      if (!area) return;
      const { selectionStart: start, selectionEnd: end } = area;
      const inner = area.value.slice(start, end) || fallback;
      area.setRangeText(open + inner + close, start, end);
      area.focus();
      area.setSelectionRange(start + open.length, start + open.length + inner.length);
      onChange(area.value);
      return;
    }
    focusVisual();
    if (exec) {
      document.execCommand(exec[0], false, exec[1]);
    } else {
      const selected = selectedHtml();
      if (selected === null && !block) {
        range.current = null;
        setMessage({ error: "Select text inside one paragraph to use that." });
        return;
      }
      // A selection too big to wrap stays as it is, with the new block after it.
      if (selected === null) window.getSelection()?.collapseToEnd();
      const html = open + (selected || escapeHtml(fallback)) + close;
      if (block) insertBlock(html);
      else document.execCommand("insertHTML", false, html);
    }
    range.current = null;
    if (visual.current) onChange(visual.current.innerHTML);
  }

  function insertLink() {
    rememberRange();
    const url = window.prompt("Link address", "https://")?.trim();
    if (!url || url === "https://") return;
    insert({ wrap: [`<a href="${escapeHtml(url)}">`, "</a>", "link text"] });
  }

  function insertEmbed() {
    rememberRange();
    const input = window.prompt("Address of the video or demo to embed");
    if (!input) return;
    const url = embedUrl(input);
    if (!url) {
      setMessage({ error: `Only these sites can be embedded: ${EMBED_HOSTS.join(", ")}.` });
      return;
    }
    insert({
      wrap: [`<iframe src="${escapeHtml(url)}" title="Embedded content" allowfullscreen></iframe>`, "", ""],
      block: true,
    });
  }

  function insertAbbreviation() {
    rememberRange();
    const meaning = window.prompt("What does the abbreviation stand for?")?.trim();
    if (meaning) insert({ wrap: [`<abbr title="${escapeHtml(meaning)}">`, "</abbr>", "ABBR"] });
  }

  function insertDate() {
    const now = new Date();
    const label = now.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
    insert({ wrap: [`<time datetime="${now.toLocaleDateString("en-CA")}">`, "</time>", label] });
  }

  function insertMedia(item: MediaItem) {
    const src = escapeHtml(item.url);
    insert({
      wrap: [
        item.type === "MP4"
          ? `<video src="${src}" controls preload="metadata"></video>`
          : `<figure><img src="${src}" alt="${escapeHtml(item.alt)}" /><figcaption>Caption</figcaption></figure>`,
        "",
        "",
      ],
      block: true,
    });
  }

  function loadTemplate(template: StarterTemplate) {
    replaceBody(template.html);
    setBar(null);
    setReplacing(null);
    setCleared(null);
    setMessage({ done: `Loaded "${template.name}".` });
  }

  function saveTemplate() {
    startTransition(async () => {
      const { error } = await saveTemplateAction({
        name: templateName,
        description: "",
        body: text,
        types: templateType ? [templateType] : [],
      });
      if (error) {
        setMessage({ error });
        return;
      }
      setMessage({ done: `Saved the "${templateName.trim()}" template.` });
      setTemplateName("");
      setBar(null);
      router.refresh();
    });
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium">
          {label}
          <span className="bg-primary/10 text-primary-ink rounded-chip px-2 py-0.5 font-mono text-[11px]">HTML</span>
        </span>
        <span className="text-muted-foreground font-mono text-[11px] tabular-nums">{countLabel(words, "word")}</span>
      </div>

      <div className="border-input focus-within:border-primary overflow-hidden rounded-xl border">
        <div className="bg-card flex flex-wrap items-center justify-between gap-1.5 border-b px-2 py-1.5">
          <div role="group" aria-label="Editor view" className="bg-secondary inline-flex rounded-chip border p-0.5">
            {MODES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={mode === id}
                onClick={() => switchMode(id)}
                className={cn(
                  "focus-visible:ring-ring/50 rounded-chip px-2.5 py-0.5 text-[11px] font-medium outline-none focus-visible:ring-3",
                  mode === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            {templates ? (
              <button
                type="button"
                aria-expanded={bar === "templates"}
                onClick={() => {
                  setReplacing(null);
                  setBar(bar === "templates" ? null : "templates");
                }}
                className={cn(chipButtonClass, "bg-primary/10 text-primary-ink border-transparent")}
              >
                <IconTemplate aria-hidden />
                Load template
              </button>
            ) : null}
            {canManageTemplates ? (
              <button
                type="button"
                aria-expanded={bar === "save"}
                onClick={() => {
                  if (!templateName && title.trim()) setTemplateName(title.trim().slice(0, 80));
                  setBar(bar === "save" ? null : "save");
                }}
                className={cn(chipButtonClass, "text-muted-foreground")}
              >
                <IconBookmarkPlus aria-hidden />
                Save as template
              </button>
            ) : null}
            <button
              type="button"
              disabled={!hasBody}
              onClick={() => setBar("clear")}
              className={cn(chipButtonClass, "text-muted-foreground hover:text-destructive-ink border-transparent")}
            >
              <IconEraser aria-hidden />
              Clear {label.toLowerCase()}
            </button>
            <button
              type="button"
              // Fills an empty body only, so it can never wipe what is written.
              disabled={hasBody}
              onClick={() => replaceBody(sample)}
              className={cn(chipButtonClass, "text-primary border-transparent")}
            >
              <IconWand aria-hidden />
              Sample
            </button>
          </div>
        </div>

        {bar === "templates" ? (
          <div className="bg-secondary flex flex-col gap-1.5 border-b p-3">
            <span className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium">Templates</span>
              {canManageTemplates ? (
                <a
                  href="/admin/settings/templates"
                  target="_blank"
                  className="text-primary text-xs font-medium hover:underline"
                >
                  Manage in settings
                </a>
              ) : null}
            </span>
            {templates?.length ? (
              <ul className="flex flex-col gap-1">
                {templates.map((template) => (
                  <li
                    key={template.id}
                    className="bg-card flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5"
                  >
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{template.name}</span>
                    <button
                      type="button"
                      onClick={() => (hasBody ? setReplacing(template) : loadTemplate(template))}
                      className={cn(chipButtonClass, "text-primary")}
                    >
                      Insert
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground text-sm">
                No templates for this type yet.
              </p>
            )}
            {replacing ? (
              <div className="bg-card flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm">
                <span>Replace the current body with &ldquo;{replacing.name}&rdquo;?</span>
                <span className="flex gap-1">
                  <button type="button" onClick={() => setReplacing(null)} className={chipButtonClass}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => loadTemplate(replacing)}
                    className={cn(chipButtonClass, "bg-primary text-primary-foreground")}
                  >
                    Replace body
                  </button>
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        {bar === "save" ? (
          <div className={barClass}>
            <input
              type="text"
              autoFocus
              maxLength={80}
              value={templateName}
              onChange={(event) => setTemplateName(event.target.value)}
              onKeyDown={(event) => {
                // Inside the page's form, where Enter would save the page.
                if (event.key === "Enter") {
                  event.preventDefault();
                  saveTemplate();
                }
              }}
              placeholder="Template name"
              aria-label="Template name"
              className="border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 h-8 min-w-0 flex-1 rounded-lg border px-3 text-sm outline-none focus-visible:ring-3"
            />
            <span className="flex gap-1">
              <button
                type="button"
                disabled={pending}
                onClick={saveTemplate}
                className={cn(chipButtonClass, "bg-primary text-primary-foreground")}
              >
                Save
              </button>
              <button type="button" onClick={() => setBar(null)} className={chipButtonClass}>
                Cancel
              </button>
            </span>
            <span className="text-muted-foreground w-full text-xs">Templates keep the words, not the formatting.</span>
          </div>
        ) : null}

        {bar === "clear" ? (
          <div className={barClass}>
            <span>Clear the whole {label.toLowerCase()}?</span>
            <span className="flex gap-1">
              <button type="button" onClick={() => setBar(null)} className={chipButtonClass}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setCleared(value);
                  replaceBody("");
                  setBar(null);
                }}
                className={cn(chipButtonClass, "bg-destructive/10 text-destructive-ink")}
              >
                Clear {label.toLowerCase()}
              </button>
            </span>
          </div>
        ) : null}

        {cleared !== null && !hasBody ? (
          <div className={barClass}>
            <span>{label} cleared.</span>
            <button
              type="button"
              onClick={() => {
                replaceBody(cleared);
                setCleared(null);
              }}
              className={cn(chipButtonClass, "bg-primary text-primary-foreground")}
            >
              Undo
            </button>
          </div>
        ) : null}

        {mode === "preview" ? null : (
          <div
            role="group"
            aria-label="Formatting"
            className="bg-secondary/60 flex flex-wrap items-center gap-0.5 border-b px-2 py-1.5"
          >
            {TEXT.map((item) => (
              <ToolButton key={item.label} label={item.label} icon={item.icon} onClick={() => insert(item)} />
            ))}
            <Separator />
            {INLINE.map((item) => (
              <ToolButton key={item.label} label={item.label} icon={item.icon} onClick={() => insert(item)} />
            ))}
            <ToolButton label="Abbreviation" icon={IconTextCaption} onClick={insertAbbreviation} />
            <ToolButton label="Today's date" icon={IconClock} onClick={insertDate} />
            <Separator />
            {BLOCKS.map((item) => (
              <ToolButton key={item.label} label={item.label} icon={item.icon} onClick={() => insert(item)} />
            ))}
            <Separator />
            <ToolButton label="Link" icon={IconLink} onClick={insertLink} />
            <ToolButton
              label="Picture"
              icon={IconPhoto}
              onClick={() => {
                rememberRange();
                setPicking("image");
              }}
            />
            <ToolButton
              label="Video"
              icon={IconVideo}
              onClick={() => {
                rememberRange();
                setPicking("video");
              }}
            />
            <ToolButton label="Embed" icon={IconBrowser} onClick={insertEmbed} />
            <ToolButton label={TABLE.label} icon={TABLE.icon} onClick={() => insert(TABLE)} />
            <ToolButton label={DIVIDER.label} icon={DIVIDER.icon} onClick={() => insert(DIVIDER)} />
          </div>
        )}

        {mode === "visual" ? (
          <div
            key={seed.key}
            ref={visual}
            contentEditable
            suppressContentEditableWarning
            role="textbox"
            aria-multiline="true"
            aria-label={label}
            data-placeholder={`Write the ${noun} here...`}
            onInput={(event) => onChange(event.currentTarget.innerHTML)}
            className={cn("content-html bg-card p-4 outline-none", paneClassName)}
            dangerouslySetInnerHTML={{ __html: seed.html }}
          />
        ) : mode === "html" ? (
          <textarea
            ref={source}
            rows={18}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-label={`${label} as HTML`}
            spellCheck={false}
            className={cn("bg-card block w-full p-4 font-mono text-sm leading-relaxed outline-none", paneClassName)}
          />
        ) : clean ? (
          <div className={cn("content-html bg-card p-4", paneClassName)} dangerouslySetInnerHTML={{ __html: clean }} />
        ) : (
          <p className={cn("bg-card text-muted-foreground p-4 text-sm", paneClassName)}>Nothing to preview yet.</p>
        )}

        <div className="bg-card flex items-center justify-between gap-3 border-t px-3 py-1.5 font-mono text-[11px]">
          <span className="text-muted-foreground min-w-0 truncate">
            {hint}
          </span>
          <span className={cn("shrink-0", dropsTags ? "text-destructive-ink" : "text-success")}>
            {dropsTags ? "Some tags will be removed" : "Valid HTML"}
          </span>
        </div>
      </div>

      <p role="status" className={cn("text-sm", message.error ? "text-destructive-ink" : "text-muted-foreground")}>
        {message.error ?? message.done}
      </p>

      {picking ? (
        <MediaPicker
          items={media.filter((item) => (item.type === "MP4") === (picking === "video"))}
          hint={picking === "video" ? `Pick a clip to put in the ${noun}.` : `Pick a picture to put in the ${noun}.`}
          onPick={insertMedia}
          onClose={() => setPicking(null)}
        />
      ) : null}
    </div>
  );
}

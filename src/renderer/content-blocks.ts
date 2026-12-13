// Learning-oriented content blocks shared by the markdown-it (.md) and MDX
// (.mdx) pipelines: ```flashcard / ```timeline / ```tabs JSON fences, a
// ```cloze text fence, plus {{cN::answer}} cloze deletions and ==highlight==
// inline marks. Rendering never throws — invalid input produces a
// .content-block-error callout, matching the broken-quiz contract.
import MarkdownIt from "markdown-it";
import type StateInline from "markdown-it/lib/rules_inline/state_inline.mjs";
import hljs from "highlight.js";
import { z } from "zod";
import { bare as markdownItEmoji } from "markdown-it-emoji";
import { mathPlugin } from "./math.js";
import { emojiDefs } from "./emoji.js";

function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#x27;",
  };
  return text.replace(/[&<>"']/g, (c) => map[c] || c);
}

export function blockError(name: string, error: string): string {
  return `<div class="content-block-error">
  <strong>Invalid ${name} block</strong>
  <div>${escapeHtml(error)}</div>
</div>\n`;
}

// ---------------------------------------------------------------------------
// Inline marks: {{cN::answer}} cloze deletions and ==highlight==. These emit
// the same markup in both pipelines — markdown-it tokens here, raw <html>
// nodes in the MDX remark transform.
// ---------------------------------------------------------------------------

// Tolerates the malformed {{(c4)::x}} shape some generators emit. The answer
// may contain single `}` characters (e.g. $`R_{starve}`$); only `}}` closes.
const CLOZE_RE =
  /^\{\{\s*(?:\(?\s*(c\d+)\s*\)?\s*::)?\s*((?:[^}]|\}(?!\}))+?)\s*\}\}$/;
const CLOZE_PREFIX_RE = /^\{\{\s*(?:\(?\s*c\d+\s*\)?\s*::)?\s*/;

export function renderClozeOpen(id: string | undefined): string {
  const aria = `Reveal cloze answer${id ? ` ${id}` : ""}`;
  const attr = id ? ` data-cloze-id="${escapeHtml(id)}"` : "";
  return `<button type="button" class="cloze"${attr} aria-pressed="false" aria-label="${aria}"><span class="cloze-answer">`;
}

export function renderClozeClose(): string {
  return "</span></button>";
}

export function renderClozeSpan(id: string | undefined, answer: string): string {
  return renderClozeOpen(id) + escapeHtml(answer) + renderClozeClose();
}

export function renderMarkSpan(text: string): string {
  return `<mark>${escapeHtml(text)}</mark>`;
}

/**
 * Push a paired open/close token and run the full inline chain over the inner
 * source, so math, code, bold and other marks render inside the wrapper;
 * the same nested-tokenize trick markdown-it-mark uses for ==...==.
 */
function tokenizeWrapped(
  state: StateInline,
  silent: boolean,
  openType: string,
  closeType: string,
  openTag: string,
  innerStart: number,
  innerEnd: number,
  afterEnd: number,
  setOpenAttrs?: (token: ReturnType<StateInline["push"]>) => void,
): boolean {
  const max = state.posMax;
  if (!silent) {
    const open = state.push(openType, openTag, 1);
    setOpenAttrs?.(open);
    state.posMax = innerEnd;
    state.pos = innerStart;
    state.md.inline.tokenize(state);
    state.push(closeType, openTag, -1);
  }
  state.pos = afterEnd;
  state.posMax = max;
  return true;
}

function clozeInline(state: StateInline, silent: boolean): boolean {
  const start = state.pos;
  if (
    state.src.charCodeAt(start) !== 0x7b /* { */ ||
    state.src.charCodeAt(start + 1) !== 0x7b
  ) {
    return false;
  }

  const closeIdx = state.src.indexOf("}}", start + 2);
  if (closeIdx === -1) return false;
  const raw = state.src.slice(start, closeIdx + 2);
  if (raw.includes("\n")) return false;

  const m = CLOZE_RE.exec(raw);
  if (!m) return false;

  const prefix = CLOZE_PREFIX_RE.exec(raw)![0].length;
  let innerEnd = closeIdx;
  while (innerEnd > start + prefix && /\s/.test(state.src[innerEnd - 1])) {
    innerEnd--;
  }

  return tokenizeWrapped(
    state,
    silent,
    "cloze_open",
    "cloze_close",
    "button",
    start + prefix,
    innerEnd,
    closeIdx + 2,
    (open) => {
      open.markup = "{{";
      if (m[1]) open.attrSet("data-cloze-id", m[1]);
    },
  );
}

function markInline(state: StateInline, silent: boolean): boolean {
  const start = state.pos;
  if (
    state.src.charCodeAt(start) !== 0x3d /* = */ ||
    state.src.charCodeAt(start + 1) !== 0x3d
  ) {
    return false;
  }

  const closeIdx = state.src.indexOf("==", start + 2);
  // Empty (====) or unterminated marks stay literal.
  if (closeIdx === -1 || closeIdx === start + 2) return false;
  const raw = state.src.slice(start + 2, closeIdx);
  if (raw.includes("\n")) return false;

  return tokenizeWrapped(
    state,
    silent,
    "mark_open",
    "mark_close",
    "mark",
    start + 2,
    closeIdx,
    closeIdx + 2,
    (open) => {
      open.markup = "==";
    },
  );
}

/**
 * Register {{cN::answer}} cloze and ==highlight== inline rules on a
 * markdown-it instance.
 */
export function inlineMarksPlugin(md: MarkdownIt): void {
  md.inline.ruler.push("cloze_inline", clozeInline);
  md.inline.ruler.push("mark_inline", markInline);
  md.renderer.rules.cloze_open = (tokens, idx) =>
    renderClozeOpen(tokens[idx].attrGet("data-cloze-id") ?? undefined);
  md.renderer.rules.cloze_close = () => renderClozeClose();
}

// ---------------------------------------------------------------------------
// Shared renderers for JSON-field text and fenced block bodies. html:false
// keeps raw HTML out; the block instance also carries math and inline marks
// so tab panels and cloze paragraphs render like body content.
// ---------------------------------------------------------------------------

let inlineMd: MarkdownIt | null = null;
export function renderBlockInline(text: string): string {
  inlineMd ??= new MarkdownIt({ html: false, linkify: true })
    .use(markdownItEmoji, { defs: emojiDefs })
    .use(mathPlugin)
    .use(inlineMarksPlugin);
  return inlineMd.renderInline(text);
}

// <summary> sits inside an html_block, so the inline parser never touches its
// content, so this instance re-renders it (math, marks, links, code). html:true
// keeps inline HTML authors may have written inside the summary working.
let summaryMd: MarkdownIt | null = null;
export function renderSummaryInline(text: string): string {
  summaryMd ??= new MarkdownIt({ html: true, linkify: true })
    .use(markdownItEmoji, { defs: emojiDefs })
    .use(mathPlugin)
    .use(inlineMarksPlugin);
  return summaryMd.renderInline(text);
}

/** Post-process rendered HTML: run the inline parser inside every <summary>. */
export function renderSummaryMarkdown(html: string): string {
  return html.replace(
    /<summary([^>]*)>([\s\S]*?)<\/summary>/gi,
    (_match, attrs: string, inner: string) =>
      `<summary${attrs}>${renderSummaryInline(inner.trim())}</summary>`,
  );
}

let blockMd: MarkdownIt | null = null;
export function renderBlockMarkdown(text: string): string {
  blockMd ??= new MarkdownIt({
    html: false,
    linkify: true,
    highlight: (str: string, lang: string): string => {
      if (lang && hljs.getLanguage(lang)) {
        try {
          return hljs.highlight(str, { language: lang }).value;
        } catch {
          // Fall through to escaped output
        }
      }
      return "";
    },
  })
    .use(markdownItEmoji, { defs: emojiDefs })
    .use(mathPlugin)
    .use(inlineMarksPlugin);
  return blockMd.render(text);
}

// ---------------------------------------------------------------------------
// JSON fences
// ---------------------------------------------------------------------------

const FlashcardSchema = z
  .array(
    z.object({
      front: z.string().min(1),
      back: z.string().min(1),
    }),
  )
  .min(1);

const TabsSchema = z
  .array(
    z.object({
      label: z.string().min(1),
      content: z.string().min(1),
    }),
  )
  .min(1);

const TimelineSchema = z
  .array(
    z.object({
      time: z.string().min(1),
      title: z.string().min(1),
      description: z.string().optional(),
    }),
  )
  .min(1);

const JSON_BLOCK_SCHEMAS = {
  flashcard: FlashcardSchema,
  tabs: TabsSchema,
  timeline: TimelineSchema,
} as const;

export type JsonBlockLang = keyof typeof JSON_BLOCK_SCHEMAS;
export const JSON_BLOCK_LANGS = new Set<string>(
  Object.keys(JSON_BLOCK_SCHEMAS),
);

export function isJsonBlockLang(lang: string): lang is JsonBlockLang {
  return lang in JSON_BLOCK_SCHEMAS;
}

/**
 * Parse a JSON fence payload against the schema for its fence language.
 * Returns a human-readable error instead of throwing, like parseQuiz.
 */
export function parseContentBlock(
  lang: JsonBlockLang,
  json: string,
): { data?: z.infer<(typeof JSON_BLOCK_SCHEMAS)[JsonBlockLang]>; error?: string } {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch (e) {
    return { error: `Invalid JSON: ${(e as Error).message}` };
  }

  const result = JSON_BLOCK_SCHEMAS[lang].safeParse(data);
  if (!result.success) {
    const summary = result.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
    return { error: `Invalid ${lang} schema: ${summary}` };
  }
  return { data: result.data };
}

export function renderFlashcardBlock(json: string): string {
  const { data, error } = parseContentBlock("flashcard", json);
  if (error || !data) {
    return blockError("flashcard", error ?? "Unknown error");
  }
  const cards = data as z.infer<typeof FlashcardSchema>;

  const cardHtml = cards
    .map(
      (card, i) => `    <div class="flashcard" data-card-index="${i}"${i === 0 ? "" : " hidden"}>
      <div class="flashcard-inner" role="button" tabindex="0" aria-label="Flip flashcard">
        <div class="flashcard-face flashcard-front">
          <div class="flashcard-text">${renderBlockInline(card.front)}</div>
          <span class="flashcard-caption flashcard-count" aria-hidden="true">${i + 1} / ${cards.length}</span>
          <span class="flashcard-caption flashcard-hint" aria-hidden="true">Click to reveal</span>
        </div>
        <div class="flashcard-face flashcard-back">
          <div class="flashcard-text">${renderBlockInline(card.back)}</div>
        </div>
      </div>
    </div>`,
    )
    .join("\n");

  const chevron = (dir: "l" | "r") =>
    dir === "l"
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>';

  return `<div class="flashcard-deck" data-card-count="${cards.length}">
  <div class="flashcard-stage">
    <button type="button" class="flashcard-peek flashcard-peek-prev" aria-label="Previous flashcard" hidden>${chevron("l")}</button>
${cardHtml}
    <button type="button" class="flashcard-peek flashcard-peek-next" aria-label="Next flashcard"${cards.length > 1 ? "" : " hidden"}>${chevron("r")}</button>
  </div>
  <div class="flashcard-touch-hints" aria-hidden="true">
    <span class="flashcard-touch-count">1 / ${cards.length}</span>
    <span>Tap to reveal</span>
    <span class="flashcard-touch-swipe">Swipe ${chevron("r")}</span>
  </div>
</div>\n`;
}

export function renderTabsBlock(json: string): string {
  const { data, error } = parseContentBlock("tabs", json);
  if (error || !data) {
    return blockError("tabs", error ?? "Unknown error");
  }
  const tabs = data as z.infer<typeof TabsSchema>;

  const buttons = tabs
    .map(
      (tab, i) =>
        `    <button type="button" role="tab" aria-selected="${i === 0}" data-tab-index="${i}" class="tab${i === 0 ? " active" : ""}">${escapeHtml(tab.label)}</button>`,
    )
    .join("\n");

  // Same .tabs-container markup as the MDX <Tabs> component so the delegated
  // click handler in the page template (initTabs) switches these panels too.
  const panels = tabs
    .map(
      (tab, i) =>
        `  <div role="tabpanel" data-tab-panel="${i}" class="tab-content"${i === 0 ? "" : " hidden"}>\n${renderBlockMarkdown(tab.content)}  </div>`,
    )
    .join("\n");

  return `<div class="tabs-container">
  <div class="tabs" role="tablist">
${buttons}
  </div>
${panels}
</div>\n`;
}

export function renderTimelineBlock(json: string): string {
  const { data, error } = parseContentBlock("timeline", json);
  if (error || !data) {
    return blockError("timeline", error ?? "Unknown error");
  }
  const items = data as z.infer<typeof TimelineSchema>;

  const itemHtml = items
    .map(
      (item) => `  <div class="timeline-item">
    <div class="timeline-marker" aria-hidden="true"></div>
    <div class="timeline-time">${escapeHtml(item.time)}</div>
    <div class="timeline-body">
      <div class="timeline-title">${renderBlockInline(item.title)}</div>
      ${item.description ? `<div class="timeline-description">${renderBlockInline(item.description)}</div>\n      ` : ""}</div>
  </div>`,
    )
    .join("\n");

  return `<div class="timeline">\n${itemHtml}\n</div>\n`;
}

/**
 * ```cloze fenced block: body is markdown text carrying {{cN::answer}}
 * markers. Rendered as normal block markdown inside a bordered container
 * with a reveal-all button; individual markers still toggle on click.
 */
export function renderClozeBlock(text: string): string {
  return `<div class="cloze-block">\n${renderBlockMarkdown(text)}  <button type="button" class="cloze-reveal-all">Reveal all</button>\n</div>\n`;
}

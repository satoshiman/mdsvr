import MarkdownIt from "markdown-it";
import type Token from "markdown-it/lib/token.mjs";
import markdownItAnchor from "markdown-it-anchor";
import markdownItDeflist from "markdown-it-deflist";
import markdownItFootnote from "markdown-it-footnote";
import { bare as markdownItEmoji } from "markdown-it-emoji";
import hljs from "highlight.js";
import matter from "gray-matter";
import type { Settings } from "../settings/index.js";
import type { RenderMode } from "../types.js";
import { SettingsSchema } from "../settings/index.js";
import { slugify } from "./slugify.js";
import { mathPlugin } from "./math.js";
import { emojiDefs } from "./emoji.js";
import { renderQuizBlock } from "./quiz.js";
import { renderSlideBlock } from "./slides.js";
import { renderMermaid } from "./mermaid.js";
import {
  inlineMarksPlugin,
  renderClozeBlock,
  renderFlashcardBlock,
  renderSummaryMarkdown,
  renderTabsBlock,
  renderTimelineBlock,
} from "./content-blocks.js";
import { extractToc, type TocItem } from "./toc.js";

// Convert GitHub-style callouts and triple-colon callouts in HTML to callout divs
export function convertGithubCallouts(html: string): string {
  const typeMap: Record<string, string> = {
    NOTE: "info",
    TIP: "tip",
    IMPORTANT: "info",
    WARNING: "warning",
    CAUTION: "danger",
    SUCCESS: "success",
    INFO: "info",
    DANGER: "danger",
  };

  const titles: Record<string, string> = {
    NOTE: "📝 Note",
    TIP: "💡 Tip",
    IMPORTANT: "⭐ Important",
    WARNING: "⚠️ Warning",
    CAUTION: "🚫 Caution",
    SUCCESS: "✅ Success",
    INFO: "ℹ️ Info",
    DANGER: "🚫 Danger",
  };

  // Match blockquotes starting with [!TYPE]
  html = html.replace(
    /<blockquote>\s*<p>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|SUCCESS|INFO|DANGER)\]\s*(.*?)<\/p>\s*(.*?)<\/blockquote>/gis,
    (match, type, firstLine, rest) => {
      const calloutType = typeMap[type.toUpperCase()] || "info";
      const calloutTitle = titles[type.toUpperCase()] || "ℹ️ Info";
      const content = (firstLine + (rest || "")).trim();
      return `<div class="callout callout-${calloutType}"><strong style="display: block; margin-bottom: 8px;">${calloutTitle}</strong><div>${content}</div></div>`;
    },
  );

  // Match triple-colon syntax: :::type content :::
  html = html.replace(
    /<p>\s*:::(note|tip|warning|danger|info|important|caution|success)\s*(.*?)\s*:::\s*<\/p>/gis,
    (match, type, content) => {
      const calloutType = typeMap[type.toUpperCase()] || "info";
      const calloutTitle = titles[type.toUpperCase()] || "ℹ️ Info";
      return `<div class="callout callout-${calloutType}"><strong style="display: block; margin-bottom: 8px;">${calloutTitle}</strong><div>${content}</div></div>`;
    },
  );

  return html;
}

// Convert "- [x] / - [ ]" list items into checkbox task lists (GitHub GFM style).
// markdown-it has no task list support; the MDX path gets it via remark-gfm,
// which emits the same task-list-item markup this function produces.
export function convertTaskLists(html: string): string {
  return html.replace(
    /<li>(\s*<p>)?\s*\[([ xX])\]\s*/g,
    (_match, p, mark) =>
      `<li class="task-list-item">${p ?? ""}<input type="checkbox" class="task-list-item-checkbox" disabled${mark.toLowerCase() === "x" ? " checked" : ""}> `,
  );
}

export type { TocItem };

/**
 * Fragment renderer shared by the MDX <Slides> component so slot markdown
 * produces byte-identical HTML in both pipelines (D2: slots always render
 * through markdown-it, never nested JSX).
 */
export function createSlideFragmentRenderer(
  settings: Settings,
  mode: RenderMode,
): (markdown: string, headingIdPrefix: string) => string {
  return (markdown, headingIdPrefix) =>
    createMarkdownIt({
      settings,
      mode,
      slidePrefix: headingIdPrefix,
    }).render(markdown);
}

export interface MarkdownResult {
  html: string;
  frontmatter: Record<string, unknown>;
  toc: TocItem[];
}

export function renderCodeBlockWithToolbar(
  codeHtml: string,
  lang: string | null,
  rawCode: string,
  escapeHtml: (str: string) => string,
): string {
  const langClass = lang ? ` class="hljs language-${lang}"` : ' class="hljs"';
  const escapedRaw = escapeHtml(rawCode);
  return `<div class="code-block-wrapper"><div class="code-block-container" data-code="${escapedRaw}">
  <div class="code-block-toolbar">
    <button class="code-block-btn code-block-btn-copy" title="Copy code" aria-label="Copy code">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
      </svg>
    </button>
    <button class="code-block-btn code-block-btn-wrap" title="Wrap code" aria-label="Wrap code">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="m16 16-3 3 3 3"/>
        <path d="M3 12h14.5a1 1 0 0 1 0 7H13"/>
        <path d="M3 19h6"/>
        <path d="M3 5h18"/>
      </svg>
    </button>
    <button class="code-block-btn code-block-btn-fullscreen" title="Fullscreen" aria-label="Fullscreen">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="m15 15 6 6"/>
        <path d="m15 9 6-6"/>
        <path d="M21 16v5h-5"/>
        <path d="M21 8V3h-5"/>
        <path d="M3 16v5h5"/>
        <path d="m3 21 6-6"/>
        <path d="M3 8V3h5"/>
        <path d="M9 9 3 3"/>
      </svg>
    </button>
  </div>
  <pre><code${langClass}>${codeHtml}</code></pre>
</div></div>\n`;
}

/** Scrollable table wrapper + fullscreen button — shared with the MDX path. */
export const TABLE_OPEN_HTML =
  '<div class="table-wrapper"><div class="table-toolbar"><button class="table-btn-fullscreen" type="button" title="Fullscreen table" aria-label="Fullscreen table"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 15 6 6"/><path d="m15 9 6-6"/><path d="M21 16v5h-5"/><path d="M21 8V3h-5"/><path d="M3 16v5h5"/><path d="M9 9 3 3"/></svg></button></div><table>\n';
export const TABLE_CLOSE_HTML = "</table></div>\n";

/**
 * Upgrade remark-rendered `<table>` elements to the toolbar-wrapped variant
 * used by the markdown-it pipeline (MDX emits bare <table> tags).
 */
export function wrapTables(html: string): string {
  return html
    .replace(/<table>/g, TABLE_OPEN_HTML.trimEnd())
    .replace(/<\/table>/g, "</table></div>");
}

/**
 * Wrap a paragraph that contains only an image (optionally inside a link)
 * in a `<figure>`; an img `title` becomes a muted `<figcaption>`. Applies to
 * both pipelines — markdown-it and remark emit the same `<p><img></p>` shape.
 */
export function wrapStandaloneImages(html: string): string {
  return html.replace(
    /<p>\s*(<a[^>]*>)?\s*<img([^>]*)>\s*(<\/a>)?\s*<\/p>/g,
    (match, aOpen, imgAttrs, aClose) => {
      const title = imgAttrs.match(/\stitle="([^"]*)"/)?.[1];
      const caption = title ? `<figcaption>${title}</figcaption>` : "";
      return `<figure class="md-figure">${aOpen ?? ""}<img${imgAttrs}>${aClose ?? ""}${caption}</figure>`;
    },
  );
}

export interface MarkdownRenderOptions {
  /** "dynamic" (HTTP server) or "static" (export); defaults to "dynamic". */
  mode?: RenderMode;
}

interface CreateMarkdownItOptions {
  settings: Settings;
  mode: RenderMode;
  /**
   * When set, this instance renders slide slot fragments: heading ids get
   * this prefix plus a data-slide-heading marker (kept out of the page
   * TOC), and ```slide fences fall back to code blocks (no nested decks).
   */
  slidePrefix?: string;
}

// Create markdown-it instance with the shared highlight/table/callout rules.
function createMarkdownIt(opts: CreateMarkdownItOptions): MarkdownIt {
  // Per-page deck state; a fresh instance is built per render so the
  // counters never leak across pages.
  const deckState = { count: 0, usedIds: new Set<string>() };

  const renderSlideFragment = (markdown: string, headingIdPrefix: string) =>
    createMarkdownIt({
      settings: opts.settings,
      mode: opts.mode,
      slidePrefix: headingIdPrefix,
    }).render(markdown);

  const md = new MarkdownIt({
    html: true,
    linkify: true,
    typographer: true,
    highlight: (str: string, lang: string, attrs: string): string => {
      // Slide decks render to a presentation div. Disabled or nested decks
      // fall through to the plain code-block path.
      if (lang === "slide" && !opts.slidePrefix) {
        const html = renderSlideBlock(str, attrs ?? "", {
          settings: opts.settings,
          mode: opts.mode,
          deckIndex: ++deckState.count,
          usedIds: deckState.usedIds,
          renderFragment: renderSlideFragment,
        });
        if (html !== null) return html;
      }

      // Quiz blocks render to a <div> that the fence rule passes through
      if (lang === "quiz") {
        return renderQuizBlock(str);
      }

      // Learning content blocks (JSON fences + cloze text fence)
      if (lang === "flashcard") {
        return renderFlashcardBlock(str);
      }
      if (lang === "tabs") {
        return renderTabsBlock(str);
      }
      if (lang === "timeline") {
        return renderTimelineBlock(str);
      }
      if (lang === "cloze") {
        return renderClozeBlock(str);
      }

      // Mermaid diagrams render to SVG at render time via Pele: colors
      // come from --pele-* CSS variables, so the same markup adapts to the
      // active theme without a client-side re-render pass.
      if (lang === "mermaid") {
        const escaped = str.trim().replace(/</g, "&lt;").replace(/>/g, "&gt;");
        const diagram = renderMermaid(str);
        const chart = diagram.svg
          ? diagram.svg
          : `<div class="mermaid-error"><strong>Mermaid:</strong> ${md.utils.escapeHtml(diagram.error ?? "render error")}</div>`;
        return `<div class="mermaid-wrapper"><div class="mermaid-container">
  <div class="mermaid-toolbar">
    <button class="mermaid-btn mermaid-btn-chart" title="Chart view"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z"/><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/></svg></button>
    <button class="mermaid-btn mermaid-btn-code" title="Show code"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/></svg></button>
    <button class="mermaid-btn mermaid-btn-fullscreen" title="Fullscreen"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 15 6 6"/><path d="m15 9 6-6"/><path d="M21 16v5h-5"/><path d="M21 8V3h-5"/><path d="M3 16v5h5"/><path d="m3 21 6-6"/><path d="M3 8V3h5"/><path d="M9 9 3 3"/></svg></button>
  </div>
  <div class="mermaid-zoom-controls">
    <button class="mermaid-btn mermaid-btn-zoom-in" title="Zoom in"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
    <button class="mermaid-btn mermaid-btn-zoom-out" title="Zoom out"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><line x1="5" y1="12" x2="19" y2="12"/></svg></button>
  </div>
  <div class="mermaid-chart">
    <div class="mermaid">${chart}</div>
  </div>
  <pre class="mermaid-source"><code>${escaped}</code></pre>
</div></div>\n`;
      }

      // existing hljs logic — KEEP AS IS
      if (lang && hljs.getLanguage(lang)) {
        try {
          return renderCodeBlockWithToolbar(
            hljs.highlight(str, { language: lang }).value,
            lang,
            str,
            md.utils.escapeHtml,
          );
        } catch {
          // Fall through to plain text
        }
      }
      return renderCodeBlockWithToolbar(
        md.utils.escapeHtml(str),
        null,
        str,
        md.utils.escapeHtml,
      );
    },
  });

  md.use(markdownItAnchor, {
    permalink: false,
    slugify: opts.slidePrefix
      ? (s: string) => `${opts.slidePrefix}${slugify(s)}`
      : slugify,
    // Headings inside slide fragments get a marker so extractToc can keep
    // them out of the page TOC (D7).
    callback: opts.slidePrefix
      ? (token: Token) => {
          token.attrSet("data-slide-heading", "");
        }
      : undefined,
  });

  // Emit highlight() output verbatim. markdown-it's default fence/code_block
  // rules wrap the highlight result in another <pre><code> — that nests
  // <div> inside <pre> (invalid HTML) and doubles the padding from the
  // .markdown-body pre styles. Must be installed BEFORE mathPlugin, which
  // wraps rules.fence and delegates non-math blocks to the rule found here.
  md.renderer.rules.fence = (tokens, idx, options) => {
    const token = tokens[idx];
    const info = token.info ? token.info.trim() : "";
    const langName = info.split(/\s+/g)[0] ?? "";
    // Everything after the lang name is the attribute string (```slide
    // theme="dark" ...), forwarded to highlight() as the third argument.
    const attrs = info.slice(langName.length).trim();
    const highlighted = options.highlight
      ? options.highlight(token.content, langName, attrs) ||
        md.utils.escapeHtml(token.content)
      : md.utils.escapeHtml(token.content);
    if (/^<(?:pre|div)[\s>]/.test(highlighted)) {
      return `${highlighted}\n`;
    }
    return `<pre><code class="language-${md.utils.escapeHtml(langName)}">${highlighted}</code></pre>\n`;
  };
  md.renderer.rules.code_block = (tokens, idx, options) => {
    const token = tokens[idx];
    const highlighted = options.highlight
      ? options.highlight(token.content, "", "") ||
        md.utils.escapeHtml(token.content)
      : md.utils.escapeHtml(token.content);
    if (/^<(?:pre|div)[\s>]/.test(highlighted)) {
      return `${highlighted}\n`;
    }
    return `<pre><code>${highlighted}</code></pre>\n`;
  };

  // `bare` + the full gemoji map: `:shortcode:` only, no emoticon shortcuts
  // like `:)`, matching GitHub behavior.
  md.use(markdownItEmoji, { defs: emojiDefs });
  md.use(markdownItDeflist);
  md.use(markdownItFootnote);

  md.use(mathPlugin);

  // {{cN::answer}} cloze deletions and ==highlight== inline marks
  md.use(inlineMarksPlugin);

  // Wrap tables in a scrollable container for mobile responsiveness
  md.renderer.rules.table_open = () => TABLE_OPEN_HTML;
  md.renderer.rules.table_close = () => TABLE_CLOSE_HTML;

  return md;
}

export function renderMarkdown(
  content: string,
  settings: Settings,
  options?: MarkdownRenderOptions,
): MarkdownResult {
  // Parse frontmatter
  const parsed = matter(content);
  const frontmatter = parsed.data as Record<string, unknown>;

  // Render markdown
  const md = createMarkdownIt({
    settings,
    mode: options?.mode ?? "dynamic",
  });
  let html = md.render(parsed.content);

  // Convert GitHub-style callouts
  html = convertGithubCallouts(html);

  // Convert task list markers to checkboxes
  html = convertTaskLists(html);

  // Wrap standalone images in centered figures
  html = wrapStandaloneImages(html);

  // <details>/<summary> arrive as raw HTML blocks, so render inline markup
  // (code, bold, math) inside the summary title.
  html = renderSummaryMarkdown(html);

  // Extract TOC from rendered HTML
  const toc = extractToc(html);

  return { html, frontmatter, toc };
}

// For V1 compatibility - simple render without frontmatter extraction
export function renderMarkdownSimple(content: string): string {
  const md = createMarkdownIt({
    settings: SettingsSchema.parse({}),
    mode: "dynamic",
  });
  let html = md.render(content);

  // Convert GitHub-style callouts
  html = convertGithubCallouts(html);

  // Convert task list markers to checkboxes
  html = convertTaskLists(html);

  // Wrap standalone images in centered figures
  html = wrapStandaloneImages(html);

  html = renderSummaryMarkdown(html);

  return html;
}

// Markdown slides: ```slide fenced blocks embed a presentation inside a
// page. Slides are separated by `---` lines; per-slide overrides, named
// slots and speaker notes are declared with HTML comments so the source
// stays clean when rendered as plain Markdown on GitHub.
//
// The parser is pure (no markdown-it, no React) so the renderer, the
// validator, the search index and the llms generator all share one source
// of truth. Rendering receives a `renderFragment` callback instead of
// importing the markdown pipeline, which keeps this module free of
// circular imports and unit-testable.
import { blockError } from "./content-blocks.js";
import type { RenderMode } from "../types.js";
import type { Settings } from "../settings/index.js";

export const SLIDE_THEMES = [
  "auto",
  "academic",
  "dark",
  "editorial",
  "corporate",
  "developer",
] as const;
export const SLIDE_RATIOS = ["16:9", "4:3"] as const;
export const SLIDE_LAYOUTS = [
  "default",
  "cover",
  "section",
  "center",
  "two-cols",
  "three-cols",
  "image-left",
  "image-right",
  "media",
  "quote",
  "full",
] as const;
export const SLIDE_TRANSITIONS = ["none", "fade", "slide", "zoom"] as const;
export const SLIDE_SPLITS = ["1:1", "2:1", "1:2"] as const;
export const SLIDE_VALIGNS = ["top", "center", "bottom"] as const;
export const SLIDE_NOTES_POLICIES = ["auto", "include", "strip"] as const;

export type SlideTheme = (typeof SLIDE_THEMES)[number];
export type SlideRatio = (typeof SLIDE_RATIOS)[number];
export type SlideLayout = (typeof SLIDE_LAYOUTS)[number];
export type SlideTransition = (typeof SLIDE_TRANSITIONS)[number];
export type SlideSplit = (typeof SLIDE_SPLITS)[number];
export type SlideValign = (typeof SLIDE_VALIGNS)[number];
export type SlideNotesPolicy = (typeof SLIDE_NOTES_POLICIES)[number];

/** Named content regions each layout exposes. Content before the first
 * `<!-- slot ... -->` marker always lands in `default`. */
export const LAYOUT_SLOTS: Record<SlideLayout, readonly string[]> = {
  default: ["default"],
  cover: ["default"],
  section: ["default"],
  center: ["default"],
  "two-cols": ["default", "left", "right"],
  "three-cols": ["default", "left", "middle", "right"],
  "image-left": ["default", "body", "media"],
  "image-right": ["default", "body", "media"],
  media: ["default", "media"],
  quote: ["default"],
  full: ["default"],
};

/** Vertical anchor applied when a slide does not declare `valign`. Sparse
 * slides read better centered; in column layouts the header band stays on
 * top and each column centers in the space below it. */
export const LAYOUT_VALIGN: Record<SlideLayout, SlideValign> = {
  default: "center",
  cover: "center",
  section: "center",
  center: "center",
  "two-cols": "center",
  "three-cols": "center",
  "image-left": "center",
  "image-right": "center",
  media: "top",
  quote: "center",
  full: "top",
};

/** Logical canvas each deck is laid out on before uniform scaling. */
export const RATIO_CANVAS: Record<SlideRatio, [number, number]> = {
  "16:9": [1280, 720],
  "4:3": [1024, 768],
};

const FENCE_ATTRS = new Set([
  "id",
  "title",
  "footer",
  "theme",
  "ratio",
  "layout",
  "transition",
  "numbers",
  "valign",
  "fit",
]);
const DIRECTIVE_ATTRS = new Set([
  "layout",
  "transition",
  "split",
  "numbers",
  "valign",
  "fit",
]);
const DECK_ONLY_DIRECTIVE_ATTRS = new Set(["theme", "ratio"]);

export type SlideDiagnosticCode =
  | "invalid-attribute"
  | "unknown-attribute"
  | "deck-only-attribute"
  | "invalid-value"
  | "invalid-id"
  | "unclosed-fence"
  | "setext-separator"
  | "empty-slide"
  | "misplaced-directive"
  | "slot-after-notes"
  | "unknown-slot"
  | "duplicate-slot"
  | "misplaced-split";

export interface SlideDiagnostic {
  severity: "error" | "warning";
  code: SlideDiagnosticCode;
  message: string;
  /** 0-based line, relative to the first line of the fence body. */
  line: number;
}

export interface SlideSlot {
  name: string;
  source: string;
  /** 0-based line of the `<!-- slot ... -->` marker (slide start for default). */
  line: number;
}

export interface ParsedSlide {
  /** 1-based position in the deck. */
  index: number;
  /** 0-based line where the slide's content begins within the body. */
  line: number;
  directive: Record<string, string>;
  /** Slots in encounter order; duplicate markers produce separate parts. */
  slots: SlideSlot[];
  /** Raw markdown of speaker notes, or null when absent/empty. */
  notes: string | null;
}

export interface SlideDeckConfig {
  id?: string;
  title?: string;
  footer?: string;
  theme: SlideTheme;
  ratio: SlideRatio;
  layout: SlideLayout;
  transition: SlideTransition;
  numbers: boolean;
  /** Deck-level valign override; undefined falls back to LAYOUT_VALIGN. */
  valign?: SlideValign;
  fit: boolean;
}

export interface ParsedSlideDeck {
  fenceAttrs: Record<string, string>;
  slides: ParsedSlide[];
  diagnostics: SlideDiagnostic[];
}

// ---------------------------------------------------------------------------
// Low-level scans
// ---------------------------------------------------------------------------

/**
 * Track nested fenced code blocks inside a slide fence body. Unlike
 * `fencedCodeLines` the close rule matches CommonMark exactly: same marker
 * char, at least the opening length, and a whitespace-only tail, so a
 * ```js line inside a fence does not close it.
 */
interface NestedFenceScan {
  /** Line indices covered by a nested fence (marker and content lines). */
  fenced: Set<number>;
  /** Opening line of a fence that never closed, -1 when all closed. */
  unclosedStart: number;
  unclosedChar: string;
  unclosedLen: number;
}

function scanNestedFences(lines: string[]): NestedFenceScan {
  const fenced = new Set<number>();
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  let openLine = -1;

  lines.forEach((line, i) => {
    const m = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (inFence) {
      fenced.add(i);
      if (
        m &&
        m[1][0] === fenceChar &&
        m[1].length >= fenceLen &&
        m[2].trim() === ""
      ) {
        inFence = false;
      }
      return;
    }
    if (m) {
      inFence = true;
      fenceChar = m[1][0];
      fenceLen = m[1].length;
      openLine = i;
      fenced.add(i);
    }
  });

  return {
    fenced,
    unclosedStart: inFence ? openLine : -1,
    unclosedChar: fenceChar,
    unclosedLen: fenceLen,
  };
}

const SLIDE_DIRECTIVE_RE = /^\s*<!--\s*slide\b([\s\S]*?)-->\s*$/;
const SLIDE_DIRECTIVE_ANYWHERE_RE = /^\s*<!--\s*slide\b/;
const NOTES_MARKER_RE = /^\s*<!--\s*notes\s*-->\s*$/;
const SLOT_MARKER_RE = /^\s*<!--\s*slot\s+([a-z][a-z0-9-]*)\s*-->\s*$/;
const SEPARATOR_RE = /^\s*---\s*$/;
const FULL_LINE_COMMENT_RE = /^\s*<!--[\s\S]*-->\s*$/;
const HTML_TAG_RE = /<[^>]+>/g;

// ---------------------------------------------------------------------------
// Attribute grammar (shared by fence info string and slide directives)
// ---------------------------------------------------------------------------

// attributes := (name "=" value)* ; name := [a-z][a-z0-9-]* ;
// value := '"' [^"]* '"' | [A-Za-z0-9:._-]+
const ATTR_TOKEN_RE =
  /\s*([a-z][a-z0-9-]*)=(?:"([^"]*)"|([A-Za-z0-9:._-]+))/y;

export function parseAttributes(
  input: string,
  line = 0,
): { attrs: Record<string, string>; diagnostics: SlideDiagnostic[] } {
  const attrs: Record<string, string> = {};
  const diagnostics: SlideDiagnostic[] = [];
  let pos = 0;
  while (pos < input.length) {
    while (pos < input.length && /\s/.test(input[pos])) pos++;
    if (pos >= input.length) break;
    ATTR_TOKEN_RE.lastIndex = pos;
    const m = ATTR_TOKEN_RE.exec(input);
    if (!m) {
      diagnostics.push({
        severity: "warning",
        code: "invalid-attribute",
        message: `Cannot parse attribute "${input.slice(pos).trim().split(/\s+/)[0]}"`,
        line,
      });
      break;
    }
    attrs[m[1]] = m[2] ?? m[3]!;
    pos = ATTR_TOKEN_RE.lastIndex;
  }
  return { attrs, diagnostics };
}

// ---------------------------------------------------------------------------
// Slide splitting
// ---------------------------------------------------------------------------

export interface SlidePart {
  text: string;
  /** 0-based line of the part's first line within the body. */
  line: number;
}

/**
 * Split a slide fence body on `---` separator lines that sit outside nested
 * code fences. Leading/trailing separators are dropped silently; empty
 * slides between separators produce a warning. A separator that directly
 * follows a text line is still a separator but earns a setext warning.
 */
export function splitSlides(body: string): {
  parts: SlidePart[];
  diagnostics: SlideDiagnostic[];
} {
  const lines = body.split("\n");
  const scan = scanNestedFences(lines);
  const diagnostics: SlideDiagnostic[] = [];

  const raw: { lines: string[]; start: number }[] = [];
  let cur: string[] = [];
  let curStart = 0;
  for (let i = 0; i < lines.length; i++) {
    if (!scan.fenced.has(i) && SEPARATOR_RE.test(lines[i])) {
      const prev = i > 0 ? lines[i - 1] : "";
      if (prev.trim() !== "" && !FULL_LINE_COMMENT_RE.test(prev)) {
        diagnostics.push({
          severity: "warning",
          code: "setext-separator",
          message:
            'Slide separator directly follows a text line (looks like a setext heading); add a blank line before "---"',
          line: i,
        });
      }
      raw.push({ lines: cur, start: curStart });
      cur = [];
      curStart = i + 1;
    } else {
      cur.push(lines[i]);
    }
  }
  raw.push({ lines: cur, start: curStart });

  const parts: SlidePart[] = [];
  raw.forEach((part, k) => {
    const text = part.lines.join("\n");
    if (text.trim() === "") {
      // Leading or trailing separators are ignored silently; empty slides
      // between separators are dropped with a warning.
      if (k !== 0 && k !== raw.length - 1) {
        diagnostics.push({
          severity: "warning",
          code: "empty-slide",
          message: "Empty slide removed",
          line: part.start,
        });
      }
      return;
    }
    parts.push({ text, line: part.start });
  });

  return { parts, diagnostics };
}

// ---------------------------------------------------------------------------
// Slide parsing
// ---------------------------------------------------------------------------

export function parseSlide(
  raw: string,
  index: number,
  line: number,
): { slide: ParsedSlide; diagnostics: SlideDiagnostic[] } {
  const diagnostics: SlideDiagnostic[] = [];
  const lines = raw.split("\n");
  const { fenced } = scanNestedFences(lines);

  // A directive is only valid on the first non-empty, non-fenced line.
  let directive: Record<string, string> = {};
  let directiveLine = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === "") continue;
    const m = fenced.has(i) ? null : SLIDE_DIRECTIVE_RE.exec(lines[i]);
    if (m) {
      directiveLine = i;
      const parsed = parseAttributes(m[1], line + i);
      directive = parsed.attrs;
      diagnostics.push(...parsed.diagnostics);
      for (const name of Object.keys(parsed.attrs)) {
        if (DECK_ONLY_DIRECTIVE_ATTRS.has(name)) {
          diagnostics.push({
            severity: "warning",
            code: "deck-only-attribute",
            message: `"${name}" only applies at deck level; ignored in slide directive`,
            line: line + i,
          });
        } else if (!DIRECTIVE_ATTRS.has(name)) {
          diagnostics.push({
            severity: "warning",
            code: "unknown-attribute",
            message: `Unknown slide directive attribute "${name}"`,
            line: line + i,
          });
        }
      }
    }
    break;
  }

  // A directive comment anywhere else is an ordinary HTML comment, but the
  // author should know it does nothing.
  for (let i = 0; i < lines.length; i++) {
    if (i === directiveLine || fenced.has(i)) continue;
    if (SLIDE_DIRECTIVE_ANYWHERE_RE.test(lines[i])) {
      diagnostics.push({
        severity: "warning",
        code: "misplaced-directive",
        message: "Slide directive only applies on the first line of a slide",
        line: line + i,
      });
    }
  }

  // Speaker notes: everything after the <!-- notes --> marker to the end of
  // the slide. Slot markers inside notes are notes content with a warning.
  let notesLine = -1;
  for (let i = 0; i < lines.length; i++) {
    if (fenced.has(i)) continue;
    if (NOTES_MARKER_RE.test(lines[i])) {
      notesLine = i;
      break;
    }
  }
  const contentEnd = notesLine === -1 ? lines.length : notesLine;
  let notes: string | null = null;
  if (notesLine !== -1) {
    const rawNotes = lines.slice(notesLine + 1).join("\n").trim();
    notes = rawNotes === "" ? null : rawNotes;
    for (let i = notesLine + 1; i < lines.length; i++) {
      if (!fenced.has(i) && SLOT_MARKER_RE.test(lines[i])) {
        diagnostics.push({
          severity: "warning",
          code: "slot-after-notes",
          message: "Slot marker after <!-- notes --> is part of the notes",
          line: line + i,
        });
      }
    }
  }

  // Slot markers split the content part; everything before the first marker
  // belongs to the "default" slot.
  const slots: SlideSlot[] = [];
  let curName = "default";
  let cur: string[] = [];
  let markerLine = line;
  const flush = () => {
    slots.push({
      name: curName,
      source: cur.join("\n").trim(),
      line: markerLine,
    });
    cur = [];
  };
  for (let i = 0; i < contentEnd; i++) {
    const m = fenced.has(i) ? null : SLOT_MARKER_RE.exec(lines[i]);
    if (m) {
      flush();
      curName = m[1];
      markerLine = line + i;
      continue;
    }
    // The directive line configures the slide; it is not slot content.
    if (i === directiveLine) continue;
    cur.push(lines[i]);
  }
  flush();

  return {
    slide: {
      index,
      line,
      directive,
      slots,
      notes,
    },
    diagnostics,
  };
}

export function parseSlideBlock(body: string, info: string): ParsedSlideDeck {
  const diagnostics: SlideDiagnostic[] = [];
  const { attrs: fenceAttrs, diagnostics: attrDiags } = parseAttributes(info);
  diagnostics.push(...attrDiags);
  for (const name of Object.keys(fenceAttrs)) {
    if (!FENCE_ATTRS.has(name)) {
      diagnostics.push({
        severity: "warning",
        code: "unknown-attribute",
        message: `Unknown slide attribute "${name}"`,
        line: 0,
      });
    }
  }

  // A nested fence still open at the end of the body means its closing line
  // terminated the slide fence instead (early close).
  const scan = scanNestedFences(body.split("\n"));
  if (scan.unclosedStart !== -1) {
    diagnostics.push({
      severity: "error",
      code: "unclosed-fence",
      message:
        `Nested fence opened on body line ${scan.unclosedStart + 1} never closes, so it closed the slide fence early; ` +
        "use a longer outer fence (e.g. ````) or ~~~ for the slide block",
      line: scan.unclosedStart,
    });
  }

  const { parts, diagnostics: splitDiags } = splitSlides(body);
  diagnostics.push(...splitDiags);

  const slides: ParsedSlide[] = [];
  for (const part of parts) {
    const { slide, diagnostics: sd } = parseSlide(
      part.text,
      slides.length + 1,
      part.line,
    );
    diagnostics.push(...sd);
    slides.push(slide);
  }

  return { fenceAttrs, slides, diagnostics };
}

// ---------------------------------------------------------------------------
// Config resolution (directive > fence > settings > built-in default)
// ---------------------------------------------------------------------------

/** Structural subset of Settings["slides"] used for deck resolution. */
export interface SlideSettingsDefaults {
  theme: SlideTheme;
  ratio: SlideRatio;
  layout: SlideLayout;
  transition: SlideTransition;
  valign?: SlideValign;
  fit?: boolean;
}

function pickEnum<T extends string>(
  value: string | undefined,
  allowed: readonly T[],
  name: string,
  line: number,
  diagnostics: SlideDiagnostic[],
): T | undefined {
  if (value === undefined) return undefined;
  if ((allowed as readonly string[]).includes(value)) return value as T;
  diagnostics.push({
    severity: "error",
    code: "invalid-value",
    message: `Invalid ${name} "${value}" (expected: ${allowed.join(", ")})`,
    line,
  });
  return undefined;
}

function pickBool(
  value: string | undefined,
  name: string,
  line: number,
  diagnostics: SlideDiagnostic[],
): boolean | undefined {
  if (value === undefined) return undefined;
  if (value === "true") return true;
  if (value === "false") return false;
  diagnostics.push({
    severity: "error",
    code: "invalid-value",
    message: `Invalid ${name} "${value}" (expected: true, false)`,
    line,
  });
  return undefined;
}

export function resolveDeckConfig(
  fenceAttrs: Record<string, string>,
  defaults: SlideSettingsDefaults,
): { config: SlideDeckConfig; diagnostics: SlideDiagnostic[] } {
  const diagnostics: SlideDiagnostic[] = [];
  if (fenceAttrs.id !== undefined && !/^[a-z0-9-]+$/.test(fenceAttrs.id)) {
    diagnostics.push({
      severity: "error",
      code: "invalid-id",
      message: `Invalid slide id "${fenceAttrs.id}" (must match ^[a-z0-9-]+$)`,
      line: 0,
    });
  }
  return {
    config: {
      id: fenceAttrs.id,
      title: fenceAttrs.title,
      footer: fenceAttrs.footer,
      theme:
        pickEnum(fenceAttrs.theme, SLIDE_THEMES, "theme", 0, diagnostics) ??
        defaults.theme,
      ratio:
        pickEnum(fenceAttrs.ratio, SLIDE_RATIOS, "ratio", 0, diagnostics) ??
        defaults.ratio,
      layout:
        pickEnum(fenceAttrs.layout, SLIDE_LAYOUTS, "layout", 0, diagnostics) ??
        defaults.layout,
      transition:
        pickEnum(
          fenceAttrs.transition,
          SLIDE_TRANSITIONS,
          "transition",
          0,
          diagnostics,
        ) ?? defaults.transition,
      numbers:
        pickBool(fenceAttrs.numbers, "numbers", 0, diagnostics) ?? false,
      valign:
        pickEnum(fenceAttrs.valign, SLIDE_VALIGNS, "valign", 0, diagnostics) ??
        defaults.valign,
      fit:
        pickBool(fenceAttrs.fit, "fit", 0, diagnostics) ?? defaults.fit ?? false,
    },
    diagnostics,
  };
}

export interface ResolvedSlide {
  layout: SlideLayout;
  transition: SlideTransition;
  split: SlideSplit;
  numbers: boolean;
  valign: SlideValign;
  fit: boolean;
  /** Merged slot source per declared slot name of the resolved layout. */
  slots: Record<string, string>;
  diagnostics: SlideDiagnostic[];
}

export function resolveSlideConfig(
  slide: ParsedSlide,
  deck: SlideDeckConfig,
): ResolvedSlide {
  const diagnostics: SlideDiagnostic[] = [];
  const layout =
    pickEnum(
      slide.directive.layout,
      SLIDE_LAYOUTS,
      "layout",
      slide.line,
      diagnostics,
    ) ?? deck.layout;
  const transition =
    pickEnum(
      slide.directive.transition,
      SLIDE_TRANSITIONS,
      "transition",
      slide.line,
      diagnostics,
    ) ?? deck.transition;

  let split: SlideSplit = "1:1";
  const splitValue = pickEnum(
    slide.directive.split,
    SLIDE_SPLITS,
    "split",
    slide.line,
    diagnostics,
  );
  if (splitValue !== undefined) {
    if (layout === "two-cols") {
      split = splitValue;
    } else {
      diagnostics.push({
        severity: "warning",
        code: "misplaced-split",
        message: '"split" only applies to the two-cols layout; ignored',
        line: slide.line,
      });
    }
  }

  const numbers =
    pickBool(slide.directive.numbers, "numbers", slide.line, diagnostics) ??
    deck.numbers;

  const valign =
    pickEnum(
      slide.directive.valign,
      SLIDE_VALIGNS,
      "valign",
      slide.line,
      diagnostics,
    ) ??
    deck.valign ??
    LAYOUT_VALIGN[layout];

  const fit =
    pickBool(slide.directive.fit, "fit", slide.line, diagnostics) ?? deck.fit;

  const valid = LAYOUT_SLOTS[layout];
  const slots: Record<string, string> = {};
  const seen = new Set<string>();
  for (const part of slide.slots) {
    let name = part.name;
    if (!valid.includes(name)) {
      diagnostics.push({
        severity: "warning",
        code: "unknown-slot",
        message: `Unknown slot "${name}" for layout "${layout}"; content merged into default`,
        line: part.line,
      });
      name = "default";
    }
    if (seen.has(name)) {
      diagnostics.push({
        severity: "warning",
        code: "duplicate-slot",
        message: `Duplicate slot "${name}"; content appended`,
        line: part.line,
      });
    }
    seen.add(name);
    slots[name] = slots[name] ? `${slots[name]}\n\n${part.source}` : part.source;
  }

  return { layout, transition, split, numbers, valign, fit, slots, diagnostics };
}

// ---------------------------------------------------------------------------
// Whole-file helpers (search index, llms corpus)
// ---------------------------------------------------------------------------

export interface SlideFenceRange {
  openLine: number;
  info: string;
  /** First body line index. */
  bodyStart: number;
  /** One past the last body line index (the close line, or EOF). */
  bodyEnd: number;
  /** Close marker line index, or -1 when the fence runs to EOF. */
  closeLine: number;
}

/**
 * Find top-level ```slide / ~~~slide fences in raw markdown. Fences inside
 * other fences (doc examples) are ignored; the close rule follows
 * CommonMark (same char, at least the opening length, whitespace-only
 * tail), so a ```js line inside a slide fence does not close it.
 */
export function findSlideFences(content: string): SlideFenceRange[] {
  const lines = content.split("\n");
  const ranges: SlideFenceRange[] = [];
  let i = 0;
  while (i < lines.length) {
    const m = lines[i].match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (!m) {
      i++;
      continue;
    }
    const char = m[1][0];
    const len = m[1].length;
    const info = m[2].trim();
    let close = -1;
    for (let j = i + 1; j < lines.length; j++) {
      const cm = lines[j].match(/^\s*(`{3,}|~{3,})(.*)$/);
      if (
        cm &&
        cm[1][0] === char &&
        cm[1].length >= len &&
        cm[2].trim() === ""
      ) {
        close = j;
        break;
      }
    }
    const bodyEnd = close === -1 ? lines.length : close;
    if (info.split(/\s+/)[0] === "slide") {
      ranges.push({
        openLine: i,
        info: info.slice("slide".length).trim(),
        bodyStart: i + 1,
        bodyEnd,
        closeLine: close,
      });
    }
    if (close === -1) break;
    i = close + 1;
  }
  return ranges;
}

/**
 * Plain text of every slot in a slide fence body: no notes, no HTML
 * comments, markdown source kept for the search index pipeline to strip.
 */
export function slideDeckText(body: string): string {
  const { slides } = parseSlideBlock(body, "");
  const out: string[] = [];
  for (const slide of slides) {
    for (const slot of slide.slots) {
      const text = slot.source.replace(/<!--[\s\S]*?-->/g, " ").trim();
      if (text) out.push(text);
    }
  }
  return out.join("\n");
}

/** Remove the notes section of every slide in every ```slide fence. */
export function stripSlideNotes(markdown: string): string {
  const lines = markdown.split("\n");
  const remove = new Set<number>();
  for (const fence of findSlideFences(markdown)) {
    const bodyLines = lines.slice(fence.bodyStart, fence.bodyEnd);
    const scan = scanNestedFences(bodyLines);
    let stripping = false;
    for (let i = 0; i < bodyLines.length; i++) {
      if (!scan.fenced.has(i) && SEPARATOR_RE.test(bodyLines[i])) {
        stripping = false;
      }
      if (!scan.fenced.has(i) && NOTES_MARKER_RE.test(bodyLines[i])) {
        stripping = true;
      }
      if (stripping) remove.add(fence.bodyStart + i);
    }
  }
  if (remove.size === 0) return markdown;
  return lines.filter((_, i) => !remove.has(i)).join("\n");
}

// ---------------------------------------------------------------------------
// HTML renderer
// ---------------------------------------------------------------------------

export interface SlideRenderContext {
  settings: Settings;
  mode: RenderMode;
  /** 1-based deck number within the page; feeds the default `slides-N` id. */
  deckIndex: number;
  /** Deck ids already emitted on this page (collision suffixing). */
  usedIds: Set<string>;
  /**
   * Render a markdown fragment with the full pipeline (highlight, math,
   * mermaid, content blocks). Heading ids get `headingIdPrefix` and a
   * `data-slide-heading` marker so the page TOC skips them.
   */
  renderFragment: (markdown: string, headingIdPrefix: string) => string;
}

export function shouldEmitNotes(
  policy: SlideNotesPolicy,
  mode: RenderMode,
): boolean {
  if (policy === "include") return true;
  if (policy === "strip") return false;
  return mode === "dynamic";
}

/**
 * Rendering context shared with the MDX <Slides> component. renderMdx sets
 * it around the synchronous renderToStaticMarkup call, so module state
 * never crosses page renders.
 */
export interface SlidesRuntime {
  settings: Settings;
  mode: RenderMode;
  usedIds: Set<string>;
  renderFragment: (markdown: string, headingIdPrefix: string) => string;
}

let slidesRuntime: SlidesRuntime | null = null;

export function setSlidesRuntime(runtime: SlidesRuntime | null): void {
  slidesRuntime = runtime;
}

export function getSlidesRuntime(): SlidesRuntime | null {
  return slidesRuntime;
}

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

const DECK_ICONS = {
  prev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
  next: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
  list: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></svg>',
  notes:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>',
  presenter:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="7" r="3.6"/><path d="M3.5 20.5v-1a6.5 6.5 0 0 1 13 0v1"/><circle cx="18.5" cy="4.5" r="1.6" fill="currentColor" stroke="none"/></svg>',
  overview:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>',
  more: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>',
  fullscreen:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 15 6 6"/><path d="m15 9 6-6"/><path d="M21 16v5h-5"/><path d="M21 8V3h-5"/><path d="M3 16v5h5"/><path d="m3 21 6-6"/><path d="M3 8V3h5"/><path d="M9 9 3 3"/></svg>',
};

/** Text of the first heading in rendered HTML (strip tags + entities). */
function firstHeadingText(html: string): string {
  const m = /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/.exec(html);
  if (!m) return "";
  return m[1]
    .replace(HTML_TAG_RE, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Render a ```slide fence body to a presentation. Returns null when
 * `settings.slides.enabled` is false so the caller falls back to a plain
 * code block. Unexpected failures degrade to .content-block-error, same as
 * the other content blocks.
 */
export function renderSlideBlock(
  body: string,
  info: string,
  ctx: SlideRenderContext,
): string | null {
  const slideSettings = ctx.settings.slides;
  if (!slideSettings.enabled) return null;
  try {
    const parsed = parseSlideBlock(body, info);
    const { config: deck } = resolveDeckConfig(
      parsed.fenceAttrs,
      slideSettings,
    );

    // Deck id: explicit valid id wins, otherwise `slides-N`; usedIds keeps
    // ids unique across decks on the same page.
    const baseId =
      deck.id !== undefined && /^[a-z0-9-]+$/.test(deck.id)
        ? deck.id
        : `slides-${ctx.deckIndex}`;
    let deckId = baseId;
    let suffix = 2;
    while (ctx.usedIds.has(deckId)) deckId = `${baseId}-${suffix++}`;
    ctx.usedIds.add(deckId);

    const emitNotes = shouldEmitNotes(slideSettings.notes, ctx.mode);
    const count = parsed.slides.length;

    const sections: string[] = [];
    let anyNotes = false;
    let firstHeading = "";
    for (const slide of parsed.slides) {
      const resolved = resolveSlideConfig(slide, deck);
      const prefix = `${deckId}-${slide.index}-`;
      const hasTop = Boolean((resolved.slots.default ?? "").trim());
      const slotDivs = LAYOUT_SLOTS[resolved.layout]
        .filter((name) => (resolved.slots[name] ?? "").trim())
        .map(
          (name) =>
            `          <div class="mdsvr-slot mdsvr-slot-${name}">\n${ctx.renderFragment(resolved.slots[name] ?? "", prefix)}          </div>`,
        )
        .join("\n");

      const notesHtml =
        emitNotes && slide.notes
          ? `        <template class="mdsvr-slide-notes">${ctx.renderFragment(slide.notes, `${prefix}notes-`)}</template>\n`
          : "";
      if (notesHtml) anyNotes = true;

      const footerHtml = deck.footer
        ? `        <div class="mdsvr-slide-footer">${escapeHtml(deck.footer)}</div>\n`
        : "";
      const numberHtml = resolved.numbers
        ? `        <span class="mdsvr-slide-number">${slide.index}</span>\n`
        : "";
      const splitAttr =
        resolved.layout === "two-cols"
          ? ` data-split="${resolved.split}"`
          : "";
      const fitAttr = resolved.fit ? ` data-fit="true"` : "";

      const section = `      <section class="mdsvr-slide mdsvr-layout-${resolved.layout}${hasTop ? "" : " mdsvr-no-top"}" id="${deckId}-${slide.index}"
               data-index="${slide.index}" data-transition="${resolved.transition}" data-valign="${resolved.valign}"${splitAttr}${fitAttr}
               role="group" aria-roledescription="slide" aria-label="${slide.index} / ${count}">
        <div class="mdsvr-slide-body">
${slotDivs}
        </div>
${footerHtml}${numberHtml}${notesHtml}      </section>`;
      if (slide.index === 1) firstHeading = firstHeadingText(section);
      sections.push(section);
    }

    const title = deck.title ?? (firstHeading || "Presentation");
    const hasNotes = emitNotes && anyNotes;

    const presenterBtn = hasNotes
      ? `      <button type="button" class="mdsvr-deck-notes-toggle" aria-pressed="false" aria-controls="${deckId}-notes" aria-label="Toggle speaker notes" title="Speaker notes (N)">${DECK_ICONS.notes}</button>
      <button type="button" class="mdsvr-deck-presenter" aria-label="Open presenter view" title="Presenter view (S)">${DECK_ICONS.presenter}</button>\n`
      : "";
    const notesPanel = hasNotes
      ? `  <div class="mdsvr-deck-notes-panel" id="${deckId}-notes" hidden></div>\n`
      : "";

    return `<div class="mdsvr-presentation mdsvr-slide-theme-${deck.theme}" id="${deckId}"
     data-ratio="${deck.ratio}" data-transition="${deck.transition}" data-count="${count}"${hasNotes ? ' data-notes="true"' : ""}
     role="region" aria-roledescription="carousel" aria-label="${escapeHtml(title)}" tabindex="0">
  <div class="mdsvr-deck-viewport">
    <div class="mdsvr-deck-stage">
${sections.join("\n")}
    </div>
    <div class="mdsvr-deck-controls">
      <button type="button" class="mdsvr-deck-prev" aria-label="Previous slide" title="Previous slide (←)">${DECK_ICONS.prev}</button>
      <button type="button" class="mdsvr-deck-goto" aria-label="Go to slide" title="Go to slide (G)"><span class="mdsvr-deck-counter" aria-live="polite">1 / ${count}</span></button>
      <button type="button" class="mdsvr-deck-next" aria-label="Next slide" title="Next slide (→)">${DECK_ICONS.next}</button>
      <button type="button" class="mdsvr-deck-overview" aria-label="Slide overview" title="Slide overview (O)">${DECK_ICONS.overview}</button>
      <button type="button" class="mdsvr-deck-list" aria-pressed="false" aria-label="Toggle list view" title="List view">${DECK_ICONS.list}</button>
${presenterBtn}      <button type="button" class="mdsvr-deck-fullscreen" aria-label="Toggle fullscreen" title="Fullscreen (F)">${DECK_ICONS.fullscreen}</button>
      <button type="button" class="mdsvr-deck-more" aria-label="More options" aria-haspopup="menu" title="More options">${DECK_ICONS.more}</button>
    </div>
  </div>
${notesPanel}</div>\n`;
  } catch (err) {
    return blockError(
      "slide",
      err instanceof Error ? err.message : String(err),
    );
  }
}

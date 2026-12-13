/**
 * Shared "On this page" TOC extraction from rendered HTML.
 *
 * Heading markup differs between pipelines: markdown-it emits plain inline
 * HTML while the MDX pipeline wraps heading text in an autolink anchor, and
 * inline math emits nested KaTeX spans. Extracting with a tag-free regex
 * drops any heading containing markup, so this walks the inner HTML with a
 * balanced-span scan instead.
 */
export interface TocItem {
  level: number;
  text: string;
  /** Inline HTML of the heading label (katex, code, strong); used by renderToc. */
  html?: string;
  slug: string;
  children?: TocItem[];
}

const ENTITY_MAP: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
  "&nbsp;": " ",
};

function decodeEntities(text: string): string {
  return text.replace(
    /&(?:amp|lt|gt|quot|nbsp|#39|#x27);/g,
    (entity) => ENTITY_MAP[entity] ?? entity,
  );
}

/**
 * Replace every root `<span class="katex">…</span>` with the TeX source from
 * its `<annotation>` element. KaTeX emits the expression three times
 * (MathML, annotation, and the visual katex-html span), so keeping all text
 * would duplicate it. The root span is located via depth counting because
 * the inner markup nests arbitrarily.
 */
function replaceKatex(inner: string): string {
  const rootRe = /<span class="katex">/g;
  const tagRe = /<span\b[^>]*>|<\/span>/g;
  let out = "";
  let last = 0;
  let m: RegExpExecArray | null;

  while ((m = rootRe.exec(inner)) !== null) {
    out += inner.slice(last, m.index);
    tagRe.lastIndex = m.index + m[0].length;
    let depth = 1;
    let end = -1;
    let tag: RegExpExecArray | null;
    while ((tag = tagRe.exec(inner)) !== null) {
      depth += tag[0] === "</span>" ? -1 : 1;
      if (depth === 0) {
        end = tag.index + tag[0].length;
        break;
      }
    }
    if (end === -1) {
      // Unbalanced markup — keep the raw text and continue.
      out += m[0];
      last = m.index + m[0].length;
      continue;
    }
    const block = inner.slice(m.index, end);
    const annotation = /<annotation[^>]*>([\s\S]*?)<\/annotation>/.exec(block);
    out += annotation ? annotation[1] : "";
    last = end;
    rootRe.lastIndex = end;
  }
  out += inner.slice(last);
  return out;
}

/**
 * Drop aria-hidden anchors injected by rehype-autolink-headings (MDX), then
 * unwrap any remaining anchors so heading labels never nest <a> inside the
 * TOC's own link.
 */
function stripAnchors(html: string): string {
  let out = html.replace(
    /<a\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/a>/g,
    "",
  );
  out = out.replace(/<a\b[^>]*>([\s\S]*?)<\/a>/g, "$1");
  return out;
}

/** Plain-text form of a heading's inner HTML, suitable for TOC labels. */
function headingText(inner: string): string {
  let text = replaceKatex(inner);
  text = stripAnchors(text);
  text = text.replace(/<[^>]+>/g, "");
  return decodeEntities(text).replace(/\s+/g, " ").trim();
}

/**
 * Inline-HTML form of a heading label. Keeps rendered markup (KaTeX spans,
 * code, strong, marks) so the TOC can render the heading the same way the
 * body does; anchors are stripped via stripAnchors.
 */
function headingHtml(inner: string): string {
  return stripAnchors(inner).trim();
}

/**
 * Extract TOC entries from rendered page HTML. The content group is
 * `[\s\S]*?` (not `[^<]*`) so headings containing inline markup — math,
 * code, emphasis, autolink anchors — are captured like plain-text ones.
 */
export function extractToc(html: string): TocItem[] {
  const toc: TocItem[] = [];
  const regex = /<h([1-6])[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    // Headings inside a slide deck carry data-slide-heading and belong to
    // the presentation, not the page TOC. Screen-reader-only headings like
    // remark-gfm's "Footnotes" section label are skipped the same way.
    if (match[0].includes("data-slide-heading")) continue;
    if (match[0].includes("sr-only")) continue;
    const level = parseInt(match[1], 10);
    const slug = match[2];
    toc.push({
      level,
      text: headingText(match[3]),
      html: headingHtml(match[3]),
      slug,
    });
  }
  return toc;
}

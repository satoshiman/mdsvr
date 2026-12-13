import { compile, run, type CompileOptions } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import remarkGfm from "remark-gfm";
import remarkFrontmatter from "remark-frontmatter";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import hljs from "highlight.js";
import type { Settings } from "../settings/index.js";
import { fencedCodeLines } from "../markdown-fences.js";
import { builtinComponents } from "./components.js";
import { extractToc, type TocItem } from "./toc.js";
import {
  renderBlockInline,
  renderClozeClose,
  renderClozeOpen,
  renderSummaryMarkdown,
} from "./content-blocks.js";
import {
  convertGithubCallouts,
  convertTaskLists,
  createSlideFragmentRenderer,
  renderCodeBlockWithToolbar,
  wrapTables,
  wrapStandaloneImages,
  type MarkdownRenderOptions,
} from "./markdown.js";
import {
  setSlidesRuntime,
  type SlidesRuntime,
} from "./slides.js";
import { emojify } from "./emoji.js";

interface MdastNode {
  type: string;
  lang?: string;
  meta?: string;
  value?: string;
  name?: string;
  attributes?: Array<{
    type: string;
    name: string;
    value: unknown;
  }>;
  children?: MdastNode[];
}

// Transform ```quiz code fences into <Quiz source="..."> JSX elements so the
// shared quiz renderer handles MDX the same way markdown-it handles .md.
function remarkQuiz() {
  return (tree: MdastNode) => {
    const walk = (node: MdastNode) => {
      if (node.type === "code" && node.lang === "quiz") {
        node.type = "mdxJsxFlowElement";
        node.name = "Quiz";
        node.attributes = [
          { type: "mdxJsxAttribute", name: "source", value: node.value ?? "" },
        ];
        node.children = [];
        delete node.lang;
        delete node.meta;
        delete node.value;
        return;
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

// ```slide fences map to <Slides source info index> elements; the Slides
// component re-renders the body through the shared slide renderer so .mdx
// output matches .md exactly (D2: slot content always goes through
// markdown-it, never nested JSX).
function remarkSlides(counter: { count: number }) {
  return (tree: MdastNode) => {
    const walk = (node: MdastNode) => {
      if (node.type === "code" && node.lang === "slide") {
        node.type = "mdxJsxFlowElement";
        node.name = "Slides";
        node.attributes = [
          { type: "mdxJsxAttribute", name: "source", value: node.value ?? "" },
          { type: "mdxJsxAttribute", name: "info", value: node.meta ?? "" },
          {
            type: "mdxJsxAttribute",
            name: "index",
            value: String(++counter.count),
          },
        ];
        node.children = [];
        delete node.lang;
        delete node.meta;
        delete node.value;
        return;
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

// Content-block fences map to MDX components carrying the raw payload in a
// `source` attribute, matching the <Quiz source> transform above.
const FENCE_COMPONENTS: Record<string, string> = {
  flashcard: "Flashcard",
  cloze: "Cloze",
  tabs: "Tabs",
  timeline: "Timeline",
};

function remarkContentBlocks(enabled: ReadonlySet<string>) {
  return (tree: MdastNode) => {
    const walk = (node: MdastNode) => {
      if (node.type === "code" && node.lang && enabled.has(node.lang)) {
        node.type = "mdxJsxFlowElement";
        node.name = FENCE_COMPONENTS[node.lang];
        node.attributes = [
          { type: "mdxJsxAttribute", name: "source", value: node.value ?? "" },
        ];
        node.children = [];
        delete node.lang;
        delete node.meta;
        delete node.value;
        return;
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

// Split {{cN::answer}} cloze markers and ==highlight== runs inside text nodes
// into intrinsic JSX elements, matching the markdown-it inlineMarksPlugin
// output so .md and .mdx pages produce the same markup. Both markers may span
// sibling inline nodes (`==a $x$==` arrives as text + inlineMath + text), so
// the transform tracks open/close state across a node's children.
const CLOZE_ID_PREFIX_RE = /^\s*(?:\(?\s*(c\d+)\s*\)?\s*::)?\s*/;

function jsxElement(
  name: string,
  attributes: MdastNode["attributes"],
  children: MdastNode[],
): MdastNode {
  return { type: "mdxJsxTextElement", name, attributes, children };
}

function clozeNode(id: string | undefined, children: MdastNode[]): MdastNode {
  const attr = (name: string, value: unknown) => ({
    type: "mdxJsxAttribute",
    name,
    value,
  });
  const attributes: NonNullable<MdastNode["attributes"]> = [
    attr("type", "button"),
    attr("className", "cloze"),
    attr("aria-pressed", "false"),
    attr("aria-label", `Reveal cloze answer${id ? ` ${id}` : ""}`),
  ];
  if (id) attributes.push(attr("data-cloze-id", id));
  return jsxElement("button", attributes, [
    jsxElement("span", [attr("className", "cloze-answer")], children),
  ]);
}

/** Emit {{...}} as a cloze button; leading `cN::` becomes the cloze id. */
function clozeFromChildren(children: MdastNode[]): MdastNode {
  let id: string | undefined;
  const first = children[0];
  if (first?.type === "text" && first.value) {
    const m = CLOZE_ID_PREFIX_RE.exec(first.value);
    if (m) {
      id = m[1];
      first.value = first.value.slice(m[0].length);
      if (!first.value) children = children.slice(1);
    }
  }
  return clozeNode(id, children);
}

// {{cN::answer}} collides with MDX expressions: {…} is parsed as JSX before
// remark ever sees it, and acorn rejects the cloze shape. protectClozeInline
// swaps each marker on non-fenced, non-frontmatter lines for an inert text
// token that survives compilation; restoreClozeInline turns the tokens back
// into the same span markup the markdown-it pipeline emits. Only the cN-id
// form is protected — id-less {{x}} would be indistinguishable from JSX
// object literals like prop={{k: 1}}.
const CLOZE_TOKEN_RE =
  /^\{\{\s*\(?\s*(c\d+)\s*\)?\s*::\s*((?:[^}\n]|\}(?!\}))+?)\s*\}\}$/;
const CLOZE_TOKEN_PREFIX = "MDSVRCLOZEx";

/**
 * Scan one line for {{cN::answer}} markers, skipping `code` spans but allowing
 * backticks (e.g. $`x`$ math) and single `}` inside the answer itself.
 */
function protectClozeLine(line: string): string {
  const out: string[] = [];
  let i = 0;
  let last = 0;
  const n = line.length;
  while (i < n) {
    if (line[i] === "`") {
      // Inline code span: skip to the matching same-length backtick run.
      let run = 0;
      while (line[i + run] === "`") run++;
      let j = i + run;
      let close = -1;
      while (j < n) {
        if (line[j] === "`") {
          let r2 = 0;
          while (line[j + r2] === "`") r2++;
          if (r2 === run) {
            close = j + r2;
            break;
          }
          j += r2;
        } else {
          j++;
        }
      }
      i = close === -1 ? n : close;
      continue;
    }
    if (line[i] === "{" && line[i + 1] === "{") {
      const close = line.indexOf("}}", i + 2);
      if (close !== -1) {
        const m = CLOZE_TOKEN_RE.exec(line.slice(i, close + 2));
        if (m) {
          out.push(line.slice(last, i));
          const payload = Buffer.from(
            JSON.stringify({ id: m[1], ans: m[2] }),
          ).toString("base64url");
          out.push(`${CLOZE_TOKEN_PREFIX}${payload}`);
          i = close + 2;
          last = i;
          continue;
        }
      }
    }
    i++;
  }
  out.push(line.slice(last));
  return out.join("");
}

function protectClozeInline(content: string): string {
  const fenced = fencedCodeLines(content);
  const lines = content.split("\n");
  // Skip YAML frontmatter — cloze tokens must never leak into page metadata.
  let frontmatterEnd = -1;
  if (lines[0]?.trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === "---" || lines[i].trim() === "...") {
        frontmatterEnd = i;
        break;
      }
    }
  }
  return lines
    .map((line, index) =>
      fenced.has(index) || index <= frontmatterEnd
        ? line
        : protectClozeLine(line),
    )
    .join("\n");
}

function restoreClozeInline(html: string): string {
  const tokenRe = new RegExp(`${CLOZE_TOKEN_PREFIX}([A-Za-z0-9_-]+)`, "g");
  return html.replace(tokenRe, (raw, b64: string) => {
    try {
      const { id, ans } = JSON.parse(
        Buffer.from(b64, "base64url").toString(),
      ) as { id: string; ans: string };
      // The protected answer is raw markdown, so run it through the shared
      // inline renderer so math and other marks render inside the cloze.
      return renderClozeOpen(id) + renderBlockInline(ans) + renderClozeClose();
    } catch {
      return raw;
    }
  });
}

/**
 * Rebuild a node's children with {{...}} cloze buttons and ==...== marks.
 * Markers can span multiple sibling nodes (math/link/code split the text),
 * so an open marker accumulates children until its close marker appears.
 */
function processInlineChildren(
  children: MdastNode[],
  walk: (node: MdastNode) => void,
): MdastNode[] {
  const out: MdastNode[] = [];
  const stack: { kind: "mark" | "cloze"; children: MdastNode[] }[] = [];
  const target = () => (stack.length ? stack[stack.length - 1].children : out);

  for (const child of children) {
    if (child.type !== "text" || !child.value) {
      walk(child);
      target().push(child);
      continue;
    }
    const v = child.value;
    let i = 0;
    let last = 0;
    const cut = (end: number) => {
      if (end > last) {
        target().push({ type: "text", value: v.slice(last, end) });
      }
    };
    while (i < v.length) {
      const two = v.slice(i, i + 2);
      if (two === "==") {
        if (stack[stack.length - 1]?.kind === "mark") {
          cut(i);
          const frame = stack.pop()!;
          // Empty marks (====) stay literal, matching the .md pipeline.
          target().push(
            frame.children.length
              ? jsxElement("mark", [], frame.children)
              : { type: "text", value: "====" },
          );
        } else {
          cut(i);
          stack.push({ kind: "mark", children: [] });
        }
        i += 2;
        last = i;
        continue;
      }
      if (two === "{{") {
        cut(i);
        stack.push({ kind: "cloze", children: [] });
        i += 2;
        last = i;
        continue;
      }
      if (two === "}}" && stack[stack.length - 1]?.kind === "cloze") {
        cut(i);
        const frame = stack.pop()!;
        target().push(clozeFromChildren(frame.children));
        i += 2;
        last = i;
        continue;
      }
      i++;
    }
    cut(v.length);
  }

  // Unclosed markers fall back to literal text.
  while (stack.length) {
    const frame = stack.pop()!;
    target().push(
      { type: "text", value: frame.kind === "mark" ? "==" : "{{" },
      ...frame.children,
    );
  }
  return out;
}

function remarkInlineMarks() {
  return (tree: MdastNode) => {
    const walk = (node: MdastNode) => {
      if (!node.children) return;
      node.children = processInlineChildren(node.children, walk);
    };
    walk(tree);
  };
}

// `:shortcode:` replacements share the markdown-it-emoji map so .md and .mdx
// pages produce the same glyphs.
function remarkEmoji() {
  return (tree: MdastNode) => {
    const walk = (node: MdastNode) => {
      if (node.type === "text" && node.value?.includes(":")) {
        node.value = emojify(node.value);
      }
      node.children?.forEach(walk);
    };
    walk(tree);
  };
}

const DEFLIST_MARKER_RE = /^ {0,3}[:~][ \t]+/;

/**
 * GFM has no definition lists, so `Term\n: Definition` reaches remark as a
 * plain paragraph. This splits such paragraphs into <dl>/<dt>/<dd> elements
 * matching markdown-it-deflist semantics: the first line is the term, each
 * `:`/`~` line opens a definition and later plain lines continue it. Returns
 * null when the paragraph is not a definition list.
 */
function splitDeflistParagraph(paragraph: MdastNode): MdastNode[] | null {
  const lines: MdastNode[][] = [[]];
  const pushToLine = (n: MdastNode) => {
    if (n.type !== "text" || n.value) lines[lines.length - 1].push(n);
  };
  for (const child of paragraph.children ?? []) {
    if (child.type === "break") {
      lines.push([]);
      continue;
    }
    if (child.type === "text" && child.value?.includes("\n")) {
      child.value.split("\n").forEach((part, i) => {
        if (i > 0) lines.push([]);
        pushToLine({ type: "text", value: part });
      });
      continue;
    }
    pushToLine(child);
  }

  const isDefLine = (line: MdastNode[]) =>
    line[0]?.type === "text" && DEFLIST_MARKER_RE.test(line[0].value ?? "");

  // The term must come first and the second line must open a definition;
  // extra term lines mean this is not a deflist (markdown-it rule).
  if (lines.length < 2 || isDefLine(lines[0]) || !isDefLine(lines[1])) {
    return null;
  }

  const items: MdastNode[] = [
    {
      type: "mdxJsxFlowElement",
      name: "dt",
      attributes: [],
      children: lines[0],
    },
  ];
  let currentDd: MdastNode | null = null;
  for (const line of lines.slice(1)) {
    if (isDefLine(line)) {
      const first = line[0];
      first.value = first.value!.replace(DEFLIST_MARKER_RE, "");
      currentDd = {
        type: "mdxJsxFlowElement",
        name: "dd",
        attributes: [],
        children: first.value ? line : line.slice(1),
      };
      items.push(currentDd);
    } else if (currentDd) {
      // Plain lines after a marker join the open definition, separated by a
      // newline like markdown-it's <dd> continuation lines.
      currentDd.children!.push({ type: "text", value: "\n" }, ...line);
    } else {
      return null;
    }
  }
  return items;
}

// Converts deflist paragraphs into a single <dl>; consecutive deflist
// paragraphs merge into the same list, like markdown-it-deflist's items.
function remarkDeflist() {
  return (tree: MdastNode) => {
    const walk = (node: MdastNode) => {
      if (!node.children) return;
      const out: MdastNode[] = [];
      for (const child of node.children) {
        const items =
          child.type === "paragraph" ? splitDeflistParagraph(child) : null;
        if (!items) {
          out.push(child);
          continue;
        }
        const prev = out[out.length - 1];
        if (prev?.type === "mdxJsxFlowElement" && prev.name === "dl") {
          prev.children!.push(...items);
        } else {
          out.push({
            type: "mdxJsxFlowElement",
            name: "dl",
            attributes: [],
            children: items,
          });
        }
      }
      node.children = out;
      node.children.forEach(walk);
    };
    walk(tree);
  };
}

function escapeCode(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  };
  return text.replace(/[&<>"]/g, (c) => map[c]);
}

const CODE_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&#x27;": "'",
};

function decodeCodeEntities(text: string): string {
  return text.replace(
    /&(?:amp|lt|gt|quot|#39|#x27);/g,
    (entity) => CODE_ENTITIES[entity] ?? entity,
  );
}

/**
 * Upgrade remark-rendered `<pre><code>` blocks to the same output the
 * markdown-it pipeline emits: highlight.js markup inside the
 * copy/wrap/fullscreen toolbar container.
 */
function highlightCodeBlocks(html: string): string {
  return html.replace(
    /<pre><code(?:\s+class="([^"]*)")?>([\s\S]*?)<\/code><\/pre>/g,
    (match, classAttr: string | undefined, inner: string) => {
      const lang = /language-([\w-]+)/.exec(classAttr ?? "")?.[1] ?? null;
      const code = decodeCodeEntities(inner);
      let highlighted: string;
      try {
        highlighted =
          lang && hljs.getLanguage(lang)
            ? hljs.highlight(code, { language: lang }).value
            : escapeCode(code);
      } catch {
        highlighted = escapeCode(code);
      }
      return renderCodeBlockWithToolbar(highlighted, lang, code, escapeCode);
    },
  );
}

export type { TocItem };

export interface MdxRenderResult {
  html: string;
  frontmatter: Record<string, unknown>;
  toc: TocItem[];
}

export async function renderMdx(
  content: string,
  settings: Settings,
  options?: MarkdownRenderOptions,
): Promise<MdxRenderResult> {
  if (!settings.mdx.enabled) {
    throw new Error("MDX is disabled in settings");
  }
  const mode = options?.mode ?? "dynamic";

  const remarkPlugins: CompileOptions["remarkPlugins"] = [
    remarkGfm,
    remarkFrontmatter,
    remarkMdxFrontmatter,
    remarkMath,
  ];
  // Skip the quiz transform when the Quiz component is disabled — otherwise
  // the emitted <Quiz> element would reference an unregistered component.
  if (settings.mdx.components["Quiz"] !== false) {
    remarkPlugins.push(remarkQuiz);
  }

  // Same gating for slide decks: component opt-out or slides disabled
  // leaves the fence as an ordinary code block.
  const slideCounter = { count: 0 };
  if (settings.mdx.components["Slides"] !== false && settings.slides.enabled) {
    remarkPlugins.push([remarkSlides, slideCounter]);
  }

  // Same per-component gating for the content-block fences.
  const enabledBlockFences = new Set(
    Object.entries(FENCE_COMPONENTS)
      .filter(([, component]) => settings.mdx.components[component] !== false)
      .map(([lang]) => lang),
  );
  if (enabledBlockFences.size > 0) {
    remarkPlugins.push([remarkContentBlocks, enabledBlockFences]);
  }
  remarkPlugins.push(remarkDeflist, remarkEmoji, remarkInlineMarks);

  const compiled = await compile(protectClozeInline(content), {
    outputFormat: "function-body",
    remarkPlugins,
    rehypePlugins: [rehypeSlug, rehypeAutolinkHeadings, rehypeKatex],
    development: false,
  });

  // Execute compiled MDX in Node.js
  const result = await run(String(compiled), {
    ...runtime,
    baseUrl: import.meta.url,
  });

  const MDXContent = result.default;
  const frontmatter = (result.frontmatter as Record<string, unknown>) ?? {};

  // Filter enabled components based on settings
  const enabledComponents: Record<string, React.ComponentType<unknown>> = {};
  for (const [name, component] of Object.entries(builtinComponents)) {
    const componentKey = name as keyof typeof settings.mdx.components;
    if (settings.mdx.components[name] !== false) {
      enabledComponents[name] = component as React.ComponentType<unknown>;
    }
  }

  // Render to static HTML with built-in components injected. SlidesRuntime
  // carries settings/mode/ids to <Slides> components during the synchronous
  // render.
  const slideRuntime: SlidesRuntime = {
    settings,
    mode,
    usedIds: new Set<string>(),
    renderFragment: createSlideFragmentRenderer(settings, mode),
  };
  setSlidesRuntime(slideRuntime);
  let html: string;
  try {
    html = renderToStaticMarkup(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (MDXContent as any)({ components: enabledComponents }),
    );
  } finally {
    setSlidesRuntime(null);
  }

  // Shared post-processing so .mdx output matches .md: GitHub + triple-colon
  // callouts, syntax-highlighted code blocks with toolbar, wrapped tables.
  html = convertGithubCallouts(html);

  // Slide decks are already fully rendered by markdown-it inside <Slides>;
  // extracting them around highlightCodeBlocks/wrapTables prevents double
  // toolbars while keeping callouts/figures/task lists uniform with .md.
  const decks: string[] = [];
  html = html.replace(
    /<div><!--mdsvr-deck-->([\s\S]*?)<!--\/mdsvr-deck--><\/div>/g,
    (_match, inner: string) => {
      decks.push(inner);
      return `<div data-mdsvr-deck-placeholder="${decks.length - 1}"></div>`;
    },
  );
  html = highlightCodeBlocks(html);
  html = wrapTables(html);
  html = html.replace(
    /<div data-mdsvr-deck-placeholder="(\d+)"><\/div>/g,
    (_match, i: string) => decks[Number(i)],
  );

  html = wrapStandaloneImages(html);
  // Task lists and <summary> markdown inside slide slots need the same
  // post-passes the .md pipeline applies to the whole page.
  html = convertTaskLists(html);
  html = renderSummaryMarkdown(html);
  html = restoreClozeInline(html);

  const toc = extractToc(html);

  return { html, frontmatter, toc };
}


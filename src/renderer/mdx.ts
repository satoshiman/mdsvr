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
import { renderClozeSpan } from "./content-blocks.js";
import {
  convertGithubCallouts,
  renderCodeBlockWithToolbar,
  wrapTables,
  wrapStandaloneImages,
} from "./markdown.js";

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
// output so .md and .mdx pages produce the same markup.
const INLINE_MARKS_SPLIT_RE = /(\{\{[^}\n]+\}\}|==[^=\n]+==)/g;
const CLOZE_MARKER_RE =
  /^\{\{\s*(?:\(?\s*(c\d+)\s*\)?\s*::)?\s*([^}]+?)\s*\}\}$/;

function jsxText(
  name: string,
  attributes: MdastNode["attributes"],
  value: string,
): MdastNode {
  return {
    type: "mdxJsxTextElement",
    name,
    attributes,
    children: [{ type: "text", value }],
  };
}

function clozeNode(id: string | undefined, answer: string): MdastNode {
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
  return {
    type: "mdxJsxTextElement",
    name: "button",
    attributes,
    children: [jsxText("span", [attr("className", "cloze-answer")], answer)],
  };
}

// {{cN::answer}} collides with MDX expressions: {…} is parsed as JSX before
// remark ever sees it, and acorn rejects the cloze shape. protectClozeInline
// swaps each marker on non-fenced, non-frontmatter lines for an inert text
// token that survives compilation; restoreClozeInline turns the tokens back
// into the same span markup the markdown-it pipeline emits. Only the cN-id
// form is protected — id-less {{x}} would be indistinguishable from JSX
// object literals like prop={{k: 1}}.
const CLOZE_TOKEN_RE = /\{\{\s*\(?\s*(c\d+)\s*\)?\s*::\s*([^}\n]+?)\s*\}\}/g;
const CLOZE_TOKEN_PREFIX = "MDSVRCLOZEx";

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
    .map((line, index) => {
      if (fenced.has(index) || index <= frontmatterEnd) return line;
      // Split out `inline code` spans — markers inside stay literal.
      return line
        .split(/(`[^`]*`)/g)
        .map((part, i) =>
          i % 2 === 1
            ? part
            : part.replace(CLOZE_TOKEN_RE, (_m, id: string, ans: string) => {
                const payload = Buffer.from(
                  JSON.stringify({ id, ans }),
                ).toString("base64url");
                return `${CLOZE_TOKEN_PREFIX}${payload}`;
              }),
        )
        .join("");
    })
    .join("\n");
}

function restoreClozeInline(html: string): string {
  const tokenRe = new RegExp(`${CLOZE_TOKEN_PREFIX}([A-Za-z0-9_-]+)`, "g");
  return html.replace(tokenRe, (raw, b64: string) => {
    try {
      const { id, ans } = JSON.parse(
        Buffer.from(b64, "base64url").toString(),
      ) as { id: string; ans: string };
      return renderClozeSpan(id, ans);
    } catch {
      return raw;
    }
  });
}

function remarkInlineMarks() {
  return (tree: MdastNode) => {
    const walk = (node: MdastNode) => {
      if (!node.children) return;
      const out: MdastNode[] = [];
      for (const child of node.children) {
        if (child.type !== "text" || !child.value) {
          walk(child);
          out.push(child);
          continue;
        }
        const parts = child.value.split(INLINE_MARKS_SPLIT_RE);
        for (const part of parts) {
          if (!part) continue;
          const cloze = part.startsWith("{{") && CLOZE_MARKER_RE.exec(part);
          if (cloze) {
            out.push(clozeNode(cloze[1], cloze[2]));
          } else if (part.startsWith("==") && part.length > 4) {
            out.push(jsxText("mark", [], part.slice(2, -2)));
          } else {
            out.push({ type: "text", value: part });
          }
        }
      }
      node.children = out;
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
): Promise<MdxRenderResult> {
  if (!settings.mdx.enabled) {
    throw new Error("MDX is disabled in settings");
  }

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

  // Same per-component gating for the content-block fences.
  const enabledBlockFences = new Set(
    Object.entries(FENCE_COMPONENTS)
      .filter(([, component]) => settings.mdx.components[component] !== false)
      .map(([lang]) => lang),
  );
  if (enabledBlockFences.size > 0) {
    remarkPlugins.push([remarkContentBlocks, enabledBlockFences]);
  }
  remarkPlugins.push(remarkInlineMarks);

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

  // Render to static HTML with built-in components injected
  let html = renderToStaticMarkup(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (MDXContent as any)({ components: enabledComponents }),
  );

  // Shared post-processing so .mdx output matches .md: GitHub + triple-colon
  // callouts, syntax-highlighted code blocks with toolbar, wrapped tables.
  html = convertGithubCallouts(html);
  html = highlightCodeBlocks(html);
  html = wrapTables(html);
  html = wrapStandaloneImages(html);
  html = restoreClozeInline(html);

  const toc = extractToc(html);

  return { html, frontmatter, toc };
}


declare module "markdown-it-deflist" {
  import type MarkdownIt from "markdown-it";
  export default function deflistPlugin(md: MarkdownIt): void;
}

declare module "markdown-it-footnote" {
  import type MarkdownIt from "markdown-it";
  export default function footnotePlugin(md: MarkdownIt): void;
}

declare module "markdown-it-emoji/lib/data/full.mjs" {
  const defs: Record<string, string>;
  export default defs;
}

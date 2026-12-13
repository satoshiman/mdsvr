import type { Settings } from "../settings/index.js";
import {
  renderMarkdown,
  type MarkdownRenderOptions,
  type MarkdownResult,
} from "./markdown.js";
import { renderMdx, type MdxRenderResult } from "./mdx.js";

export type { MarkdownResult, MdxRenderResult };

export async function renderFile(
  content: string,
  filePath: string,
  settings: Settings,
  options?: MarkdownRenderOptions,
): Promise<MarkdownResult | MdxRenderResult> {
  const ext = filePath.split(".").pop()?.toLowerCase();

  if (ext === "mdx" && settings.mdx.enabled) {
    return renderMdx(content, settings, options);
  }

  // Default to markdown renderer for .md and fallback
  return renderMarkdown(content, settings, options);
}

export function isMdxFile(filePath: string): boolean {
  return filePath.toLowerCase().endsWith(".mdx");
}

import path from "node:path";
import { promises as fs } from "node:fs";
import matter from "gray-matter";
import { fencedCodeLines } from "../markdown-fences.js";
import { isHidden as isHiddenName } from "../render-page.js";
import { findSlideFences, slideDeckText } from "../renderer/slides.js";
import type { Settings } from "../settings/index.js";

export interface SearchEntry {
  title: string;
  href: string;
  excerpt: string;
  headings: string[];
  content: string;
}

function isHidden(filePath: string, settings: Settings): boolean {
  return isHiddenName(path.basename(filePath), settings);
}

/**
 * Replace each ```slide fence with the plain text of its slots before
 * generic markdown stripping: the naive ``` regex would otherwise drop the
 * whole deck (and misfire on longer nested fences). Notes and comments
 * never reach the index.
 */
function replaceSlideFencesWithText(content: string): string {
  const fences = findSlideFences(content);
  if (fences.length === 0) return content;
  const lines = content.split("\n");
  const out: string[] = [];
  let cursor = 0;
  for (const fence of fences) {
    out.push(...lines.slice(cursor, fence.openLine));
    out.push(slideDeckText(lines.slice(fence.bodyStart, fence.bodyEnd).join("\n")));
    cursor = fence.closeLine === -1 ? lines.length : fence.closeLine + 1;
  }
  out.push(...lines.slice(cursor));
  return out.join("\n");
}

function stripMarkdown(content: string): string {
  return content
    .replace(/---[\s\S]*?---/, "") // Remove frontmatter
    .replace(/```[\s\S]*?```/g, "") // Remove code blocks
    .replace(/`([^`]+)`/g, "$1") // Remove inline code
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // Remove links but keep text
    .replace(/[#*_~]/g, "") // Remove formatting chars
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim();
}

function extractHeadings(content: string): string[] {
  const headings: string[] = [];
  const fenced = fencedCodeLines(content);
  const regex = /^#{1,6}\s+(.+)$/;
  content.split("\n").forEach((line, index) => {
    if (fenced.has(index)) return;
    const match = line.match(regex);
    if (match) headings.push(match[1].trim());
  });
  return headings;
}

function withBasePath(href: string, settings: Settings): string {
  const basePath = settings.generate.basePath || "";
  if (!basePath) return href;
  const normalizedBase = basePath.endsWith("/")
    ? basePath.slice(0, -1)
    : basePath;
  return normalizedBase + href;
}

async function readDirRecursive(
  dirPath: string,
  rootDir: string,
  settings: Settings,
): Promise<SearchEntry[]> {
  const entries: SearchEntry[] = [];
  const items = await fs.readdir(dirPath, { withFileTypes: true });

  for (const item of items) {
    const fullPath = path.join(dirPath, item.name);

    if (isHidden(fullPath, settings)) continue;

    if (item.isDirectory()) {
      const subEntries = await readDirRecursive(fullPath, rootDir, settings);
      entries.push(...subEntries);
    } else if (
      item.name.endsWith(".md") ||
      (item.name.endsWith(".mdx") && settings.mdx.enabled)
    ) {
      try {
        const content = await fs.readFile(fullPath, "utf-8");
        const parsed = matter(content);
        const relativePath =
          "/" + path.relative(rootDir, fullPath).replace(/\\/g, "/");
        let href = relativePath.replace(/\.(md|mdx)$/, "");
        // Index files render at the directory URL; everything else is a
        // trailing-slash doc route — both canonical clean-URL forms.
        if (/^(readme|index)$/i.test(path.basename(href))) {
          href = path.dirname(href);
        }
        if (!href.endsWith("/")) href += "/";

        const title =
          (parsed.data.title as string) ||
          parsed.content.match(/^#\s+(.+)$/m)?.[1] ||
          item.name.replace(/\.\w+$/, "");

        const plainContent = stripMarkdown(
          replaceSlideFencesWithText(parsed.content),
        );
        const headings = extractHeadings(parsed.content);

        entries.push({
          title,
          href: withBasePath(href, settings),
          excerpt: plainContent.slice(0, 200),
          headings,
          content: plainContent,
        });
      } catch {
        // Skip files that can't be read
      }
    }
  }

  return entries;
}

export async function buildSearchIndex(
  rootDir: string,
  settings: Settings,
): Promise<SearchEntry[]> {
  if (!settings.search.enabled) {
    return [];
  }

  return readDirRecursive(rootDir, rootDir, settings);
}

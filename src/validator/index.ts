import path from "node:path";
import { promises as fs } from "node:fs";
import { readdir } from "node:fs/promises";
import GithubSlugger, { slug as githubSlug } from "github-slugger";
import { slugify } from "../renderer/slugify.js";
import { parseQuiz } from "../renderer/quiz.js";
import {
  parseContentBlock,
  type JsonBlockLang,
} from "../renderer/content-blocks.js";
import {
  findSlideFences,
  parseSlideBlock,
  resolveDeckConfig,
  resolveSlideConfig,
} from "../renderer/slides.js";
import { fencedCodeLines } from "../markdown-fences.js";

export interface ValidationError {
  file: string;
  line: number;
  type:
    | "broken-link"
    | "invalid-structure"
    | "missing-frontmatter"
    | "heading-hierarchy"
    | "missing-h1"
    | "missing-asset"
    | "absolute-path"
    | "broken-anchor"
    | "index-files"
    | "link-with-extension"
    | "filename-with-dots"
    | "outside-root"
    | "invalid-quiz"
    | "invalid-content-block"
    | "invalid-slides";
  message: string;
  suggestion?: string;
  autofix?: string;
  /** Insert `autofix` as a new line before `line` instead of replacing it. */
  autofixInsert?: boolean;
  /** Extra line replacements applied together with `autofix`. */
  autofixExtra?: { line: number; text: string }[];
  original?: string;
  icon?: string;
  /** Diagnostics that should not fail validation. Default: "error". */
  severity?: "error" | "warning";
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  fixed: number;
}

export interface ValidateMarkdownOptions {
  rootDir: string;
  autofix?: boolean;
  checkLinks?: boolean;
  checkStructure?: boolean;
  checkAssets?: boolean;
}

/**
 * Extract all internal markdown links from content
 */
function extractInternalLinks(
  content: string,
  filePath: string,
): Array<{
  link: string;
  line: number;
  original: string;
}> {
  const links: Array<{ link: string; line: number; original: string }> = [];
  const lines = content.split("\n");

  // Match markdown links: [text](path) and [text](path#anchor), and images ![text](path)
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;

  let inCodeBlock = false;

  lines.forEach((line, index) => {
    const trimmedLine = line.trim();

    // Check for code block boundaries (lines that start with ```)
    if (trimmedLine.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      return;
    }

    // Skip links inside code blocks
    if (inCodeBlock) {
      return;
    }

    // Also skip inline code (links inside `code`)
    if (trimmedLine.includes("`") && !trimmedLine.includes("```")) {
      // Simple check: if line has backticks, skip it (conservative approach)
      // This is a simplification - a proper parser would be more sophisticated
      const codeCount = (trimmedLine.match(/`/g) || []).length;
      if (codeCount >= 2) {
        return;
      }
    }

    let match;
    // Reset regex lastIndex for each line
    linkRegex.lastIndex = 0;
    while ((match = linkRegex.exec(line)) !== null) {
      const [, , url] = match;
      const original = match[0];
      const matchIndex = match.index;

      // Skip image links (they have ! before the [)
      if (matchIndex > 0 && line[matchIndex - 1] === "!") {
        continue;
      }

      // Skip asset files (images, fonts, etc.) - they're optional/user-provided
      if (
        /\.(png|jpg|jpeg|gif|svg|webp|ico|woff|woff2|ttf|eot|css|js)$/i.test(
          url,
        )
      ) {
        continue;
      }

      // Skip links to /assets/ directory - they're optional/user-provided
      if (url.startsWith("/assets/") || url.includes("/assets/")) {
        continue;
      }

      // Skip external links
      if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("//")
      ) {
        continue;
      }

      // Skip mailto, tel, and other protocols (but allow / for absolute path check)
      if (/^[a-z]+:/i.test(url) && !url.startsWith("#")) {
        continue;
      }

      links.push({
        link: url,
        line: index + 1,
        original,
      });
    }
  });

  return links;
}

/**
 * Extract all asset links (images, fonts, etc.) from content
 */
function extractAssetLinks(
  content: string,
  filePath: string,
): Array<{
  link: string;
  line: number;
  original: string;
}> {
  const assets: Array<{ link: string; line: number; original: string }> = [];
  const lines = content.split("\n");

  // Match markdown images: ![alt](path)
  const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;

  let inCodeBlock = false;

  lines.forEach((line, index) => {
    const trimmedLine = line.trim();

    // Check for code block boundaries
    if (trimmedLine.startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      return;
    }

    // Skip links inside code blocks
    if (inCodeBlock) {
      return;
    }

    // Skip inline code
    if (trimmedLine.includes("`") && !trimmedLine.includes("```")) {
      const codeCount = (trimmedLine.match(/`/g) || []).length;
      if (codeCount >= 2) {
        return;
      }
    }

    let match;
    imageRegex.lastIndex = 0;
    while ((match = imageRegex.exec(line)) !== null) {
      const [, , url] = match;
      const original = match[0];

      // Skip external assets
      if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("//")
      ) {
        continue;
      }

      // Only include asset files
      if (
        /\.(png|jpg|jpeg|gif|svg|webp|ico|woff|woff2|ttf|eot|css|js)$/i.test(
          url,
        )
      ) {
        assets.push({
          link: url,
          line: index + 1,
          original,
        });
      }
    }
  });

  return assets;
}

/**
 * Resolve a link relative to the file it's in
 */
async function resolveLink(
  link: string,
  filePath: string,
  rootDir: string,
): Promise<string> {
  const fileDir = path.dirname(filePath);
  let resolvedPath: string;

  if (link.startsWith("/")) {
    // Absolute path from root
    resolvedPath = path.join(rootDir, link.slice(1));
  } else if (link.startsWith("#")) {
    // Anchor - return the file itself
    resolvedPath = filePath;
  } else {
    // Relative path
    resolvedPath = path.resolve(fileDir, link);
  }

  // Remove anchor if present
  const anchorIndex = resolvedPath.indexOf("#");
  if (anchorIndex !== -1) {
    resolvedPath = resolvedPath.slice(0, anchorIndex);
  }

  // If no extension, check if it's a directory first
  if (!path.extname(resolvedPath)) {
    const readmePath = path.join(resolvedPath, "README.md");
    const mdPath = resolvedPath + ".md";
    const mdxPath = resolvedPath + ".mdx";

    // First check if it's a directory
    try {
      const stats = await fs.stat(resolvedPath);
      if (stats.isDirectory()) {
        resolvedPath = readmePath;
      } else {
        // Not a directory, try .md and .mdx
        if (await fileExists(mdPath)) {
          resolvedPath = mdPath;
        } else if (await fileExists(mdxPath)) {
          resolvedPath = mdxPath;
        } else {
          resolvedPath = mdPath;
        }
      }
    } catch {
      // Path doesn't exist, try README.md, .md, and .mdx
      if (await fileExists(readmePath)) {
        resolvedPath = readmePath;
      } else if (await fileExists(mdPath)) {
        resolvedPath = mdPath;
      } else if (await fileExists(mdxPath)) {
        resolvedPath = mdxPath;
      } else {
        // Default to .md for validation
        resolvedPath = mdPath;
      }
    }
  }

  return resolvedPath;
}

/**
 * Check if a file exists
 */
async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Extract all heading IDs from markdown content.
 * .md files slug headings via the shared slugify (diacritics stripped,
 * no dedup); .mdx files go through rehype-slug = github-slugger
 * (diacritics kept, duplicates get -N suffixes). Using the matching
 * algorithm per file type is required for correct anchor validation.
 */
function extractHeadingIds(content: string, isMdx: boolean): Set<string> {
  const headingIds = new Set<string>();
  const slugger = isMdx ? new GithubSlugger() : null;
  const lines = content.split("\n");
  const fenced = fencedCodeLines(content);

  for (const [index, line] of lines.entries()) {
    if (fenced.has(index)) continue;
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const headingText = headingMatch[2];
      headingIds.add(
        slugger ? slugger.slug(headingText) : slugify(headingText),
      );
    }
  }

  return headingIds;
}

/**
 * Decode a percent-encoded anchor for comparison against heading IDs.
 * Returns the raw anchor when decoding fails.
 */
function decodeAnchor(anchor: string): string {
  try {
    return decodeURIComponent(anchor);
  } catch {
    return anchor;
  }
}

/**
 * Build a broken-anchor error. When the anchor is just an un-slugified
 * version of a real heading (e.g. `#link-sai-rồi` vs id `link-sai-roi`),
 * suggest the correct anchor and offer an autofix.
 */
function brokenAnchorError(
  filePath: string,
  rootDir: string,
  line: number,
  anchor: string,
  original: string,
  headingIds: Set<string>,
  slugForSuggestion: (text: string) => string,
): ValidationError {
  const suggested = slugForSuggestion(decodeAnchor(anchor));
  const canFix = headingIds.has(suggested);
  const available = Array.from(headingIds).slice(0, 5).join(", ");

  return {
    file: path.relative(rootDir, filePath),
    line,
    type: "broken-anchor",
    message: `Broken anchor: #${anchor}`,
    suggestion: canFix
      ? `Use #${suggested} (or run autofix)`
      : `Check if heading exists. Available headings: ${available}${headingIds.size > 5 ? "..." : ""}`,
    autofix: canFix
      ? original.replace(`#${anchor}`, `#${suggested}`)
      : undefined,
    original,
    icon: "🔗",
  };
}

/**
 * Validate internal links in a markdown file
 */
async function validateInternalLinks(
  content: string,
  filePath: string,
  rootDir: string,
): Promise<ValidationError[]> {
  const errors: ValidationError[] = [];
  const links = extractInternalLinks(content, filePath);
  const isMdx = filePath.toLowerCase().endsWith(".mdx");
  const headingIds = extractHeadingIds(content, isMdx);
  const slugForSuggestion = isMdx ? githubSlug : slugify;
  const anchorExists = (anchor: string): boolean =>
    headingIds.has(anchor) || headingIds.has(decodeAnchor(anchor));

  for (const { link, line, original } of links) {
    // Check for absolute paths
    if (link.startsWith("/")) {
      errors.push({
        file: path.relative(rootDir, filePath),
        line,
        type: "absolute-path",
        message: `Absolute path detected: ${link}`,
        suggestion: "Use relative paths instead (e.g., ./path or ../path)",
        original,
        icon: "⚠️",
      });
      continue;
    }

    // Check for relative links that resolve outside the docs root — they
    // cannot be served or exported (the rewriter keeps them and warns).
    const linkPathPart = link.split("#")[0].split("?")[0];
    if (linkPathPart) {
      const rawResolved = path.resolve(path.dirname(filePath), linkPathPart);
      const relToRoot = path.relative(rootDir, rawResolved);
      if (
        relToRoot === ".." ||
        relToRoot.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relToRoot)
      ) {
        errors.push({
          file: path.relative(rootDir, filePath),
          line,
          type: "outside-root",
          message: `Link resolves outside the docs root: ${link}`,
          suggestion: "Move the target into the docs root or remove the link",
          original,
          icon: "🔗",
        });
        continue;
      }
    }

    // Check for index file patterns (README.md, index.md, etc.) - check this before extension check
    const linkWithoutAnchorForCheck = link.split("#")[0];
    const indexFilePatterns = [
      // README variants
      /README\.md$/i,
      /readme\.md$/i,
      /README\.mdx$/i,
      /readme\.mdx$/i,
      /\/README$/i,
      /\/readme$/i,
      // index variants
      /index\.md$/i,
      /INDEX\.md$/i,
      /index\.mdx$/i,
      /INDEX\.mdx$/i,
      /index\.html$/i,
      /index\.htm$/i,
      /\/index$/i,
      /\/INDEX$/i,
    ];

    if (
      indexFilePatterns.some((pattern) =>
        pattern.test(linkWithoutAnchorForCheck),
      )
    ) {
      const dirPath = linkWithoutAnchorForCheck.replace(
        /\/?(README|readme|index|INDEX)(\.(md|mdx|html|htm))?$/i,
        "",
      );
      errors.push({
        file: path.relative(rootDir, filePath),
        line,
        type: "index-files",
        message: `Link to index file will break on export: ${link}`,
        suggestion: `Use directory path instead: ${dirPath || "./"} (or run autofix)`,
        original,
        icon: "⚠️",
      });
      continue;
    }

    // Check for links with .md or .mdx extensions (will break on export)
    // Only flag this if the file EXISTS - if it doesn't exist, it's a broken link, not an extension issue
    if (/\.(md|mdx)$/i.test(linkWithoutAnchorForCheck)) {
      const resolvedPath = await resolveLink(link, filePath, rootDir);
      const exists = await fileExists(resolvedPath);

      if (exists) {
        // File exists but has extension - warn about it
        const withoutExt = linkWithoutAnchorForCheck.replace(
          /\.(md|mdx)$/i,
          "",
        );
        const anchorPart = link.includes("#") ? "#" + link.split("#")[1] : "";
        const fixedLink = withoutExt + anchorPart;
        errors.push({
          file: path.relative(rootDir, filePath),
          line,
          type: "link-with-extension",
          message: `Link with extension will break on export: ${link}`,
          suggestion: `Remove extension: ${fixedLink} (or run autofix)`,
          autofix: original.replace(link, fixedLink),
          original,
          icon: "⚠️",
        });
        continue;
      }
      // If file doesn't exist, report as broken link
      const fileDir = path.dirname(resolvedPath);
      const fileName = path.basename(resolvedPath, ".md");
      const suggestion = await findSimilarFile(fileDir, fileName, rootDir);

      let autofix: string | undefined;
      if (suggestion) {
        const relativePath = path.relative(path.dirname(filePath), suggestion);
        const newLink = relativePath.startsWith("..")
          ? relativePath
          : `./${relativePath}`;
        autofix = original.replace(link, newLink);
      }

      errors.push({
        file: path.relative(rootDir, filePath),
        line,
        type: "broken-link",
        message: suggestion
          ? `➤ ${path.relative(rootDir, suggestion)}`
          : `➤ ${link}`,
        suggestion: undefined,
        autofix,
        original,
        icon: "🔗",
      });
      continue;
    }

    // Extract anchor if present
    const anchorIndex = link.indexOf("#");
    const anchor = anchorIndex !== -1 ? link.slice(anchorIndex + 1) : null;
    const linkWithoutAnchor =
      anchorIndex !== -1 ? link.slice(0, anchorIndex) : link;

    // Handle anchor-only links (e.g., #section). The raw (decoded) anchor
    // must match the rendered heading id — slugifying it here would hide
    // mismatches like #link-sai-rồi vs id link-sai-roi.
    if (anchor && linkWithoutAnchor === "") {
      if (!anchorExists(anchor)) {
        errors.push(
          brokenAnchorError(
            filePath,
            rootDir,
            line,
            anchor,
            original,
            headingIds,
            slugForSuggestion,
          ),
        );
      }
      continue;
    }

    // For clean URLs (no .md/.mdx extension), resolve and check file existence
    // Clean URLs are valid in server mode but should still reference existing files
    if (!/\.(md|mdx)$/i.test(linkWithoutAnchor)) {
      const resolvedPath = await resolveLink(
        linkWithoutAnchor,
        filePath,
        rootDir,
      );

      // Check file existence for clean URLs
      if (resolvedPath !== filePath) {
        const exists = await fileExists(resolvedPath);
        if (!exists) {
          // Try to find similar files for suggestion
          const fileDir = path.dirname(resolvedPath);
          const fileName = path.basename(resolvedPath, ".md");
          const suggestion = await findSimilarFile(fileDir, fileName, rootDir);

          let autofix: string | undefined;
          if (suggestion) {
            const relativePath = path.relative(
              path.dirname(filePath),
              suggestion,
            );
            const newLink = relativePath.startsWith("..")
              ? relativePath
              : `./${relativePath}`;
            autofix = original.replace(link, newLink);
          }

          errors.push({
            file: path.relative(rootDir, filePath),
            line,
            type: "broken-link",
            message: `➤ ${link}`,
            suggestion: suggestion
              ? `Did you mean: ${path.relative(rootDir, suggestion)}?`
              : undefined,
            autofix,
            original,
            icon: "🔗",
          });
          continue;
        }
      }

      // Still validate anchors for clean URLs
      if (anchor) {
        // If link points to same file, check if anchor exists
        if (resolvedPath === filePath && !anchorExists(anchor)) {
          errors.push(
            brokenAnchorError(
              filePath,
              rootDir,
              line,
              anchor,
              original,
              headingIds,
              slugForSuggestion,
            ),
          );
        }
        // For cross-file anchors with clean URLs, skip validation
        // as it would require loading all linked files
      }
      continue;
    }

    const resolvedPath = await resolveLink(
      linkWithoutAnchor,
      filePath,
      rootDir,
    );

    // Check anchor if present
    if (anchor) {
      // If link points to same file, check if anchor exists
      if (resolvedPath === filePath) {
        if (!anchorExists(anchor)) {
          errors.push(
            brokenAnchorError(
              filePath,
              rootDir,
              line,
              anchor,
              original,
              headingIds,
              slugForSuggestion,
            ),
          );
        }
        continue; // Skip file existence check for self-link with anchor
      }
      // If link points to different file, we need to load that file's content
      // For now, skip this check as it would require loading all linked files
      // This is a limitation - we only validate anchors in the same file
    }

    // Skip self-links without anchor
    if (resolvedPath === filePath) {
      continue;
    }

    const exists = await fileExists(resolvedPath);

    if (!exists) {
      // Try to find similar files for suggestion
      const fileDir = path.dirname(resolvedPath);
      const fileName = path.basename(resolvedPath, ".md");
      const suggestion = await findSimilarFile(fileDir, fileName, rootDir);

      let autofix: string | undefined;
      if (suggestion) {
        const relativePath = path.relative(path.dirname(filePath), suggestion);
        const newLink = relativePath.startsWith("..")
          ? relativePath
          : `./${relativePath}`;
        autofix = original.replace(link, newLink);
      }

      errors.push({
        file: path.relative(rootDir, filePath),
        line,
        type: "broken-link",
        message: suggestion
          ? `➤ ${path.relative(rootDir, suggestion)}`
          : `➤ ${link}`,
        suggestion: undefined,
        autofix,
        original,
        icon: "🔗",
      });
    }
  }

  return errors;
}

/**
 * Validate asset links (images, fonts, etc.) in a markdown file
 */
async function validateAssetLinks(
  content: string,
  filePath: string,
  rootDir: string,
): Promise<ValidationError[]> {
  const errors: ValidationError[] = [];
  const assets = extractAssetLinks(content, filePath);

  for (const { link, line, original } of assets) {
    // Root-absolute asset paths resolve against the docs root (the export
    // step prepends basePath to them), so they are valid when the target
    // exists there. Absolute paths escaping the root or missing stay errors.
    if (link.startsWith("/")) {
      const linkPathPart = link.split("#")[0].split("?")[0];
      const absResolved = path.resolve(rootDir, `.${decodeAnchor(linkPathPart)}`);
      const relToRoot = path.relative(rootDir, absResolved);
      const escapesRoot =
        relToRoot === ".." ||
        relToRoot.startsWith(`..${path.sep}`) ||
        path.isAbsolute(relToRoot);
      if (!escapesRoot && (await fileExists(absResolved))) {
        continue;
      }
      errors.push({
        file: path.relative(rootDir, filePath),
        line,
        type: escapesRoot ? "outside-root" : "missing-asset",
        message: escapesRoot
          ? `Absolute path resolves outside the docs root: ${link}`
          : `Missing asset: ${link}`,
        suggestion: escapesRoot
          ? "Move the target into the docs root or remove the link"
          : "Create the file under the docs root, or use a relative path",
        original,
        icon: escapesRoot ? "🔗" : "🖼️",
      });
      continue;
    }

    const resolvedPath: string = path.resolve(path.dirname(filePath), link);

    const exists = await fileExists(resolvedPath);

    if (!exists) {
      errors.push({
        file: path.relative(rootDir, filePath),
        line,
        type: "missing-asset",
        message: `Missing asset: ${link}`,
        suggestion:
          "Create the assets folder and add the file, or remove the reference",
        icon: "🖼️",
      });
    }
  }

  return errors;
}

/**
 * Find similar files in the same directory
 */
async function findSimilarFile(
  dir: string,
  fileName: string,
  rootDir: string,
): Promise<string | null> {
  try {
    const files = await readdir(dir);
    const normalizedTarget = fileName.toLowerCase();

    // Exact match with different case
    const exactMatch = files.find(
      (f) => f.toLowerCase() === normalizedTarget + ".md",
    );
    if (exactMatch) {
      return path.join(dir, exactMatch);
    }

    // Fuzzy match (Levenshtein distance simplified)
    let bestMatch: string | null = null;
    let bestScore = 0;

    for (const file of files) {
      if (!file.endsWith(".md")) continue;
      const name = file.slice(0, -3).toLowerCase();
      const score = calculateSimilarity(normalizedTarget, name);
      if (score > 0.6 && score > bestScore) {
        bestScore = score;
        bestMatch = file;
      }
    }

    return bestMatch ? path.join(dir, bestMatch) : null;
  } catch {
    return null;
  }
}

/**
 * Calculate similarity between two strings (0-1)
 */
function calculateSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length === 0 || b.length === 0) return 0;

  const longer = a.length > b.length ? a : b;
  const shorter = a.length > b.length ? b : a;

  if (longer.length === 0) return 1;

  const editDistance = levenshteinDistance(longer, shorter);
  return (longer.length - editDistance) / longer.length;
}

/**
 * Simple Levenshtein distance
 */
function levenshteinDistance(a: string, b: string): number {
  const matrix = Array(b.length + 1)
    .fill(null)
    .map(() => Array(a.length + 1).fill(null));

  for (let i = 0; i <= a.length; i++) matrix[0][i] = i;
  for (let j = 0; j <= b.length; j++) matrix[j][0] = j;

  for (let j = 1; j <= b.length; j++) {
    for (let i = 1; i <= a.length; i++) {
      const indicator = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[j][i] = Math.min(
        matrix[j][i - 1] + 1,
        matrix[j - 1][i] + 1,
        matrix[j - 1][i - 1] + indicator,
      );
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Suggest a clean slug by using slugify on the current filename
 * This replaces dots with dashes and creates URL-friendly slugs
 * Examples:
 * - 0.CKA-cheat-sheet.md -> 0-cka-cheat-sheet
 * - 1. advanced-kubernetes.md -> 1-advanced-kubernetes
 * - 0.1.easy.md -> 0-1-easy
 * - 1.4-loai-de-nham-lan.md -> 1-4-loai-de-nham-lan
 * - 09.checklist.md -> 09-checklist
 */
function suggestCleanSlug(filename: string): string {
  // Remove .md or .mdx extension
  const withoutExt = filename.replace(/\.(md|mdx)$/i, "");

  // Replace dots with dashes before slugify
  const withDashes = withoutExt.replace(/\./g, "-");

  // Use slugify to create URL-friendly slug
  const slug = slugify(withDashes);

  return slug;
}

/**
 * Validate filename for problematic patterns
 */
function validateFilename(
  filePath: string,
  rootDir: string,
): ValidationError[] {
  const errors: ValidationError[] = [];
  const filename = path.basename(filePath);
  const relativePath = path.relative(rootDir, filePath);

  // Check if filename has dots in the middle (not just extension)
  // Pattern: filename contains a dot that's not at the start or end
  const withoutExt = filename.replace(/\.(md|mdx)$/i, "");
  const hasDotInMiddle = /\.[^./]/.test(withoutExt);

  if (hasDotInMiddle) {
    const cleanSlug = suggestCleanSlug(filename);
    errors.push({
      file: relativePath,
      line: 0, // Filename error doesn't have a line number
      type: "filename-with-dots",
      message: `Filename contains dots in the middle: ${filename}`,
      suggestion: `Consider renaming to: ${cleanSlug}.md for cleaner URLs`,
      icon: "📁",
    });
  }

  return errors;
}

/**
 * Extract content-payload fenced blocks (```quiz, ```flashcard, ```tabs,
 * ```timeline, ```cloze) with their opening line numbers. Tracks the opening
 * fence marker (``` or ~~~, any length) so examples nested inside longer
 * fences are not mistaken for real blocks.
 */
const CONTENT_FENCE_LANGS = new Set([
  "quiz",
  "flashcard",
  "tabs",
  "timeline",
  "cloze",
]);

function extractContentBlocks(
  content: string,
): Array<{ lang: string; body: string; line: number }> {
  const blocks: Array<{ lang: string; body: string; line: number }> = [];
  const lines = content.split("\n");

  let inBlock = false;
  let inOtherFence = false;
  let blockLang = "";
  let fenceChar = "";
  let fenceLen = 0;
  let buffer: string[] = [];
  let startLine = 0;

  lines.forEach((line, index) => {
    const m = line.match(/^\s*(`{3,}|~{3,})(.*)$/);

    if (!inBlock && !inOtherFence) {
      if (m) {
        const marker = m[1];
        const info = m[2].trim().split(/\s+/)[0] ?? "";
        fenceChar = marker[0];
        fenceLen = marker.length;
        if (CONTENT_FENCE_LANGS.has(info)) {
          inBlock = true;
          blockLang = info;
          buffer = [];
          startLine = index + 1;
        } else {
          inOtherFence = true;
        }
      }
      return;
    }

    // A fence closes on the same marker char with at least the same length
    if (m && m[1][0] === fenceChar && m[1].length >= fenceLen) {
      if (inBlock) {
        blocks.push({
          lang: blockLang,
          body: buffer.join("\n"),
          line: startLine,
        });
      }
      inBlock = false;
      inOtherFence = false;
      return;
    }

    if (inBlock) {
      buffer.push(line);
    }
  });

  // markdown-it treats EOF as a fence close, so an unclosed block is
  // still rendered — validate it too.
  if (inBlock) {
    blocks.push({ lang: blockLang, body: buffer.join("\n"), line: startLine });
  }

  return blocks;
}

/**
 * Validate content-payload fenced blocks against their contracts. JSON
 * fences are schema-checked; a ```cloze fence only needs at least one
 * {{cN::answer}} marker. No autofix — the author corrects the block by hand.
 */
function validateContentBlocks(
  content: string,
  filePath: string,
  rootDir: string,
): ValidationError[] {
  const errors: ValidationError[] = [];
  for (const { lang, body, line } of extractContentBlocks(content)) {
    let error: string | undefined;
    let type: ValidationError["type"];
    let icon: string;
    if (lang === "quiz") {
      error = parseQuiz(body).error;
      type = "invalid-quiz";
      icon = "❓";
    } else if (lang === "cloze") {
      error = /\{\{[^}]*\}\}/.test(body)
        ? undefined
        : "cloze block contains no {{cN::answer}} deletion markers";
      type = "invalid-content-block";
      icon = "🧩";
    } else {
      error = parseContentBlock(lang as JsonBlockLang, body).error;
      type = "invalid-content-block";
      icon = "🧩";
    }
    if (error) {
      errors.push({
        file: path.relative(rootDir, filePath),
        line,
        type,
        message: error,
        icon,
      });
    }
  }
  return errors;
}

/**
 * Validate ```slide fenced blocks. Diagnostics come from the same
 * `parseSlideBlock` the renderer uses, mapped to file line numbers.
 * Two safe autofixes: insert a blank line before a `---` that looks like a
 * setext underline, and lengthen the slide fence when a nested code fence
 * closed it early (only when the real bare close line is unambiguous).
 */
const FENCE_LEVEL_DIAG_CODES = new Set([
  "invalid-attribute",
  "unknown-attribute",
  "invalid-id",
]);

function validateSlideBlocks(
  content: string,
  filePath: string,
  rootDir: string,
): ValidationError[] {
  const errors: ValidationError[] = [];
  const rel = path.relative(rootDir, filePath);
  const lines = content.split("\n");
  const defaults = {
    theme: "academic",
    ratio: "16:9",
    layout: "default",
    transition: "slide",
  } as const;

  for (const fence of findSlideFences(content)) {
    const body = lines.slice(fence.bodyStart, fence.bodyEnd).join("\n");
    const parsed = parseSlideBlock(body, fence.info);
    const deckRes = resolveDeckConfig(parsed.fenceAttrs, defaults);
    const hasFenceInfo = fence.info !== "";
    const line0IsDirective = /^\s*<!--\s*slide\b/.test(
      lines[fence.bodyStart] ?? "",
    );
    const toError = (
      d: (typeof parsed.diagnostics)[number],
      fenceLevel: boolean,
    ): ValidationError => ({
      file: rel,
      line: fenceLevel ? fence.openLine + 1 : fence.bodyStart + d.line + 1,
      type: "invalid-slides",
      severity: d.severity,
      message: d.message,
      icon: "🎬",
    });

    for (const d of parsed.diagnostics) {
      // Attribute diagnostics at body line 0 come from the fence info
      // string, unless the info string is empty and a slide directive sits
      // on the first body line.
      const fenceLevel =
        d.line === 0 &&
        FENCE_LEVEL_DIAG_CODES.has(d.code) &&
        !(!hasFenceInfo && line0IsDirective);
      const err = toError(d, fenceLevel);

      // Safe autofix 1: blank line before a setext-looking separator.
      if (d.code === "setext-separator") {
        err.autofix = "";
        err.autofixInsert = true;
        err.suggestion =
          "Insert a blank line before this separator (or run autofix)";
      }

      // Safe autofix 2: lengthen the slide fence past the longest nested
      // fence when the true close line is the next bare fence marker before
      // any heading or info-string fence.
      if (d.code === "unclosed-fence" && fence.closeLine !== -1) {
        let realClose = -1;
        for (let j = fence.closeLine + 1; j < lines.length; j++) {
          const l = lines[j];
          if (/^\s*#/.test(l)) break;
          const fm = l.match(/^\s*(`{3,}|~{3,})(.*)$/);
          if (fm) {
            if (fm[2].trim() === "") {
              realClose = j;
            }
            break;
          }
        }
        const openMatch = lines[fence.openLine].match(/^\s*(`{3,}|~{3,})(.*)$/);
        if (realClose !== -1 && openMatch) {
          let nestedMax = 0;
          for (const l of body.split("\n")) {
            const m = l.match(/^\s*(`{3,}|~{3,})/);
            if (m) nestedMax = Math.max(nestedMax, m[1].length);
          }
          const marker = openMatch[1][0].repeat(
            Math.max(openMatch[1].length, nestedMax) + 1,
          );
          err.line = fence.openLine + 1;
          err.autofix = `${marker}slide${fence.info ? ` ${fence.info}` : ""}`;
          err.autofixExtra = [{ line: realClose + 1, text: marker }];
          err.suggestion =
            "Lengthen the slide fence (e.g. ```` or ~~~) so the nested fence stays inside (or run autofix)";
        }
      }
      errors.push(err);
    }
    // Deck-level resolution diagnostics point at the fence open line.
    for (const d of deckRes.diagnostics) {
      errors.push(toError(d, true));
    }
    for (const slide of parsed.slides) {
      for (const d of resolveSlideConfig(slide, deckRes.config).diagnostics) {
        errors.push(toError(d, false));
      }
    }
  }
  return errors;
}

/**
 * Validate markdown structure
 */
function validateStructure(
  content: string,
  filePath: string,
  rootDir: string,
): ValidationError[] {
  const errors: ValidationError[] = [];
  const lines = content.split("\n");

  // Validate filename
  const filenameErrors = validateFilename(filePath, rootDir);
  errors.push(...filenameErrors);

  // Check for frontmatter (optional - just skip check)
  // Frontmatter is optional, so we don't add errors for missing it

  // Check for missing H1 and heading hierarchy
  let hasH1 = false;
  const headings: Array<{
    line: number;
    level: number;
    text: string;
    index: number;
  }> = [];

  // Skip fenced code blocks: `# comment` inside ```bash/```python etc.
  // must not be counted as a heading.
  const fenced = fencedCodeLines(content);

  lines.forEach((line, index) => {
    if (fenced.has(index)) return;
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];

      if (level === 1) {
        hasH1 = true;
      }

      headings.push({ line: index + 1, level, text, index });
    }
  });

  // Detect heading hierarchy jumps and calculate fixes for all affected headings
  if (headings.length > 0) {
    const fixedLevels = new Map<number, number>(); // line -> new level

    for (let i = 0; i < headings.length; i++) {
      const current = headings[i];
      const prev = i > 0 ? headings[i - 1] : null;

      if (prev && current.level > prev.level + 1) {
        // Found a jump - need to fix this and all subsequent headings at this level or deeper
        const jumpAmount = current.level - (prev.level + 1);

        // Fix all headings from this point onward that are at level >= current.level
        for (let j = i; j < headings.length; j++) {
          const h = headings[j];
          if (h.level >= current.level) {
            const newLevel = h.level - jumpAmount;
            fixedLevels.set(h.line, newLevel);
          }
        }
      }
    }

    // Generate errors for all fixed headings
    fixedLevels.forEach((newLevel, line) => {
      const heading = headings.find((h) => h.line === line);
      if (heading) {
        const originalHeading = lines[heading.index];
        const newHeading = "#".repeat(newLevel) + " " + heading.text;
        errors.push({
          file: path.relative(rootDir, filePath),
          line: heading.line,
          type: "heading-hierarchy",
          message: `Heading level should be H${newLevel} instead of H${heading.level}`,
          suggestion: `Use H${newLevel} instead of H${heading.level} (or run autofix)`,
          autofix: newHeading,
          original: originalHeading,
          icon: "📝",
        });
      }
    });
  }

  if (!hasH1) {
    // Find the first non-empty, non-frontmatter line to insert H1 before
    let insertLine = 0;
    let inFrontmatter = false;

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (trimmed === "---") {
        if (i === 0) {
          // Start of frontmatter
          inFrontmatter = true;
        } else if (inFrontmatter) {
          // End of frontmatter, insert after this line
          insertLine = i + 1;
          break;
        }
        continue;
      }
      if (inFrontmatter) {
        // Skip lines inside frontmatter
        continue;
      }
      if (trimmed && !trimmed.startsWith("#")) {
        // First content line
        insertLine = i;
        break;
      }
    }

    const h1Autofix = "# " + (path.basename(filePath, ".md") || "Title");
    errors.push({
      file: path.relative(rootDir, filePath),
      line: insertLine + 1,
      type: "missing-h1",
      message: "Missing H1 heading",
      suggestion: "Add a top-level heading: # Your Title (or run autofix)",
      autofix: h1Autofix,
      original: "",
      icon: "📌",
    });
  }

  return errors;
}

/**
 * Get all markdown files in a directory recursively
 */
async function getAllMarkdownFiles(rootDir: string): Promise<string[]> {
  const files: string[] = [];

  async function walk(dir: string) {
    const entries = await readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      // Skip hidden files and directories
      if (entry.name.startsWith(".") || entry.name === "_mdsvr") {
        continue;
      }

      // Skip node_modules
      if (entry.name === "node_modules") {
        continue;
      }

      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.name.endsWith(".md") || entry.name.endsWith(".mdx")) {
        files.push(fullPath);
      }
    }
  }

  await walk(rootDir);
  return files;
}

/**
 * Main validation function
 */
export async function validateMarkdown(
  options: ValidateMarkdownOptions,
): Promise<ValidationResult> {
  const {
    rootDir,
    autofix = false,
    checkLinks = true,
    checkStructure = true,
    checkAssets = true,
  } = options;
  const errors: ValidationError[] = [];
  let fixed = 0;

  // Log root directory for debugging
  console.log(`🔍 Validating markdown files in: ${rootDir}`);

  const markdownFiles = await getAllMarkdownFiles(rootDir);

  for (const filePath of markdownFiles) {
    const content = await fs.readFile(filePath, "utf-8");

    const linkErrors = checkLinks
      ? await validateInternalLinks(content, filePath, rootDir)
      : [];
    const assetErrors = checkAssets
      ? await validateAssetLinks(content, filePath, rootDir)
      : [];
    const structureErrors = checkStructure
      ? validateStructure(content, filePath, rootDir)
      : [];
    // Content-block errors are content errors, not structural — always checked.
    const blockErrors = validateContentBlocks(content, filePath, rootDir);
    const slideErrors = validateSlideBlocks(content, filePath, rootDir);

    errors.push(
      ...linkErrors,
      ...assetErrors,
      ...structureErrors,
      ...blockErrors,
      ...slideErrors,
    );

    // Apply autofix if enabled
    if (autofix) {
      let newContent = content;
      let hasFixes = false;

      // Fix link errors
      for (const error of linkErrors) {
        if (error.autofix) {
          // Use regex with global flag to replace all occurrences
          const escapedOriginal = error.original!.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&",
          );
          newContent = newContent.replace(
            new RegExp(escapedOriginal, "g"),
            error.autofix,
          );
          hasFixes = true;
          fixed++;
        }
      }

      // Fix structure errors (by line index for accuracy)
      if (structureErrors.length > 0) {
        const lines = newContent.split("\n");

        // Group heading-hierarchy fixes to apply them together
        const headingFixes = structureErrors.filter(
          (e) => e.type === "heading-hierarchy" && e.autofix && e.original,
        );
        const otherFixes = structureErrors.filter(
          (e) => e.type !== "heading-hierarchy" && e.autofix,
        );

        // Apply heading-hierarchy fixes first (replace by line index to handle duplicate headings)
        if (headingFixes.length > 0) {
          // Sort by line index in descending order to avoid index shifting
          const sortedFixes = [...headingFixes].sort((a, b) => b.line - a.line);

          for (const error of sortedFixes) {
            const lineIndex = error.line - 1;
            if (lineIndex < lines.length) {
              lines[lineIndex] = error.autofix!;
              hasFixes = true;
              fixed++;
            }
          }
        }

        // Apply other fixes (like missing-h1) using line index
        for (const error of otherFixes) {
          if (
            error.type === "missing-h1" &&
            error.original === "" &&
            error.autofix
          ) {
            // Insert H1 at the beginning
            lines.splice(error.line - 1, 0, error.autofix);
            hasFixes = true;
            fixed++;
          } else if (error.original && error.line > 0 && error.autofix) {
            // Replace specific line
            const lineIndex = error.line - 1;
            if (lineIndex < lines.length) {
              lines[lineIndex] = error.autofix;
              hasFixes = true;
              fixed++;
            }
          }
        }

        if (hasFixes) {
          newContent = lines.join("\n");
        }
      }

      // Fix slide errors: single-line replaces, line inserts, and paired
      // fence open/close rewrites. Apply in descending line order.
      const slideFixes = slideErrors.filter((e) => e.autofix !== undefined);
      if (slideFixes.length > 0) {
        const lines = newContent.split("\n");
        for (const error of [...slideFixes].sort((a, b) => b.line - a.line)) {
          if (error.autofixInsert) {
            lines.splice(error.line - 1, 0, error.autofix!);
          } else {
            lines[error.line - 1] = error.autofix!;
          }
          for (const extra of error.autofixExtra ?? []) {
            lines[extra.line - 1] = extra.text;
          }
          hasFixes = true;
          fixed++;
        }
        newContent = lines.join("\n");
      }

      if (hasFixes) {
        await fs.writeFile(filePath, newContent, "utf-8");
      }
    }
  }

  return {
    valid: !errors.some((e) => (e.severity ?? "error") === "error"),
    errors,
    fixed,
  };
}

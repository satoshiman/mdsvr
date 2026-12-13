import {
  promises as fs,
  realpathSync as fsRealpathSync,
  type Dirent,
} from "node:fs";
import path from "node:path";
import {
  renderMarkdown,
  type MarkdownResult,
  type TocItem,
} from "./renderer/markdown.js";
import { renderMdx, type MdxRenderResult } from "./renderer/mdx.js";
import { extractFirstHeading } from "./seo/extract.js";
import { renderPage } from "./template/index.js";
import { buildSidebar, type NavItem } from "./template/sidebar.js";
import { renderDirectory, isIndexEntry } from "./directory.js";
import { convertMarkdownLinks, createLinkResolver } from "./link-transform.js";
import { normalizeBasePath } from "./seo/url.js";
import type { Settings } from "./settings/index.js";
import type { RenderMode } from "./types.js";

/**
 * Unified page-rendering service (ADR-0007).
 * "dynamic" mode is used by the HTTP adapter (router); "static" mode is used
 * by the static exporter. Static mode additionally rewrites asset paths and
 * converts .md/.mdx links to clean URLs.
 */
export type { RenderMode };

export interface RenderPageInput {
  sourcePath: string;
  urlPath: string;
  rootDir: string;
  settings: Settings;
  mode: RenderMode;
}

export interface RenderedPage {
  html: string;
  title: string;
  frontmatter: Record<string, unknown>;
  toc: TocItem[];
  description?: string;
}

export async function renderPageService(
  input: RenderPageInput,
): Promise<RenderedPage> {
  const { sourcePath, urlPath, rootDir, settings, mode } = input;
  const isStatic = mode === "static";

  const content = await fs.readFile(sourcePath, "utf-8");
  const stat = await fs.stat(sourcePath);
  const ext = path.extname(sourcePath).toLowerCase();

  let result: MarkdownResult | MdxRenderResult;
  if (ext === ".mdx" && settings.mdx.enabled) {
    try {
      result = await renderMdx(content, settings, { mode });
    } catch (err) {
      // A broken .mdx file renders an inline error instead of a 500 or an
      // aborted export — same contract as a broken ```quiz block.
      const message = err instanceof Error ? err.message : String(err);
      result = {
        html: `<div class="callout callout-danger"><strong style="display: block; margin-bottom: 8px;">MDX render error</strong><div><pre><code>${escapeHtmlText(message)}</code></pre></div></div>`,
        frontmatter: {},
        toc: [],
      };
    }
  } else {
    result = renderMarkdown(content, settings, { mode });
  }

  const title =
    (result.frontmatter.title as string) ||
    extractFirstHeading(content) ||
    humanizeFilename(path.basename(sourcePath, ext));

  let sidebar: NavItem[] = [];
  if (settings.navigation.sidebar.enabled) {
    sidebar = await buildSidebar(rootDir, urlPath, settings, isStatic);
  }

  // Rebase relative links/assets against the source file's directory and
  // emit canonical site-relative routes (clean URLs). This runs in both
  // modes: canonical page URLs are trailing-slash directories, so raw
  // relative paths like `../assets/x.png` resolve one level too deep in
  // the browser. The dev router serves the emitted routes via the .md
  // fallback, same as a static export.
  let body = transformLinks(
    result.html,
    sourcePath,
    rootDir,
    isStatic ? settings.generate.basePath : "",
  );

  const listing = await renderEmbeddedDirectoryListing(
    sourcePath,
    rootDir,
    settings,
    isStatic,
    result.frontmatter,
  );
  if (listing) body = insertListingAfterTitle(body, listing);

  const html = renderPage({
    title,
    body,
    filePath: urlPath,
    settings,
    frontmatter: result.frontmatter,
    content,
    kind: "document",
    toc: result.toc,
    sidebar,
    urlPath,
    isStaticExport: isStatic,
    // Filesystem dates feed `article:*` meta and JSON-LD when frontmatter
    // omits them — birthtime when the FS reports it, else mtime.
    fileDates: {
      published:
        stat.birthtimeMs > 0 && stat.birthtime <= stat.mtime
          ? stat.birthtime
          : stat.mtime,
      modified: stat.mtime,
    },
  });

  return {
    html,
    title,
    frontmatter: result.frontmatter,
    toc: result.toc,
    description: result.frontmatter.description as string | undefined,
  };
}

export interface RenderDirectoryPageInput {
  /** Directory whose entries are listed (the source dir in both modes). */
  listDir: string;
  urlPath: string;
  rootDir: string;
  settings: Settings;
  mode: RenderMode;
  /** Extra filter applied to entry names before rendering. */
  isEntryVisible?: (entry: Dirent) => boolean;
  /** Override the page title (defaults to a humanized directory name). */
  title?: string;
}

export async function renderDirectoryPage(
  input: RenderDirectoryPageInput,
): Promise<RenderedPage> {
  const {
    listDir,
    urlPath,
    rootDir,
    settings,
    mode,
    isEntryVisible,
    title: titleOverride,
  } = input;
  const isStatic = mode === "static";

  const entriesWithSize = await listDirectoryEntries(
    listDir,
    settings,
    isEntryVisible,
  );

  let sidebar: NavItem[] = [];
  if (settings.navigation.sidebar.enabled) {
    sidebar = await buildSidebar(rootDir, urlPath, settings, isStatic);
  }

  const dirName = urlPath
    ? path.basename(urlPath.replace(/\/+$/, "")) || urlPath
    : "";
  const title =
    titleOverride ?? (dirName ? humanizeFilename(dirName) : "Index");
  const description = `Directory listing for ${title}`;

  const html = renderPage({
    title,
    body: settings.dirListing.enabled
      ? await renderDirectory({
          urlPath,
          entries: entriesWithSize,
          title,
          basePath: isStatic ? settings.generate.basePath : undefined,
          listDir,
          settings,
        })
      : `<h1>${escapeHtmlText(title)}</h1>`,
    filePath: urlPath,
    settings,
    frontmatter: { description },
    kind: "directory",
    urlPath,
    sidebar,
    isStaticExport: isStatic,
  });

  return { html, title, frontmatter: {}, toc: [], description };
}

/** Visible entries of a directory with file sizes attached for the table. */
async function listDirectoryEntries(
  listDir: string,
  settings: Settings,
  isEntryVisible?: (entry: Dirent) => boolean,
): Promise<Dirent[]> {
  const entries = await fs.readdir(listDir, { withFileTypes: true });

  const visibleEntries = entries.filter(
    (entry) =>
      !isHidden(entry.name, settings) &&
      !(entry.isFile() &&
        isBlocked(path.extname(entry.name).toLowerCase(), settings)) &&
      (isEntryVisible?.(entry) ?? true),
  );

  return Promise.all(
    visibleEntries.map(async (entry: Dirent & { size?: number }) => {
      if (entry.isFile()) {
        const fullPath = path.join(listDir, entry.name);
        const stat = await fs.stat(fullPath);
        return Object.assign(entry, { size: stat.size });
      }
      return Object.assign(entry, { size: 0 });
    }),
  );
}

/** Insert the listing right below the first <h1> title (top when none). */
function insertListingAfterTitle(body: string, listing: string): string {
  const h1 = /<h1\b[\s\S]*?<\/h1>/i.exec(body);
  if (!h1) return listing + body;
  const at = h1.index + h1[0].length;
  return `${body.slice(0, at)}\n${listing}${body.slice(at)}`;
}

/**
 * Directory listing table rendered between the page title and its content.
 * Shown on README/index pages by default; `dirListing.enabled` is the
 * master switch, `dirListing.hideWhenReadme` and frontmatter `dirListing`
 * opt out/in.
 */
async function renderEmbeddedDirectoryListing(
  sourcePath: string,
  rootDir: string,
  settings: Settings,
  isStatic: boolean,
  frontmatter: Record<string, unknown>,
): Promise<string> {
  if (!settings.dirListing.enabled) return "";

  const fmOption = frontmatter.dirListing;
  const isIndex = isIndexEntry(path.basename(sourcePath));
  const show =
    fmOption === true ||
    (fmOption !== false && isIndex && !settings.dirListing.hideWhenReadme);
  if (!show) return "";

  const realRoot = realpathSyncSafe(rootDir);
  const listDir = path.dirname(realpathSyncSafe(sourcePath));
  const relDir = path.relative(realRoot, listDir).replace(/\\/g, "/");
  if (relDir.startsWith("..") || path.isAbsolute(relDir)) return "";

  const entries = await listDirectoryEntries(listDir, settings);
  // A folder containing only the index file has nothing to list — skip the
  // table instead of rendering a lone "../" + "Empty directory" body, unless
  // frontmatter explicitly forces `dirListing: true`.
  if (fmOption !== true && !entries.some((entry) => !isIndexEntry(entry.name))) {
    return "";
  }

  return renderDirectory({
    urlPath: relDir ? `/${relDir}/` : "/",
    entries,
    basePath: isStatic ? settings.generate.basePath : undefined,
    listDir,
    settings,
  });
}

export function isHidden(filename: string, settings: Settings): boolean {
  for (const pattern of settings.files.extensions.hidden) {
    if (matchHiddenPattern(filename, pattern)) return true;
  }
  if (filename.startsWith("_") || filename.startsWith(".")) return true;
  return false;
}

/** `*` in a hidden pattern matches any run of characters (glob-style). */
function matchHiddenPattern(filename: string, pattern: string): boolean {
  if (!pattern.includes("*")) return filename === pattern;
  const regex = new RegExp(
    `^${pattern
      .split("*")
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join(".*")}$`,
  );
  return regex.test(filename);
}

export function isBlocked(ext: string, settings: Settings): boolean {
  return settings.files.extensions.block.includes(ext);
}

export function isAllowedExtension(ext: string, settings: Settings): boolean {
  return settings.files.extensions.serve.includes(ext);
}

export { extractFirstHeading } from "./seo/extract.js";

/**
 * Rebase every relative href/src in rendered body HTML against the source
 * file's directory, emitting canonical site-relative routes. Unresolvable
 * links are kept as-is and logged (they surface in --validate-md too).
 */
function transformLinks(
  html: string,
  sourcePath: string,
  rootDir: string,
  basePath: string,
): string {
  // Resolve symlinks on both sides so path.relative works even when the
  // caller passed a symlinked rootDir (e.g. /var → /private/var on macOS)
  // while the router resolved the source file to its real path.
  const realRoot = realpathSyncSafe(rootDir);
  const realSource = realpathSyncSafe(sourcePath);
  const relDir = path
    .relative(realRoot, path.dirname(realSource))
    .replace(/\\/g, "/");
  if (relDir.startsWith("..") || path.isAbsolute(relDir)) {
    console.warn(
      `[mdsvr] ${path.basename(sourcePath)}: source file is outside the docs root — links left unchanged`,
    );
    return html;
  }
  const result = convertMarkdownLinks(html, {
    sourceDirUrlPath: relDir ? `/${relDir}` : "/",
    rootDir,
    resolveFile: createLinkResolver(),
    basePath: normalizeBasePath(basePath),
  });
  if (result.warnings.length > 0) {
    const relSource = path.relative(rootDir, sourcePath);
    for (const w of result.warnings) {
      console.warn(
        `[mdsvr] ${relSource}: link "${w.url}" ${
          w.reason === "outside-root"
            ? "resolves outside the docs root"
            : `target not found (${w.resolvedUrlPath})`
        }`,
      );
    }
  }
  return result.html;
}

function realpathSyncSafe(p: string): string {
  try {
    return fsRealpathSync(p);
  } catch {
    return p;
  }
}

function escapeHtmlText(text: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
  };
  return text.replace(/[&<>"]/g, (c) => map[c]);
}

export function humanizeFilename(filename: string): string {
  return filename
    .replace(/^\d+\./, "")
    .replace(/[-_]/g, " ")
    .trim()
    .replace(/^\w/, (c) => c.toUpperCase());
}

import path from "node:path";
import type { Dirent } from "node:fs";
import type { Settings } from "./settings/index.js";
import { extractTitle, getDirectoryTitle } from "./template/sidebar.js";

const BACK_ICON = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>`;
const CHEVRON_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`;

/**
 * Render a directory listing as a body fragment for auto-index pages.
 * The surrounding document (head, navigation, styles) comes from the page
 * template - this returns an optional `<h1>` plus the listing card.
 *
 * The card header carries a back-to-parent button and a collapse toggle;
 * the body lists every entry. When `listDir` and `settings` are given,
 * `.md`/`.mdx` files and folders display their inferred title (frontmatter,
 * first h1, or index file title - the same titles the sidebar shows) with
 * the raw filename kept as muted secondary text.
 *
 * File links use the canonical clean-URL form: `.md`/`.mdx` entries point to
 * the trailing-slash doc route; index files (README/index) are hidden because
 * they are the page itself.
 */
export async function renderDirectory(params: {
  urlPath: string;
  entries: Dirent[];
  /** Page heading rendered above the card (standalone listing pages). */
  title?: string;
  /** Site base path prefix for static export links (e.g. "/docs"). */
  basePath?: string;
  /** Filesystem path of the listed directory; enables title inference. */
  listDir?: string;
  settings?: Settings;
}): Promise<string> {
  const { urlPath, entries } = params;

  // Sort: folders first, then files (alphabetically)
  const sorted = [...entries]
    .filter((entry) => !isIndexEntry(entry.name))
    .sort((a, b) => {
      if (a.isDirectory() && !b.isDirectory()) return -1;
      if (!a.isDirectory() && b.isDirectory()) return 1;
      return a.name.localeCompare(b.name);
    });

  const labels = await Promise.all(
    sorted.map((entry) => resolveEntryLabel(entry, params)),
  );

  const basePath = (params.basePath ?? "").replace(/\/+$/, "");
  const base = basePath + urlPath.replace(/\/+$/, "") + "/";

  const rows = sorted
    .map((entry, i) => {
      const name = entry.name;
      const isDir = entry.isDirectory();
      const isDoc = /\.(md|mdx)$/i.test(name);
      const icon = isDir ? "📁" : isDoc ? "📄" : "📃";
      const href =
        isDir || isDoc
          ? `${base}${encodeURIComponent(name.replace(/\.(md|mdx)$/i, ""))}/`
          : `${base}${encodeURIComponent(name)}`;
      const size =
        !isDir && entry.isFile()
          ? formatSize((entry as unknown as { size: number }).size || 0)
          : "-";
      // Raw files (html artifacts, downloads) open in a new tab so the
      // listing page keeps its site context.
      const linkTarget = !isDir && !isDoc ? ` target="_blank" rel="noopener"` : "";
      const label = labels[i];

      return `        <tr>
          <td class="dir-name">${icon} <a href="${href}"${linkTarget}>${escapeHtml(label.primary)}</a></td>
          <td class="dir-file">${label.secondary ? escapeHtml(label.secondary) : ""}</td>
          <td class="size">${size}</td>
        </tr>`;
    })
    .join("\n");

  const hasParent = urlPath !== "" && urlPath !== "/";
  const heading = params.title ? `<h1>${escapeHtml(params.title)}</h1>\n` : "";
  const count = `${sorted.length} item${sorted.length === 1 ? "" : "s"}`;

  return `${heading}<nav class="dir-listing" aria-label="Directory listing">
  <div class="dir-listing-header">
    ${
      hasParent
        ? `<a class="dir-listing-back" href="../" title="Parent directory" aria-label="Parent directory">${BACK_ICON}</a>`
        : `<button type="button" class="dir-listing-back" disabled title="Parent directory" aria-label="Parent directory">${BACK_ICON}</button>`
    }
    <span class="dir-listing-count">${count}</span>
    <button type="button" class="dir-listing-toggle" aria-expanded="true" aria-label="Collapse file list" title="Collapse file list">${CHEVRON_ICON}</button>
  </div>
  <div class="dir-listing-body">
    <table>
      <tbody>
${rows || '        <tr><td colspan="3" class="empty">Empty directory</td></tr>'}
      </tbody>
    </table>
  </div>
</nav>`;
}

/** Index files render as the directory page itself - hide them in listings. */
export function isIndexEntry(name: string): boolean {
  return /^(readme|index)\.(md|mdx|html?)$/i.test(name);
}

/**
 * Display label for one entry. `primary` is the inferred doc/folder title
 * when it can be resolved, otherwise the raw name; `secondary` keeps the
 * raw filename visible when the title replaces it.
 */
async function resolveEntryLabel(
  entry: Dirent,
  params: { listDir?: string; settings?: Settings },
): Promise<{ primary: string; secondary?: string }> {
  const raw = entry.name + (entry.isDirectory() ? "/" : "");
  if (!params.listDir || !params.settings) return { primary: raw };

  const fullPath = path.join(params.listDir, entry.name);
  let title: string | undefined;
  if (entry.isDirectory()) {
    title = await getDirectoryTitle(fullPath, entry.name, params.settings);
  } else if (/\.(md|mdx)$/i.test(entry.name)) {
    title = await extractTitle(fullPath, params.settings);
  }
  if (!title) return { primary: raw };
  return { primary: title, secondary: raw };
}

function formatSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const size = parseFloat((bytes / Math.pow(k, i)).toFixed(1));
  return `${size} ${units[i]}`;
}

function escapeHtml(text: string): string {
  const htmlEscapes: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#x27;",
  };
  return text.replace(/[&<>"']/g, (char) => htmlEscapes[char] || char);
}

import type { Settings } from "../settings/index.js";
import type { TocItem, MarkdownResult } from "../renderer/markdown.js";
import { buildJsonLd, resolveSeoData, type PageKind } from "../seo/index.js";
import { normalizeUrlPath } from "../seo/url.js";
import { buildSeoTags } from "./seo.js";
import {
  renderSidebar,
  renderToc,
  getPrevNext,
  resolveBreadcrumbLabel,
  type NavItem,
} from "./sidebar.js";
import {
  renderSearchModal,
  renderSearchTrigger,
  getSearchInlineScript,
} from "./search.js";
import {
  buildVerificationTags,
  buildAnalyticsHeadTags,
  buildBodyStartTags,
} from "./analytics.js";
import { getSlidesStyles, getSlidesScript } from "./slides.js";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

function scopeCss(css: string, selectors: string | string[]): string {
  const sels = Array.isArray(selectors) ? selectors : [selectors];
  return css.replace(
    /(^|\n)(\.hljs[^\s{,]*)/g,
    (_, head, token) =>
      `${head}${sels.map((s) => `${s} ${token}`).join(", ")}`,
  );
}

function getHighlightJsStyles(settings: Settings, hasSlides: boolean): string {
  const lightTheme = settings.appearance.codeTheme.light || "github";
  const darkTheme = settings.appearance.codeTheme.dark || "github-dark";

  try {
    // Read from local assets folder
    const hljsStylesPath = join(__dirname, "../assets/highlight.js-styles");

    const lightCss = readFileSync(
      join(hljsStylesPath, `${lightTheme}.css`),
      "utf-8",
    );
    const darkCss = readFileSync(
      join(hljsStylesPath, `${darkTheme}.css`),
      "utf-8",
    );

    // Slides carry their own theme independent of the site's light/dark
    // mode, so hljs inside a deck follows the slide theme's luminance:
    // dark slide themes get the dark code palette, the rest get light.
    // Presenter "next" previews live in a detached container, so their
    // scope is listed explicitly. Emitted only on pages with a deck.
    const slideScopes = hasSlides
      ? `
${scopeCss(lightCss, [
  ".mdsvr-presentation .mdsvr-slide",
  ".mdsvr-presenter-bar .mdsvr-slide",
])}
${scopeCss(darkCss, [
  ".mdsvr-slide-theme-dark .mdsvr-slide",
  ".mdsvr-slide-theme-developer .mdsvr-slide",
])}
@media screen {
${scopeCss(darkCss, [
  'html[data-theme="dark"] .mdsvr-slide-theme-auto .mdsvr-slide',
])}
}
.mdsvr-presentation .mdsvr-slide .hljs,
.mdsvr-presenter-bar .mdsvr-slide .hljs,
.mdsvr-slide-theme-dark .mdsvr-slide .hljs,
.mdsvr-slide-theme-developer .mdsvr-slide .hljs,
html[data-theme="dark"] .mdsvr-slide-theme-auto .mdsvr-slide .hljs { background: var(--slide-code-bg); }
`
      : "";

    return `
${scopeCss(lightCss, ':root[data-theme="light"]')}
:root[data-theme="light"] .hljs { background: var(--code-bg); }

${scopeCss(darkCss, ':root[data-theme="dark"]')}
:root[data-theme="dark"] .hljs { background: var(--code-bg); }
${slideScopes}`;
  } catch (error) {
    console.error("Error loading highlight.js styles:", error);
    // Fallback if CSS files not found
    return "";
  }
}

export interface TemplateParams {
  title: string;
  body: string;
  filePath: string;
  settings: Settings;
  frontmatter?: Record<string, unknown>;
  /** Raw markdown/MDX source — enables meta description auto-extraction. */
  content?: string;
  /** Page kind for SEO/JSON-LD ("document" default). */
  kind?: PageKind;
  toc?: TocItem[];
  sidebar?: NavItem[];
  urlPath?: string;
  isStaticExport?: boolean;
  /** Source-file dates — fallback for `article:*` times and JSON-LD dates. */
  fileDates?: { published?: Date; modified?: Date };
}

export function renderPage(params: TemplateParams): string {
  const {
    title,
    body,
    filePath,
    settings,
    frontmatter = {},
    toc = [],
    sidebar = [],
    urlPath = "/",
    isStaticExport = false,
  } = params;

  // Determine theme
  const defaultTheme = settings.appearance.defaultTheme;
  const themeScript = `
<script>
(function() {
  var theme = localStorage.getItem('theme') || '${defaultTheme}';
  if (theme === 'system') {
    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', theme);
  var contentView = localStorage.getItem('content-view') || 'contained';
  document.documentElement.setAttribute('data-content-view', contentView);
})();
</script>`;

  // Resolve SEO data: frontmatter → auto-extracted → site defaults
  const seoData = resolveSeoData({
    frontmatter,
    content: params.content,
    title,
    urlPath,
    kind: params.kind,
    settings,
    sidebar,
    isStaticExport,
    fileDates: params.fileDates,
  });

  const seoTags = buildSeoTags(seoData, settings);
  const jsonLd = buildJsonLd(seoData, settings);
  const verificationTags = buildVerificationTags(settings);
  const analyticsHeadTags = buildAnalyticsHeadTags(settings);
  const bodyStartTags = buildBodyStartTags(settings);

  // Render sidebar if enabled
  const hasSidebar = settings.navigation.sidebar.enabled && sidebar.length > 0;
  const sidebarHtml = hasSidebar
    ? `<aside class="sidebar" id="sidebar">${renderSidebar(sidebar, settings, 0, isStaticExport)}</aside><div class="sidebar-overlay" onclick="document.getElementById('sidebar').classList.remove('open')"></div>`
    : "";

  // Sidebar toggle buttons
  const menuIcon = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" x2="20" y1="7" y2="7"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="17" y2="17"/></svg>`;
  const panelLeftIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/></svg>`;
  const sidebarToggle = hasSidebar
    ? `<button class="sidebar-toggle sidebar-toggle-mobile" onclick="document.getElementById('sidebar').classList.toggle('open')" aria-label="Toggle menu">${menuIcon}</button><button class="sidebar-toggle sidebar-toggle-desktop" onclick="toggleDesktopSidebar()" aria-label="Toggle sidebar" title="Toggle sidebar">${panelLeftIcon}</button>`
    : "";

  // Render TOC if enabled
  const hasToc = settings.navigation.tocEnabled && toc.length > 0;
  const hasSlides = body.includes('class="mdsvr-presentation');
  const tocHtml = hasToc
    ? `<aside class="toc-sidebar">${renderToc(toc, settings)}</aside>`
    : "";

  // Search trigger in header
  const searchTrigger = renderSearchTrigger(settings);

  // Theme toggle
  const sunIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;
  const moonIcon = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
  const themeToggle = settings.appearance.allowThemeToggle
    ? `<button class="theme-toggle" onclick="toggleTheme()" title="Toggle theme" aria-label="Toggle theme">
        <span class="theme-icon-light">${sunIcon}</span>
        <span class="theme-icon-dark">${moonIcon}</span>
       </button>`
    : "";
  const viewToggle = `<button class="view-toggle" onclick="toggleContentView()" title="Use wide content view" aria-label="Use wide content view" aria-pressed="false">
    <span class="view-icon-contained" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M20.288 16.703A1 1 0 0 0 22 16V8a1 1 0 0 0-1.712-.703l-3.99 3.991a1 1 0 0 0-.001 1.424z"/><path d="M3.712 16.703A1 1 0 0 1 2 16V8a1 1 0 0 1 1.712-.703l3.99 3.991a1 1 0 0 1 .001 1.424z"/></svg></span>
    <span class="view-icon-wide" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"/><path d="M17.712 16.703A1 1 0 0 1 15.999 16V8a1 1 0 0 1 1.713-.703l3.99 3.991a1 1 0 0 1 .001 1.424z"/><path d="M6.288 16.703A1 1 0 0 0 8.001 16V8a1 1 0 0 0-1.713-.703l-3.99 3.991a1 1 0 0 0-.001 1.424z"/></svg></span>
  </button>`;

  // Logo/header
  const logoHref = settings.site.logo
    ? settings.site.logo.href
    : withBasePath("/", settings, isStaticExport);
  let logoHtml: string;
  if (settings.site.logo) {
    logoHtml = `<a href="${logoHref}" class="site-logo">
        <img src="${settings.site.logo.src}" alt="${settings.site.logo.alt}" />
       </a>`;
  } else {
    const [siteName, ...tagParts] = settings.site.title.split("|");
    const siteTag = tagParts.join("|").trim();
    const mark = escapeHtml(
      (siteName.trim().charAt(0) || "M").toUpperCase(),
    );
    logoHtml = `<a href="${logoHref}" class="site-logo">
        <span class="site-logo-mark" aria-hidden="true">${mark}</span>
        <span class="site-logo-text">
          <span class="site-logo-name">${escapeHtml(siteName.trim())}</span>
          ${siteTag ? `<span class="site-logo-sep" aria-hidden="true">/</span><span class="site-logo-tag">${escapeHtml(siteTag)}</span>` : ""}
        </span>
       </a>`;
  }

  // Footer
  const footerLinks = settings.footer.links
    .map(
      (link: { href: string; label: string }) =>
        `<a href="${link.href}">${escapeHtml(link.label)}</a>`,
    )
    .join(" | ");
  const footerHtml = `<footer class="footer">
    <div class="footer-content">
      <span>${escapeHtml(settings.footer.text)}</span>
      ${footerLinks ? `<span class="footer-links">${footerLinks}</span>` : ""}
    </div>
  </footer>`;

  // Breadcrumbs
  const breadcrumbs = settings.navigation.breadcrumbs
    ? renderBreadcrumbs(urlPath, settings, sidebar, title, isStaticExport)
    : "";

  // Prev/Next links
  let prevNextHtml = "";
  if (settings.navigation.prevNextLinks && sidebar.length > 0) {
    const { prev, next } = getPrevNext(sidebar, urlPath);
    if (prev || next) {
      prevNextHtml = `<nav class="prev-next-nav">
        ${prev ? `<a href="${withBasePath(prev.href, settings, isStaticExport)}" class="prev-next-card prev-card"><span class="prev-next-label">← Prev</span><span class="prev-next-title">${escapeHtml(prev.title)}</span></a>` : `<span></span>`}
        ${next ? `<a href="${withBasePath(next.href, settings, isStaticExport)}" class="prev-next-card next-card"><span class="prev-next-label">Next →</span><span class="prev-next-title">${escapeHtml(next.title)}</span></a>` : `<span></span>`}
      </nav>`;
    }
  }

  return `<!DOCTYPE html>
<html lang="${settings.site.language}" data-theme="${defaultTheme}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${themeScript}
  ${seoTags}
  ${jsonLd}
  ${verificationTags}
  ${settings.site.favicon ? `<link rel="icon" href="${escapeHtml(withBasePath(normalizeAssetPath(settings.site.favicon), settings, isStaticExport))}">` : ""}
  ${body.includes('class="katex') ? '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css" crossorigin="anonymous">' : ""}
  <style>
${getBaseStyles(settings)}
${getHighlightJsStyles(settings, hasSlides)}
${hasSlides ? getSlidesStyles() : ""}
  </style>
  ${analyticsHeadTags}
</head>
<body>
  ${bodyStartTags}
  <header class="site-header">
    <div class="header-left">
      ${sidebarToggle}
      ${logoHtml}
    </div>
    <div class="header-right">
      ${searchTrigger}
      ${viewToggle}
      ${themeToggle}
    </div>
  </header>

  <div class="site-container${hasToc ? " has-toc" : ""}">
    ${sidebarHtml}
    <main class="content">
      ${breadcrumbs}
      <article class="markdown-body">
        ${body}
      </article>
      ${prevNextHtml}
      ${footerHtml}
    </main>
    ${tocHtml}
  </div>

  ${renderSearchModal(settings)}
  ${settings.search.enabled ? getSearchInlineScript(settings.generate.basePath) : ""}

  <script>
function toggleTheme() {
  var current = document.documentElement.getAttribute('data-theme');
  var next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
}

function updateContentViewToggle() {
  var isWide = document.documentElement.getAttribute('data-content-view') === 'wide';
  var button = document.querySelector('.view-toggle');
  if (!button) return;
  var label = isWide ? 'Use contained content view' : 'Use wide content view';
  button.setAttribute('title', label);
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-pressed', String(isWide));
}

function toggleContentView() {
  var isWide = document.documentElement.getAttribute('data-content-view') === 'wide';
  var next = isWide ? 'contained' : 'wide';
  document.documentElement.setAttribute('data-content-view', next);
  localStorage.setItem('content-view', next);
  updateContentViewToggle();
}

function toggleDesktopSidebar() {
  var collapsed = document.body.classList.toggle('sidebar-collapsed');
  localStorage.setItem('sidebar-collapsed', collapsed ? '1' : '0');
}

function initSidebarState() {
  if (localStorage.getItem('sidebar-collapsed') === '1') {
    document.body.classList.add('sidebar-collapsed');
  }
}

// Sidebar collapse/expand
function initSidebarToggle() {
  var headers = document.querySelectorAll('.nav-item-header');
  headers.forEach(function(header) {
    header.addEventListener('click', function(e) {
      if (e.target && e.target.closest && e.target.closest('a')) return;
      e.preventDefault();
      var isExpanded = header.getAttribute('data-expanded') === 'true';
      var next = !isExpanded;
      header.setAttribute('data-expanded', String(next));
      var toggle = header.querySelector('.nav-toggle');
      if (toggle) {
        toggle.setAttribute('aria-expanded', String(next));
      }
      var navItem = header.closest('.nav-item');
      var children = navItem.querySelector('.nav-children');
      if (children) {
        children.setAttribute('data-expanded', String(next));
      }
    });
  });
}

// Keep the active page visible inside the sidebar without touching page scroll
function scrollActiveNavIntoView() {
  var sidebar = document.getElementById('sidebar');
  if (!sidebar) return;
  var active = sidebar.querySelector('li.nav-item.active .nav-link');
  if (!active) return;
  var linkRect = active.getBoundingClientRect();
  var sideRect = sidebar.getBoundingClientRect();
  if (linkRect.top < sideRect.top || linkRect.bottom > sideRect.bottom) {
    sidebar.scrollTop += linkRect.top - sideRect.top - sideRect.height / 3;
  }
}

// Listen for system theme changes
if (window.matchMedia) {
  var mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  mediaQuery.addListener(function(e) {
    if (localStorage.getItem('theme') === 'system' || !localStorage.getItem('theme')) {
      var next = e.matches ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
    }
  });
}

// Mermaid toolbar interactivity
function initMermaidToolbars() {
  var fullscreenIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 15 6 6"/><path d="m15 9 6-6"/><path d="M21 16v5h-5"/><path d="M21 8V3h-5"/><path d="M3 16v5h5"/><path d="m3 21 6-6"/><path d="M3 8V3h5"/><path d="M9 9 3 3"/></svg>';
  var shrinkIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8"/><path d="M9 19.8V15m0 0H4.2M9 15l-6 6"/><path d="M15 4.2V9m0 0h4.8M15 9l6-6"/><path d="M9 4.2V9m0 0H4.2M9 9 3 3"/></svg>';

  var containers = document.querySelectorAll('.mermaid-container');
  containers.forEach(function(container) {
    var chartBtn = container.querySelector('.mermaid-btn-chart');
    var fullscreenBtn = container.querySelector('.mermaid-btn-fullscreen');
    var codeBtn = container.querySelector('.mermaid-btn-code');
    var zoomInBtn = container.querySelector('.mermaid-btn-zoom-in');
    var zoomOutBtn = container.querySelector('.mermaid-btn-zoom-out');
    var chartDiv = container.querySelector('.mermaid-chart');
    var mermaidInner = container.querySelector('.mermaid');
    var zoom = 1;
    var panX = 0;
    var panY = 0;
    var isDragging = false;
    var dragStartX = 0;
    var dragStartY = 0;
    var dragStartPanX = 0;
    var dragStartPanY = 0;
    if (chartBtn) chartBtn.classList.add('active');

    function setFullscreenIcon(isFullscreen) {
      if (!fullscreenBtn) return;
      fullscreenBtn.innerHTML = isFullscreen ? shrinkIcon : fullscreenIcon;
      fullscreenBtn.setAttribute('title', isFullscreen ? 'Exit fullscreen' : 'Fullscreen');
    }

    function applyTransform() {
      if (mermaidInner) {
        var svg = mermaidInner.querySelector('svg');
        if (svg) {
          svg.style.transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + zoom + ')';
          svg.style.transformOrigin = 'center center';
        }
      }
    }

    function resetTransform() {
      zoom = 1;
      panX = 0;
      panY = 0;
      if (mermaidInner) {
        var svg = mermaidInner.querySelector('svg');
        if (svg) {
          svg.style.transform = '';
          svg.style.transformOrigin = '';
        }
        mermaidInner.style.cursor = '';
      }
    }

    function clearActive() {
      if (chartBtn) chartBtn.classList.remove('active');
      if (fullscreenBtn) fullscreenBtn.classList.remove('active');
      if (codeBtn) codeBtn.classList.remove('active');
    }

    function fitToViewport() {
      if (!chartDiv) return;
      var svg = chartDiv.querySelector('svg');
      if (!svg) return;
      resetTransform();
      svg.style.maxWidth = '100%';
      svg.style.maxHeight = '100%';
      svg.style.width = 'auto';
      svg.style.height = 'auto';
    }

    function resetFromViewport() {
      if (!chartDiv) return;
      var svg = chartDiv.querySelector('svg');
      if (svg) {
        svg.style.maxWidth = '100%';
        svg.style.maxHeight = '';
        svg.style.width = '';
        svg.style.height = '';
      }
      resetTransform();
    }

    // Wheel zoom and drag/pan (fullscreen only)
    if (chartDiv) {
      chartDiv.addEventListener('wheel', function(e) {
        if (!container.classList.contains('fullscreen')) return;
        e.preventDefault();
        var delta = e.deltaY > 0 ? -0.03 : 0.03;
        var newZoom = Math.min(Math.max(zoom + delta, 0.5), 10);
        // Zoom toward mouse cursor position
        var rect = mermaidInner ? mermaidInner.getBoundingClientRect() : chartDiv.getBoundingClientRect();
        var mouseX = e.clientX - rect.left - rect.width / 2;
        var mouseY = e.clientY - rect.top - rect.height / 2;
        panX = panX - mouseX * (newZoom / zoom - 1);
        panY = panY - mouseY * (newZoom / zoom - 1);
        zoom = newZoom;
        applyTransform();
      }, { passive: false });

      chartDiv.addEventListener('mousedown', function(e) {
        if (!container.classList.contains('fullscreen')) return;
        if (e.button !== 0) return;
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        dragStartPanX = panX;
        dragStartPanY = panY;
        chartDiv.style.cursor = 'grabbing';
        if (mermaidInner) mermaidInner.style.cursor = 'grabbing';
        e.preventDefault();
      });
    }

    document.addEventListener('mousemove', function(e) {
      if (!isDragging) return;
      panX = dragStartPanX + (e.clientX - dragStartX);
      panY = dragStartPanY + (e.clientY - dragStartY);
      applyTransform();
    });

    document.addEventListener('mouseup', function(e) {
      if (!isDragging) return;
      isDragging = false;
      if (chartDiv) chartDiv.style.cursor = '';
      if (mermaidInner) mermaidInner.style.cursor = '';
    });

    if (chartBtn) {
      chartBtn.addEventListener('click', function() {
        container.removeAttribute('data-mode');
        container.classList.remove('fullscreen');
        document.body.style.overflow = '';
        resetFromViewport();
        clearActive();
        chartBtn.classList.add('active');
        setFullscreenIcon(false);
      });
    }

    if (codeBtn) {
      codeBtn.addEventListener('click', function() {
        container.classList.remove('fullscreen');
        document.body.style.overflow = '';
        resetFromViewport();
        container.setAttribute('data-mode', 'code');
        clearActive();
        codeBtn.classList.add('active');
        setFullscreenIcon(false);
      });
    }

    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', function() {
        if (container.classList.contains('fullscreen')) {
          container.removeAttribute('data-mode');
          container.classList.remove('fullscreen');
          document.body.style.overflow = '';
          resetFromViewport();
          clearActive();
          if (chartBtn) chartBtn.classList.add('active');
          setFullscreenIcon(false);
        } else {
          container.removeAttribute('data-mode');
          container.classList.add('fullscreen');
          document.body.style.overflow = 'hidden';
          clearActive();
          fullscreenBtn.classList.add('active');
          setFullscreenIcon(true);
          setTimeout(fitToViewport, 0);
        }
      });
    }

    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', function() {
        if (!container.classList.contains('fullscreen')) return;
        zoom = Math.min(zoom + 0.25, 10);
        applyTransform();
      });
    }

    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', function() {
        if (!container.classList.contains('fullscreen')) return;
        zoom = Math.max(zoom - 0.25, 0.5);
        applyTransform();
      });
    }
  });

  // ESC to exit fullscreen
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var target = document.querySelector('.mermaid-container.fullscreen');
      if (target) {
        target.classList.remove('fullscreen');
        document.body.style.overflow = '';
        var btns = target.querySelectorAll('.mermaid-btn');
        btns.forEach(function(b) { b.classList.remove('active'); });
        var chartBtn = target.querySelector('.mermaid-btn-chart');
        if (chartBtn) chartBtn.classList.add('active');
        var fsBtn = target.querySelector('.mermaid-btn-fullscreen');
        if (fsBtn) {
          fsBtn.innerHTML = fullscreenIcon;
          fsBtn.setAttribute('title', 'Fullscreen');
        }
        // Reset SVG sizing
        var chartDiv = target.querySelector('.mermaid-chart');
        var mermaidInner = target.querySelector('.mermaid');
        if (mermaidInner) {
          var svg = mermaidInner.querySelector('svg');
          if (svg) {
            svg.style.transform = '';
            svg.style.transformOrigin = '';
          }
          mermaidInner.style.cursor = '';
        }
        if (chartDiv) {
          chartDiv.style.cursor = '';
          var svg = chartDiv.querySelector('svg');
          if (svg) {
            svg.style.maxWidth = '100%';
            svg.style.maxHeight = '';
            svg.style.width = '';
            svg.style.height = '';
          }
        }
      }
    }
  });
}

// Code block toolbar interactivity
function initCodeBlockToolbars() {
  var copyIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  var copiedIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 6L9 17l-5-5"/></svg>';
  var wrapIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 16-3 3 3 3"/><path d="M3 12h14.5a1 1 0 0 1 0 7H13"/><path d="M3 19h6"/><path d="M3 5h18"/></svg>';
  var unwrapIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h6"/></svg>';
  var fullscreenIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 15 6 6"/><path d="m15 9 6-6"/><path d="M21 16v5h-5"/><path d="M21 8V3h-5"/><path d="M3 16v5h5"/><path d="m3 21 6-6"/><path d="M3 8V3h5"/><path d="M9 9 3 3"/></svg>';
  var shrinkIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8"/><path d="M9 19.8V15m0 0H4.2M9 15l-6 6"/><path d="M15 4.2V9m0 0h4.8M15 9l6-6"/><path d="M9 4.2V9m0 0H4.2M9 9 3 3"/></svg>';
  var wrapKey = 'code-block-wrap';
  var savedWrap = localStorage.getItem(wrapKey) === '1';

  function applyGlobalWrap(isWrapped) {
    document.querySelectorAll('.code-block-container').forEach(function(c) {
      var btn = c.querySelector('.code-block-btn-wrap');
      if (isWrapped) {
        c.classList.add('wrap');
        if (btn) {
          btn.innerHTML = unwrapIcon;
          btn.setAttribute('title', 'Unwrap code');
          btn.setAttribute('aria-label', 'Unwrap code');
        }
      } else {
        c.classList.remove('wrap');
        if (btn) {
          btn.innerHTML = wrapIcon;
          btn.setAttribute('title', 'Wrap code');
          btn.setAttribute('aria-label', 'Wrap code');
        }
      }
    });
  }

  if (savedWrap) {
    applyGlobalWrap(true);
  }

  var containers = document.querySelectorAll('.code-block-container');
  containers.forEach(function(container) {
    var copyBtn = container.querySelector('.code-block-btn-copy');
    var wrapBtn = container.querySelector('.code-block-btn-wrap');
    var fullscreenBtn = container.querySelector('.code-block-btn-fullscreen');

    function getRawCode() {
      return container.getAttribute('data-code') || '';
    }

    function fallbackCopy(text) {
      var textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        if (copyBtn) {
          copyBtn.classList.add('active');
          copyBtn.innerHTML = copiedIcon;
          setTimeout(function() {
            copyBtn.classList.remove('active');
            copyBtn.innerHTML = copyIcon;
          }, 1000);
        }
      } catch (err) {
        // ignore
      }
      document.body.removeChild(textarea);
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        var code = getRawCode();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function() {
            copyBtn.classList.add('active');
            copyBtn.innerHTML = copiedIcon;
            setTimeout(function() {
              copyBtn.classList.remove('active');
              copyBtn.innerHTML = copyIcon;
            }, 1000);
          }).catch(function() {
            fallbackCopy(code);
          });
        } else {
          fallbackCopy(code);
        }
      });
    }

    if (wrapBtn) {
      wrapBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        var isWrapped = !container.classList.contains('wrap');
        localStorage.setItem(wrapKey, isWrapped ? '1' : '0');
        applyGlobalWrap(isWrapped);
      });
    }

    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        if (container.classList.contains('fullscreen')) {
          container.classList.remove('fullscreen');
          document.body.style.overflow = '';
          fullscreenBtn.innerHTML = fullscreenIcon;
          fullscreenBtn.setAttribute('title', 'Fullscreen');
        } else {
          container.classList.add('fullscreen');
          document.body.style.overflow = 'hidden';
          fullscreenBtn.innerHTML = shrinkIcon;
          fullscreenBtn.setAttribute('title', 'Exit fullscreen');
        }
      });
    }
  });

  // ESC to exit fullscreen
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var target = document.querySelector('.code-block-container.fullscreen');
      if (target) {
        target.classList.remove('fullscreen');
        document.body.style.overflow = '';
        var fsBtn = target.querySelector('.code-block-btn-fullscreen');
        if (fsBtn) {
          fsBtn.innerHTML = fullscreenIcon;
          fsBtn.setAttribute('title', 'Fullscreen');
        }
      }
    }
  });
}

function initTableToolbars() {
  var fullscreenIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 15 6 6"/><path d="m15 9 6-6"/><path d="M21 16v5h-5"/><path d="M21 8V3h-5"/><path d="M3 16v5h5"/><path d="m3 21 6-6"/><path d="M3 8V3h5"/><path d="M9 9 3 3"/></svg>';
  var shrinkIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 15 6 6m-6-6v4.8m0-4.8h4.8"/><path d="M9 19.8V15m0 0H4.2M9 15l-6 6"/><path d="M15 4.2V9m0 0h4.8M15 9l6-6"/><path d="M9 4.2V9m0 0H4.2M9 9 3 3"/></svg>';

  function setFullscreen(wrapper, isFullscreen) {
    var button = wrapper.querySelector('.table-btn-fullscreen');
    wrapper.classList.toggle('fullscreen', isFullscreen);
    document.body.style.overflow = isFullscreen ? 'hidden' : '';
    if (button) {
      button.innerHTML = isFullscreen ? shrinkIcon : fullscreenIcon;
      button.setAttribute('title', isFullscreen ? 'Exit fullscreen table' : 'Fullscreen table');
      button.setAttribute('aria-label', isFullscreen ? 'Exit fullscreen table' : 'Fullscreen table');
      button.setAttribute('aria-pressed', String(isFullscreen));
    }
  }

  document.querySelectorAll('.markdown-body table').forEach(function(table) {
    if (table.closest('.dir-listing')) return;
    var wrapper = table.parentElement;
    if (!wrapper || !wrapper.classList.contains('table-wrapper')) {
      wrapper = document.createElement('div');
      wrapper.className = 'table-wrapper';
      table.parentNode.insertBefore(wrapper, table);
      wrapper.appendChild(table);
    }
    var toolbar = wrapper.querySelector('.table-toolbar');
    if (!toolbar) {
      toolbar = document.createElement('div');
      toolbar.className = 'table-toolbar';
      wrapper.insertBefore(toolbar, table);
    }
    var button = toolbar.querySelector('.table-btn-fullscreen');
    if (!button) {
      button = document.createElement('button');
      button.className = 'table-btn-fullscreen';
      button.type = 'button';
      button.innerHTML = fullscreenIcon;
      button.setAttribute('title', 'Fullscreen table');
      button.setAttribute('aria-label', 'Fullscreen table');
      toolbar.appendChild(button);
    }
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', function() {
      var isFullscreen = wrapper.classList.contains('fullscreen');
      var openTable = document.querySelector('.table-wrapper.fullscreen');
      if (openTable && openTable !== wrapper) setFullscreen(openTable, false);
      setFullscreen(wrapper, !isFullscreen);
    });
  });

  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Escape') return;
    var wrapper = document.querySelector('.table-wrapper.fullscreen');
    if (wrapper) {
      setFullscreen(wrapper, false);
      var button = wrapper.querySelector('.table-btn-fullscreen');
      if (button) button.focus();
    }
  });
}

// File-listing cards collapse via their header toggle; the state persists
// across pages in localStorage like the sidebar preference.
function initDirListings() {
  var KEY = 'dir-listing-collapsed';
  var collapsed = false;
  try { collapsed = localStorage.getItem(KEY) === '1'; } catch (e) {}

  function apply(listing, isCollapsed) {
    var body = listing.querySelector('.dir-listing-body');
    var toggle = listing.querySelector('.dir-listing-toggle');
    if (!body || !toggle) return;
    body.hidden = isCollapsed;
    listing.classList.toggle('collapsed', isCollapsed);
    toggle.setAttribute('aria-expanded', String(!isCollapsed));
    var label = isCollapsed ? 'Expand file list' : 'Collapse file list';
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('title', label);
  }

  document.querySelectorAll('.dir-listing').forEach(function(listing) {
    var toggle = listing.querySelector('.dir-listing-toggle');
    if (!toggle) return;
    apply(listing, collapsed);
    toggle.addEventListener('click', function() {
      collapsed = toggle.getAttribute('aria-expanded') === 'true';
      try { localStorage.setItem(KEY, collapsed ? '1' : '0'); } catch (e) {}
      document.querySelectorAll('.dir-listing').forEach(function(other) {
        apply(other, collapsed);
      });
    });
  });
}

// Quiz interactivity: grade answers client-side, persist stats per-user in
// localStorage. Answers live in data-answer attributes (honor system — this
// is self-study, not a secure assessment).
function initQuizzes() {
  function readStats(quizId) {
    try {
      var raw = localStorage.getItem('mdsvr-quiz:' + quizId);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveStats(quizId, score, total) {
    var stats = readStats(quizId) || { attempts: 0, best: 0 };
    stats.attempts += 1;
    stats.last = score;
    stats.total = total;
    stats.best = Math.max(stats.best || 0, score);
    stats.lastAt = Math.floor(Date.now() / 1000);
    try {
      localStorage.setItem('mdsvr-quiz:' + quizId, JSON.stringify(stats));
    } catch (e) { /* storage unavailable */ }
    return stats;
  }
  function attemptsLabel(stats) {
    return 'Best: ' + stats.best + '/' + stats.total + ' · ' + stats.attempts + (stats.attempts === 1 ? ' attempt' : ' attempts');
  }

  document.querySelectorAll('.quiz').forEach(function(quiz) {
    if (quiz.classList.contains('quiz-error')) return;
    var quizId = quiz.getAttribute('data-quiz-id') || '';
    var mode = quiz.getAttribute('data-quiz-mode') || 'exam';
    var questions = Array.prototype.slice.call(quiz.querySelectorAll('.quiz-question'));
    var progressEl = quiz.querySelector('.quiz-progress');
    var checkBtn = quiz.querySelector('.quiz-check');
    var resetBtn = quiz.querySelector('.quiz-reset');
    var resultEl = quiz.querySelector('.quiz-result');
    if (mode === 'practice' && checkBtn) checkBtn.hidden = true;

    function isAnswered(q) {
      if (q.getAttribute('data-qtype') === 'self-check') {
        return !!q.getAttribute('data-marked');
      }
      var inputs = q.querySelectorAll('.quiz-option input');
      for (var i = 0; i < inputs.length; i++) {
        if (inputs[i].checked) return true;
      }
      return false;
    }

    function updateProgress() {
      if (!progressEl) return;
      var answered = 0;
      questions.forEach(function(q) { if (isAnswered(q)) answered++; });
      var stats = readStats(quizId);
      var text = answered + '/' + questions.length;
      if (stats && stats.attempts) text += ' · ' + attemptsLabel(stats);
      progressEl.textContent = text;
    }
    updateProgress();

    function gradeQuestion(q) {
      var qtype = q.getAttribute('data-qtype');
      var explanation = q.querySelector('.quiz-explanation');
      if (explanation) explanation.hidden = false;

      if (qtype === 'self-check') {
        var model = q.querySelector('.quiz-model-answer');
        var selfMark = q.querySelector('.quiz-self-mark');
        if (model) model.hidden = false;
        if (selfMark) selfMark.hidden = false;
        var marked = q.getAttribute('data-marked');
        if (!marked) return 'unanswered';
        q.classList.add(marked === 'correct' ? 'answered-correct' : 'answered-incorrect');
        return marked === 'correct' ? 'correct' : 'incorrect';
      }

      var answer = q.getAttribute('data-answer') || '';
      var labels = q.querySelectorAll('.quiz-option');
      var answered = false;
      var correct = false;

      if (qtype === 'multiple') {
        var expected = {};
        answer.split(',').forEach(function(a) { expected[a.trim()] = true; });
        var seen = {};
        correct = true;
        labels.forEach(function(label, idx) {
          var input = label.querySelector('input');
          var isExpected = expected[String(idx)] === true;
          if (input.checked) {
            answered = true;
            if (isExpected) {
              seen[String(idx)] = true;
              label.classList.add('correct');
            } else {
              correct = false;
              label.classList.add('incorrect');
            }
          } else if (isExpected) {
            label.classList.add('correct');
          }
        });
        if (answered) {
          for (var k in expected) { if (!seen[k]) correct = false; }
        }
      } else {
        var correctIdx = qtype === 'single'
          ? parseInt(answer, 10)
          : (answer === 'true' ? 0 : 1);
        var checkedIdx = -1;
        labels.forEach(function(label, idx) {
          var input = label.querySelector('input');
          if (input.checked) { checkedIdx = idx; answered = true; }
          if (idx === correctIdx) label.classList.add('correct');
        });
        if (answered && checkedIdx !== correctIdx) {
          labels[checkedIdx].classList.add('incorrect');
        }
        correct = checkedIdx === correctIdx;
      }

      if (!answered) return 'unanswered';
      q.classList.add(correct ? 'answered-correct' : 'answered-incorrect');
      return correct ? 'correct' : 'incorrect';
    }

    function lockQuestion(q) {
      q.classList.add('graded');
      q.querySelectorAll('input').forEach(function(input) { input.disabled = true; });
      q.querySelectorAll('button').forEach(function(btn) {
        if (!btn.classList.contains('quiz-reveal')) btn.disabled = true;
      });
      var reveal = q.querySelector('.quiz-reveal');
      if (reveal) reveal.hidden = true;
    }

    function showResult() {
      if (!resultEl) return;
      var correct = 0;
      var unanswered = 0;
      var byType = {};
      questions.forEach(function(q) {
        var r = q.getAttribute('data-result');
        var t = q.getAttribute('data-qtype') || '?';
        if (!byType[t]) byType[t] = { c: 0, n: 0 };
        byType[t].n++;
        if (r === 'correct') { correct++; byType[t].c++; }
        else if (r === 'unanswered') unanswered++;
      });
      var total = questions.length;
      var pct = total ? Math.round((correct / total) * 100) : 0;
      var stats = saveStats(quizId, correct, total);
      var parts = [];
      for (var t in byType) parts.push(t + ' ' + byType[t].c + '/' + byType[t].n);
      resultEl.innerHTML =
        '<div class="quiz-score">Correct ' + correct + '/' + total + ' — ' + pct + '%' + (unanswered ? ' · ' + unanswered + ' unanswered' : '') + '</div>' +
        '<div class="quiz-breakdown">' + parts.join(' · ') + '</div>' +
        '<div class="quiz-history">' + attemptsLabel(stats) + '</div>';
      resultEl.hidden = false;
    }

    function finishAttempt() {
      questions.forEach(function(q) {
        q.setAttribute('data-result', gradeQuestion(q));
        lockQuestion(q);
      });
      if (checkBtn) checkBtn.hidden = true;
      if (resetBtn) resetBtn.hidden = false;
      showResult();
      updateProgress();
    }

    if (checkBtn) {
      checkBtn.addEventListener('click', function() {
        if (mode !== 'exam') return;
        finishAttempt();
      });
    }

    // Practice mode: per-question check buttons grade one question at a time.
    questions.forEach(function(q) {
      var practiceBtn = q.querySelector('.quiz-practice-check');
      if (practiceBtn) {
        practiceBtn.addEventListener('click', function() {
          if (q.classList.contains('graded')) return;
          q.setAttribute('data-result', gradeQuestion(q));
          lockQuestion(q);
          var allGraded = questions.every(function(qq) { return qq.classList.contains('graded'); });
          if (allGraded) {
            if (resetBtn) resetBtn.hidden = false;
            showResult();
          }
          updateProgress();
        });
      }
    });

    // Self-check: reveal model answer, then let the user self-report.
    questions.forEach(function(q) {
      if (q.getAttribute('data-qtype') !== 'self-check') return;
      var reveal = q.querySelector('.quiz-reveal');
      var model = q.querySelector('.quiz-model-answer');
      var selfMark = q.querySelector('.quiz-self-mark');
      if (reveal) {
        reveal.addEventListener('click', function() {
          if (model) model.hidden = false;
          if (selfMark) selfMark.hidden = false;
          reveal.hidden = true;
        });
      }
      if (selfMark) {
        selfMark.querySelectorAll('button[data-mark]').forEach(function(btn) {
          btn.addEventListener('click', function() {
            q.setAttribute('data-marked', btn.getAttribute('data-mark'));
            selfMark.querySelectorAll('button').forEach(function(b) { b.classList.remove('selected'); });
            btn.classList.add('selected');
            updateProgress();
            // In practice mode a self-mark resolves the question immediately.
            if (mode === 'practice' && !q.classList.contains('graded')) {
              q.setAttribute('data-result', gradeQuestion(q));
              lockQuestion(q);
              var allGraded = questions.every(function(qq) { return qq.classList.contains('graded'); });
              if (allGraded) {
                if (resetBtn) resetBtn.hidden = false;
                showResult();
              }
              updateProgress();
            }
          });
        });
      }
    });

    quiz.addEventListener('change', function(e) {
      if (e.target && e.target.matches && e.target.matches('.quiz-option input')) {
        updateProgress();
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', function() {
        questions.forEach(function(q) {
          q.classList.remove('graded', 'answered-correct', 'answered-incorrect');
          q.removeAttribute('data-result');
          q.removeAttribute('data-marked');
          q.querySelectorAll('input').forEach(function(input) {
            input.checked = false;
            input.disabled = false;
          });
          q.querySelectorAll('button').forEach(function(btn) { btn.disabled = false; });
          q.querySelectorAll('.quiz-option').forEach(function(label) {
            label.classList.remove('correct', 'incorrect');
          });
          q.querySelectorAll('.quiz-explanation, .quiz-model-answer, .quiz-self-mark').forEach(function(el) {
            el.hidden = true;
          });
          var reveal = q.querySelector('.quiz-reveal');
          if (reveal) reveal.hidden = false;
          q.querySelectorAll('.quiz-self-mark button').forEach(function(btn) {
            btn.classList.remove('selected');
          });
        });
        if (resultEl) { resultEl.hidden = true; resultEl.innerHTML = ''; }
        resetBtn.hidden = true;
        if (checkBtn && mode === 'exam') checkBtn.hidden = false;
        updateProgress();
      });
    }
  });
}

// Flashcard decks: click the card (or press Enter/Space) to flip front/back
// with a 3D rotate; the slivers of neighbouring cards on either side are the
// prev/next controls. Delegated so no per-deck wiring is needed.
function initFlashcards() {
  function cardIndex(deck) {
    var cards = deck.querySelectorAll('.flashcard');
    for (var i = 0; i < cards.length; i++) {
      if (!cards[i].hidden && !cards[i].classList.contains('flashcard-exiting')) return i;
    }
    return -1;
  }
  function updatePeeks(deck) {
    var cards = deck.querySelectorAll('.flashcard');
    var idx = cardIndex(deck);
    var prev = deck.querySelector('.flashcard-peek-prev');
    var next = deck.querySelector('.flashcard-peek-next');
    if (prev) prev.hidden = idx <= 0;
    if (next) next.hidden = idx === -1 || idx >= cards.length - 1;
    var count = deck.querySelector('.flashcard-touch-count');
    if (count && idx >= 0) count.textContent = idx + 1 + ' / ' + cards.length;
  }
  // Timestamp of the last real swipe; a release click inside 350ms is the
  // same gesture, not a flip.
  var suppressClickUntil = 0;
  function flipCard(card) {
    if (card) card.classList.toggle('flipped');
  }
  function showCard(deck, delta) {
    var cards = deck.querySelectorAll('.flashcard');
    var idx = cardIndex(deck);
    if (idx === -1) return;
    var next = Math.min(cards.length - 1, Math.max(0, idx + delta));
    if (next === idx) return;
    var old = cards[idx];
    var dir = delta > 0 ? 'next' : 'prev';
    // The outgoing card slides away in the swipe direction; the incoming
    // card slides in from the same side, matching the drag motion.
    old.classList.add('flashcard-exiting', 'flashcard-exit-' + dir);
    setTimeout(function() {
      old.hidden = true;
      old.classList.remove('flashcard-exiting', 'flashcard-exit-next', 'flashcard-exit-prev');
      old.style.transform = '';
      old.style.transition = '';
    }, 250);
    var card = cards[next];
    card.hidden = false;
    card.classList.remove('flipped', 'flashcard-enter-next', 'flashcard-enter-prev');
    card.style.transform = '';
    card.style.transition = '';
    void card.offsetWidth;
    card.classList.add('flashcard-enter-' + dir);
    updatePeeks(deck);
  }
  document.addEventListener('click', function(e) {
    var target = e.target && e.target.closest ? e.target : null;
    if (!target) return;
    var peek = target.closest('.flashcard-peek');
    if (peek) {
      var deck = peek.closest('.flashcard-deck');
      if (!deck) return;
      showCard(deck, peek.classList.contains('flashcard-peek-prev') ? -1 : 1);
      return;
    }
    var inner = target.closest('.flashcard-inner');
    if (inner && Date.now() >= suppressClickUntil) {
      flipCard(inner.closest('.flashcard'));
    }
  });
  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var inner = e.target && e.target.closest ? e.target.closest('.flashcard-inner') : null;
    if (!inner) return;
    e.preventDefault();
    flipCard(inner.closest('.flashcard'));
  });
  // Touch swipe flips through the deck with an elastic drag; vertical pans
  // are left to the browser (touch-action: pan-y on .flashcard).
  document.addEventListener('touchstart', function(e) {
    var inner = e.target && e.target.closest ? e.target.closest('.flashcard-inner') : null;
    if (!inner) return;
    var t = e.touches[0];
    inner._swipe = { x: t.clientX, y: t.clientY, dx: 0, vx: 0, lastX: t.clientX, lastT: Date.now() };
  }, { passive: true });
  document.addEventListener('touchmove', function(e) {
    var inner = e.target && e.target.closest ? e.target.closest('.flashcard-inner') : null;
    var s = inner && inner._swipe;
    if (!s) return;
    var t = e.touches[0];
    var dx = t.clientX - s.x;
    var dy = t.clientY - s.y;
    if (Math.abs(dy) > Math.abs(dx)) { s.dx = 0; return; }
    s.dx = dx;
    var now = Date.now();
    var dt = now - s.lastT;
    if (dt > 0) s.vx = (t.clientX - s.lastX) / dt * 1000;
    s.lastX = t.clientX;
    s.lastT = now;
    var card = inner.closest('.flashcard');
    if (card) {
      card.style.transition = 'none';
      card.style.transform = 'translateX(' + dx * 0.18 + 'px)';
    }
  }, { passive: true });
  document.addEventListener('touchend', function(e) {
    var inner = e.target && e.target.closest ? e.target.closest('.flashcard-inner') : null;
    var s = inner && inner._swipe;
    if (!s) return;
    delete inner._swipe;
    var card = inner.closest('.flashcard');
    if (card) {
      card.style.transition = '';
      card.style.transform = '';
    }
    var dx = s.dx;
    var swipe = dx < -60 || s.vx < -400 ? 1 : dx > 60 || s.vx > 400 ? -1 : 0;
    if (Math.abs(dx) > 8 || swipe !== 0) suppressClickUntil = Date.now() + 350;
    if (swipe !== 0) showCard(inner.closest('.flashcard-deck'), swipe);
  }, { passive: true });
  document.addEventListener('touchcancel', function(e) {
    var inner = e.target && e.target.closest ? e.target.closest('.flashcard-inner') : null;
    if (inner && inner._swipe) {
      delete inner._swipe;
      var card = inner.closest('.flashcard');
      if (card) {
        card.style.transition = '';
        card.style.transform = '';
      }
    }
  }, { passive: true });
}

// Cloze deletions: click a {{cN::answer}} button to reveal the answer;
// .cloze-reveal-all opens every marker in its cloze block. Buttons fire
// click on Enter/Space natively, so no key handling is needed.
function initClozes() {
  function reveal(cloze, show) {
    cloze.classList.toggle('revealed', show);
    cloze.setAttribute('aria-pressed', String(show));
    var id = cloze.getAttribute('data-cloze-id');
    cloze.setAttribute(
      'aria-label',
      (show ? 'Hide cloze answer' : 'Reveal cloze answer') + (id ? ' ' + id : ''),
    );
  }
  function syncRevealAll(block) {
    var btn = block && block.querySelector('.cloze-reveal-all');
    if (!btn) return;
    var clozes = block.querySelectorAll('.cloze');
    var allShown = clozes.length > 0 &&
      Array.prototype.every.call(clozes, function(c) {
        return c.classList.contains('revealed');
      });
    btn.textContent = allShown ? 'Hide all' : 'Reveal all';
    btn.setAttribute('aria-pressed', String(allShown));
  }
  document.addEventListener('click', function(e) {
    var target = e.target && e.target.closest ? e.target : null;
    if (!target) return;
    var revealAll = target.closest('.cloze-reveal-all');
    if (revealAll) {
      var block = revealAll.closest('.cloze-block');
      if (block) {
        var show = revealAll.getAttribute('aria-pressed') !== 'true';
        block.querySelectorAll('.cloze').forEach(function(c) {
          reveal(c, show);
        });
        syncRevealAll(block);
      }
      return;
    }
    var cloze = target.closest('.cloze');
    if (cloze) {
      reveal(cloze, !cloze.classList.contains('revealed'));
      syncRevealAll(cloze.closest('.cloze-block'));
    }
  });
}

// MDX <Tabs>: panels are pre-rendered with data-tab-panel; one delegated
// handler switches tabs without React hydration.
function initTabs() {
  function activate(tab) {
    var container = tab.closest('.tabs-container');
    if (!container) return;
    var index = tab.getAttribute('data-tab-index');
    container.querySelectorAll('.tab').forEach(function(t) {
      var isActive = t === tab;
      t.classList.toggle('active', isActive);
      t.setAttribute('aria-selected', String(isActive));
    });
    container.querySelectorAll('[data-tab-panel]').forEach(function(panel) {
      panel.hidden = panel.getAttribute('data-tab-panel') !== index;
    });
  }
  document.addEventListener('click', function(e) {
    var tab = e.target && e.target.closest ? e.target.closest('.tabs .tab[data-tab-index]') : null;
    if (tab) activate(tab);
  });
  document.addEventListener('keydown', function(e) {
    var tab = e.target && e.target.closest ? e.target.closest('.tabs .tab[data-tab-index]') : null;
    if (!tab) return;
    var keys = { ArrowLeft: -1, ArrowRight: 1, Home: 'first', End: 'last' };
    var dir = keys[e.key];
    if (dir === undefined) return;
    e.preventDefault();
    var tabs = Array.prototype.slice.call(
      tab.closest('.tabs').querySelectorAll('.tab[data-tab-index]'),
    );
    var idx = tabs.indexOf(tab);
    var next =
      dir === 'first' ? 0 :
      dir === 'last' ? tabs.length - 1 :
      (idx + dir + tabs.length) % tabs.length;
    tabs[next].focus();
    activate(tabs[next]);
  });
}

${hasSlides ? getSlidesScript(isStaticExport) : ""}

// Initialize sidebar toggle on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function() {
    initSidebarState();
    initSidebarToggle();
    scrollActiveNavIntoView();
    updateContentViewToggle();
    initMermaidToolbars();
    initCodeBlockToolbars();
    initTableToolbars();
    initDirListings();
    initQuizzes();
    initTabs();
    initFlashcards();
    initClozes();
    ${hasSlides ? "initSlides();" : ""}
  });
} else {
  initSidebarState();
  initSidebarToggle();
  scrollActiveNavIntoView();
  updateContentViewToggle();
  initMermaidToolbars();
  initCodeBlockToolbars();
  initTableToolbars();
  initDirListings();
  initQuizzes();
  initTabs();
  initFlashcards();
  initClozes();
  ${hasSlides ? "initSlides();" : ""}
}
  </script>
</body>
</html>`;
}

function withBasePath(
  href: string,
  settings: Settings,
  isStaticExport?: boolean,
): string {
  if (!isStaticExport) return href;
  const basePath = settings.generate.basePath || "";
  if (!basePath) return href;
  const normalizedBase = basePath.endsWith("/")
    ? basePath.slice(0, -1)
    : basePath;
  return normalizedBase + href;
}

/**
 * Normalize a configured asset path (favicon, logo) so that a bare file
 * name like `favicon.svg` becomes root-relative `/favicon.svg`. Absolute
 * and protocol-relative URLs pass through unchanged.
 */
function normalizeAssetPath(pathOrUrl: string): string {
  if (/^(https?:)?\/\//i.test(pathOrUrl)) return pathOrUrl;
  return pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
}

function renderBreadcrumbs(
  urlPath: string,
  settings: Settings,
  sidebar: NavItem[],
  title: string,
  isStaticExport?: boolean,
): string {
  // Normalize so index-file routes like "/guide/README.md" collapse to the
  // canonical directory URL — the folder crumb is already the last level.
  const normalized = normalizeUrlPath(urlPath);
  if (normalized === "/") return "";

  const parts = normalized.split("/").filter(Boolean);
  let accum = "";

  const links = parts.map((part, i) => {
    accum += "/" + part;
    const label = resolveBreadcrumbLabel({
      segment: part,
      accum,
      isLast: i === parts.length - 1,
      pageTitle: title,
      sidebar,
      settings,
    });
    if (i === parts.length - 1) {
      return `<span class="breadcrumb-current">${escapeHtml(label)}</span>`;
    }
    return `<a href="${withBasePath(`${accum}/`, settings, isStaticExport)}">${escapeHtml(label)}</a>`;
  });

  return `<nav class="breadcrumbs">
    <a href="${withBasePath("/", settings, isStaticExport)}">Home</a>
    ${links.length > 0 ? '<span class="breadcrumb-sep">/</span>' + links.join('<span class="breadcrumb-sep">/</span>') : ""}
  </nav>`;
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

function getBaseStyles(settings: Settings): string {
  const accentColor = settings.appearance.accentColor;

  return `
:root {
  --accent-color: ${accentColor};
  --header-height: 56px;
}

:root[data-theme="light"] {
  --bg: #ffffff;
  --bg-secondary: #f6f8fa;
  --border: #d1d9e0;
  --text: #1f2328;
  --text-muted: #636c76;
  --accent: var(--accent-color, #0969da);
  --code-bg: #f6f8fa;
  --sidebar-width: 260px;
  --toc-width: 220px;
}

:root[data-theme="dark"] {
  --bg: #0d1117;
  --bg-secondary: #161b22;
  --border: #30363d;
  --text: #e6edf3;
  --text-muted: #8d96a0;
  --accent: var(--accent-color, #58a6ff);
  --code-bg: #161b22;
  --sidebar-width: 260px;
  --toc-width: 220px;
}

* { box-sizing: border-box; }

/* display:flex/grid etc. on a face/panel would beat the UA [hidden] rule. */
[hidden] {
  display: none !important;
}

body {
  margin: 0;
  font-family: ${settings.appearance.fontFamily.body || "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif"};
  font-size: 16px;
  line-height: 1.6;
  color: var(--text);
  background: var(--bg);
}

.site-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--header-height);
  background: var(--bg);
  background: color-mix(in srgb, var(--bg) 82%, transparent);
  backdrop-filter: blur(14px) saturate(1.5);
  -webkit-backdrop-filter: blur(14px) saturate(1.5);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px 0 12px;
  z-index: 100;
}

.header-left, .header-right {
  display: flex;
  align-items: center;
}

.header-left {
  gap: 4px;
}

.header-right {
  gap: 6px;
}

.site-logo {
  color: var(--text);
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 9px;
  margin-left: 6px;
  min-width: 0;
}

.site-logo img {
  height: 26px;
  width: auto;
}

.site-logo-mark {
  width: 26px;
  height: 26px;
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--accent);
  background: color-mix(in srgb, var(--accent) 13%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--accent) 25%, transparent);
}

.site-logo-text {
  display: flex;
  align-items: baseline;
  min-width: 0;
}

.site-logo-name {
  font-weight: 600;
  font-size: 15px;
  letter-spacing: -0.01em;
  white-space: nowrap;
  transition: color 0.12s ease;
}

.site-logo:hover .site-logo-name {
  color: var(--accent);
}

.site-logo-sep {
  color: var(--border);
  font-weight: 300;
  margin: 0 9px;
}

.site-logo-tag {
  color: var(--text-muted);
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.search-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  width: 240px;
  padding: 0 8px 0 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-secondary);
  color: var(--text-muted);
  cursor: pointer;
  font-size: 13px;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.search-trigger:hover {
  border-color: color-mix(in srgb, var(--accent) 55%, var(--border));
  color: var(--text);
}

.search-trigger svg {
  flex-shrink: 0;
}

.search-trigger-label {
  flex: 1;
  text-align: left;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.search-shortcut {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  line-height: 1;
  padding: 3px 5px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--bg);
  color: var(--text-muted);
}

.theme-toggle, .view-toggle, .sidebar-toggle {
  background: transparent;
  border: none;
  color: var(--text-muted);
  width: 32px;
  height: 32px;
  padding: 0;
  border-radius: 8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.12s ease, color 0.12s ease;
}

.theme-toggle:hover, .view-toggle:hover, .sidebar-toggle:hover {
  background: color-mix(in srgb, var(--text) 7%, transparent);
  color: var(--text);
}

.theme-icon-light, .theme-icon-dark,
.view-icon-contained, .view-icon-wide {
  display: flex;
  align-items: center;
  justify-content: center;
}

.search-trigger:focus-visible, .theme-toggle:focus-visible,
.view-toggle:focus-visible, .sidebar-toggle:focus-visible,
.site-logo:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

.view-icon-wide {
  display: none;
}

:root[data-content-view="wide"] .view-icon-contained {
  display: none;
}

:root[data-content-view="wide"] .view-icon-wide {
  display: flex;
}

.sidebar-toggle-mobile {
  display: none;
}

.sidebar-toggle-desktop {
  display: flex;
}

@media (max-width: 860px) {
  .site-logo-sep, .site-logo-tag {
    display: none;
  }
}

@media (max-width: 768px) {
  .sidebar-toggle-mobile {
    display: flex;
  }
  .sidebar-toggle-desktop,
  .view-toggle {
    display: none;
  }
  .search-trigger {
    width: 32px;
    padding: 0;
    justify-content: center;
    border-color: transparent;
    background: transparent;
  }
  .search-trigger:hover {
    background: color-mix(in srgb, var(--text) 7%, transparent);
    border-color: transparent;
  }
  .search-trigger-label, .search-shortcut {
    display: none;
  }
}

@media (min-width: 769px) {
  body.sidebar-collapsed .sidebar {
    transform: translateX(-100%);
  }

  body.sidebar-collapsed .content {
    margin-left: 0;
    max-width: 100%;
  }
}

@media (min-width: 1025px) {
  body.sidebar-collapsed .has-toc .content {
    max-width: calc(100% - var(--toc-width));
  }
}

.site-container {
  display: flex;
  margin-top: var(--header-height);
  min-height: calc(100vh - var(--header-height));
}

.sidebar {
  width: var(--sidebar-width);
  flex-shrink: 0;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border);
  padding: 16px 12px 32px;
  overflow-y: auto;
  position: fixed;
  top: var(--header-height);
  bottom: 0;
  left: 0;
  transition: transform 0.25s ease;
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
}

.sidebar::-webkit-scrollbar {
  width: 8px;
}

.sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.sidebar::-webkit-scrollbar-thumb {
  background: transparent;
  border-radius: 4px;
}

.sidebar:hover::-webkit-scrollbar-thumb {
  background: var(--border);
}

.sidebar-overlay {
  display: none;
}

.sidebar-nav {
  list-style: none;
  margin: 0;
  padding: 0;
}

.nav-item {
  margin: 1px 0;
}

.sidebar-nav[data-level="0"] > .nav-item.folder:not(:first-child) {
  margin-top: 14px;
}

.nav-link {
  display: block;
  padding: 6px 8px 6px 28px;
  color: var(--text-muted);
  text-decoration: none;
  border-radius: 6px;
  font-size: 14px;
  line-height: 1.45;
  transition: background 0.12s ease, color 0.12s ease;
}

.nav-link:hover {
  background: color-mix(in srgb, var(--text) 6%, transparent);
  color: var(--text);
}

.nav-link:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.nav-item-header {
  display: flex;
  align-items: center;
  padding: 0 4px 0 2px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.12s ease;
}

.nav-item-header:hover {
  background: color-mix(in srgb, var(--text) 6%, transparent);
}

.nav-item-header .nav-link {
  flex: 1;
  min-width: 0;
  padding: 6px 4px 6px 6px;
  color: var(--text);
  font-weight: 500;
}

.nav-item-header .nav-link:hover {
  background: none;
}

.nav-toggle {
  width: 20px;
  height: 20px;
  padding: 0;
  background: none;
  border: none;
  cursor: pointer;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 4px;
}

.nav-toggle:hover {
  color: var(--text);
}

.nav-toggle svg {
  transition: transform 0.2s ease;
}

.nav-item-header[data-expanded="true"] .nav-toggle svg {
  transform: rotate(90deg);
}

.nav-item.active > .nav-link {
  color: var(--accent);
  background: var(--bg);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
}

.nav-item.active > .nav-item-header {
  background: var(--bg);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
}

.nav-item.active > .nav-item-header .nav-link {
  color: var(--accent);
}

.nav-item.active > .nav-item-header .nav-toggle {
  color: var(--accent);
}

/* A section that merely contains the active page marks itself with
   accent text only; the pill belongs to the actual page. */
.nav-item.has-active-child > .nav-item-header {
  background: transparent;
}

.nav-item.has-active-child > .nav-item-header:hover {
  background: color-mix(in srgb, var(--text) 6%, transparent);
}

.nav-item.has-active-child > .nav-item-header .nav-link {
  font-weight: 500;
}

.nav-children {
  margin-left: 12px;
  padding-left: 10px;
  border-left: 1px solid var(--border);
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows 0.2s ease, visibility 0.2s;
}

.nav-children > .sidebar-nav {
  overflow: hidden;
  min-height: 0;
}

.nav-children[data-expanded="false"] {
  grid-template-rows: 0fr;
  visibility: hidden;
}


.content {
  flex: 1;
  min-width: 0;
  margin-left: var(--sidebar-width);
  padding: 32px 48px;
  max-width: calc(100% - var(--sidebar-width));
  transition: margin-left 0.25s ease, max-width 0.25s ease;
}

.content > * {
  width: 100%;
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;
}

:root[data-content-view="wide"] .content > * {
  max-width: none;
}

@media (min-width: 1025px) {
  .has-toc .content {
    max-width: calc(100% - var(--sidebar-width) - var(--toc-width));
  }
}

.toc-sidebar {
  width: var(--toc-width);
  flex-shrink: 0;
  padding: 32px 24px;
  position: fixed;
  right: 0;
  top: var(--header-height);
  bottom: 0;
  overflow-y: auto;
}

.toc h3 {
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 12px;
  color: var(--text-muted);
}

.toc-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.toc-level-1 {
  padding-left: 0;
}

.toc-level-2 {
  padding-left: 8px;
}

.toc-level-3 {
  padding-left: 16px;
}

.toc-level-4 {
  padding-left: 24px;
}

.toc-level-5 {
  padding-left: 32px;
}

.toc-level-6 {
  padding-left: 40px;
}

.toc-item {
  margin: 4px 0;
  position: relative;
}

.toc-level-2 > .toc-item::before,
.toc-level-3 > .toc-item::before,
.toc-level-4 > .toc-item::before,
.toc-level-5 > .toc-item::before,
.toc-level-6 > .toc-item::before {
  content: "▸";
  position: absolute;
  left: -12px;
  color: var(--text-muted);
  font-size: 10px;
  top: 5px;
}

.toc-item a {
  display: block;
  padding: 4px 0;
  color: var(--text-muted);
  text-decoration: none;
  font-size: 13px;
}

.toc-item a:hover {
  color: var(--accent);
}

.breadcrumbs {
  margin-bottom: 24px;
  font-size: 14px;
  color: var(--text-muted);
}

.breadcrumbs a {
  color: var(--accent);
  text-decoration: none;
}

.breadcrumb-sep {
  margin: 0 8px;
  opacity: 0.5;
}

.markdown-body {
  max-width: 800px;
}

.markdown-body h1, .markdown-body h2, .markdown-body h3,
.markdown-body h4, .markdown-body h5, .markdown-body h6 {
  margin-top: 24px;
  margin-bottom: 16px;
  font-weight: 600;
  line-height: 1.25;
  color: var(--text);
  scroll-margin-top: 80px;
}

.markdown-body h1 { font-size: 2em; border-bottom: 1px solid var(--border); padding-bottom: 0.3em; }
.markdown-body h2 { font-size: 1.5em; border-bottom: 1px solid var(--border); padding-bottom: 0.3em; }
.markdown-body h3 { font-size: 1.25em; }
.markdown-body h4 { font-size: 1em; }
.markdown-body h5 { font-size: 0.875em; }
.markdown-body h6 { font-size: 0.85em; color: var(--text-muted); }
.markdown-body p { margin-top: 0; margin-bottom: 16px; }
.markdown-body a { color: var(--accent); text-decoration: none; }
.markdown-body a:hover { text-decoration: underline; }
.markdown-body .task-list-item {
  list-style-type: none;
}
.markdown-body .task-list-item input[type="checkbox"] {
  margin: 0 6px 0 -18px;
  vertical-align: middle;
  accent-color: var(--accent);
  cursor: default;
}
.markdown-body ul, .markdown-body ol {
  margin-top: 0;
  margin-bottom: 16px;
  padding-left: 2em;
}
.markdown-body ul { list-style-type: disc; }
.markdown-body ol { list-style-type: decimal; }
.markdown-body li + li { margin-top: 0.25em; }
.markdown-body dl { margin-top: 0; margin-bottom: 16px; }
.markdown-body dt { font-weight: 600; margin-top: 16px; }
.markdown-body dl > dt:first-child { margin-top: 0; }
.markdown-body dd { margin-left: 2em; margin-bottom: 8px; }
.markdown-body sup.footnote-ref a,
.markdown-body sup a[data-footnote-ref] { text-decoration: none; }
.markdown-body .footnotes {
  margin-top: 24px;
  font-size: 0.85em;
  color: var(--text-muted);
}
.markdown-body .footnotes .footnote-item p,
.markdown-body .footnotes li p { margin-bottom: 8px; }
.markdown-body .sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.markdown-body code {
  font-family: ${settings.appearance.fontFamily.code || "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace"};
  padding: 0.2em 0.4em;
  background: var(--code-inline-bg, var(--code-bg));
  border-radius: 6px;
}
.markdown-body pre {
  background: var(--code-bg);
  border-radius: 6px;
  padding: 16px;
  overflow: auto;
  line-height: 1.45;
  margin-bottom: 16px;
}
.markdown-body pre code {
  background: transparent;
  padding: 0;
  border-radius: 0;
}
.callout,
.quiz-explanation,
.quiz-model-answer,
.quiz-option.correct,
.quiz-option.incorrect,
.quiz-error,
.content-block-error {
  --code-inline-bg: rgba(175, 184, 193, 0.4);
}
[data-theme="dark"] .callout,
[data-theme="dark"] .quiz-explanation,
[data-theme="dark"] .quiz-model-answer,
[data-theme="dark"] .quiz-option.correct,
[data-theme="dark"] .quiz-option.incorrect,
[data-theme="dark"] .quiz-error,
[data-theme="dark"] .content-block-error {
  --code-inline-bg: rgba(110, 118, 129, 0.4);
}

/* Code block wrapper */
.code-block-wrapper {
  display: block;
  margin-bottom: 16px;
}
.code-block-container {
  position: relative;
  border-radius: 6px;
  overflow: hidden;
}
.code-block-container pre {
  background: var(--code-bg);
  border-radius: 6px;
  padding: 16px;
  overflow: auto;
  line-height: 1.45;
  margin: 0;
}
.code-block-container pre code {
  background: transparent;
  padding: 0;
  border-radius: 0;
}
.code-block-toolbar {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
  z-index: 10;
}
.code-block-container:hover .code-block-toolbar {
  opacity: 1;
}
.code-block-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg);
  color: var(--text-muted);
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.code-block-btn:hover {
  color: var(--text);
  border-color: var(--accent);
  background: var(--bg-secondary);
}
.code-block-btn.active {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--bg-secondary);
}
.code-block-container.wrap pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  overflow: visible;
}
/* Code block fullscreen */
.code-block-container.fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  z-index: 9999;
  border-radius: 0;
  border: none;
  margin: 0;
  background: var(--bg);
  display: flex;
  flex-direction: column;
}
.code-block-container.fullscreen .code-block-toolbar {
  opacity: 1;
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 0;
  border: none;
  background: transparent;
}
.code-block-container.fullscreen pre {
  flex: 1;
  border-radius: 0;
  padding: 24px;
  overflow: auto;
}
.markdown-body blockquote {
  margin: 0 0 16px;
  padding: 12px 16px;
  color: var(--text-muted);
  background: var(--bg-secondary);
  border-left: 4px solid var(--border);
  border-radius: 6px;
}
.markdown-body blockquote > :first-child {
  margin-top: 0;
}
.markdown-body blockquote > :last-child {
  margin-bottom: 0;
}
.markdown-body .table-wrapper {
  position: relative;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  margin-bottom: 16px;
}
.table-toolbar {
  position: sticky;
  top: 0;
  left: 0;
  display: flex;
  justify-content: flex-end;
  min-width: 100%;
  padding-bottom: 4px;
  background: var(--bg);
  z-index: 2;
}
.table-btn-fullscreen {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg);
  color: var(--text-muted);
  cursor: pointer;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s, color 0.15s, border-color 0.15s, background 0.15s;
}
.table-wrapper:hover .table-btn-fullscreen,
.table-wrapper:focus-within .table-btn-fullscreen,
.table-wrapper.fullscreen .table-btn-fullscreen {
  opacity: 1;
  pointer-events: auto;
}
.table-btn-fullscreen:hover,
.table-btn-fullscreen:focus-visible {
  color: var(--text);
  border-color: var(--accent);
  background: var(--bg-secondary);
}
.markdown-body .table-wrapper.fullscreen {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 16px;
  overflow: auto;
  background: var(--code-bg);
  z-index: 9999;
}
.table-wrapper.fullscreen .table-toolbar {
  padding-bottom: 12px;
  background: transparent;
}
.table-wrapper.fullscreen .table-btn-fullscreen {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--bg-secondary);
}
.table-wrapper.fullscreen table {
  background: var(--bg);
}
.markdown-body table {
  border-collapse: collapse;
  width: 100%;
  margin-bottom: 0;
}
.markdown-body th, .markdown-body td {
  padding: 6px 13px;
  border: 1px solid var(--border);
}
.markdown-body th { background: var(--bg-secondary); font-weight: 600; white-space: nowrap; }
.markdown-body tr:nth-child(2n) { background: var(--bg-secondary); }

/* Directory listing (auto-index pages) */
.dir-listing {
  margin-bottom: 16px;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}
.dir-listing-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
}
.dir-listing.collapsed .dir-listing-header { border-bottom: none; }
.dir-listing-back, .dir-listing-toggle {
  width: 28px;
  height: 28px;
  padding: 0;
  background: transparent;
  border: none;
  border-radius: 6px;
  color: var(--text-muted);
  text-decoration: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background 0.12s ease, color 0.12s ease;
}
.dir-listing-back:not(:disabled):hover, .dir-listing-toggle:hover {
  background: color-mix(in srgb, var(--text) 7%, transparent);
  color: var(--text);
}
.dir-listing-back:disabled { opacity: 0.4; cursor: default; }
.dir-listing-back:focus-visible, .dir-listing-toggle:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.dir-listing-count {
  flex: 1;
  min-width: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.dir-listing-toggle svg { transition: transform 0.2s ease; }
.dir-listing.collapsed .dir-listing-toggle svg { transform: rotate(-90deg); }
.dir-listing table {
  width: 100%;
  border-collapse: collapse;
}
.dir-listing td {
  padding: 8px 14px;
  text-align: left;
  border: none;
  border-bottom: 1px solid var(--border);
  font-size: 14px;
  white-space: normal;
}
.dir-listing tr:last-child td { border-bottom: none; }
.dir-listing tr { background: transparent; }
.dir-listing td a { color: var(--accent); text-decoration: none; }
.dir-listing td a:hover { text-decoration: underline; }
.dir-listing .dir-name { width: 100%; }
.dir-listing .dir-file {
  width: 1%;
  white-space: nowrap;
  font-size: 12.5px;
  color: var(--text-muted);
}
.dir-listing .size { color: var(--text-muted); text-align: right; width: 100px; white-space: nowrap; }
.dir-listing .empty { color: var(--text-muted); font-style: italic; }
.markdown-body img { max-width: 100%; height: auto; }
/* Standalone images render as centered figures; an img title becomes a
   caption. Images inside links, tables, badges etc. stay inline. */
.markdown-body .md-figure {
  margin: 0 auto 24px;
  text-align: center;
}
.markdown-body .md-figure img {
  display: block;
  margin: 0 auto;
}
.markdown-body .md-figure figcaption {
  margin-top: 8px;
  font-size: 13px;
  color: var(--text-muted);
}
.markdown-body hr {
  height: 0.25em;
  padding: 0;
  margin: 24px 0;
  background: var(--border);
  border: 0;
}

.footer {
  margin-top: 64px;
  padding-top: 24px;
  border-top: 1px solid var(--border);
  font-size: 14px;
  color: var(--text-muted);
}

.footer-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
}

.footer-links a {
  color: var(--accent);
  text-decoration: none;
}

/* Prev/Next navigation */
.prev-next-nav {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  margin-top: 48px;
  max-width: 800px;
}

.prev-next-card {
  display: flex;
  flex-direction: column;
  padding: 16px 20px;
  border: 1px solid var(--border);
  border-radius: 8px;
  text-decoration: none;
  color: var(--text);
  transition: border-color 0.2s, box-shadow 0.2s;
}

.prev-next-card:hover {
  border-color: var(--accent);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  text-decoration: none;
}

.prev-next-label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-muted);
  margin-bottom: 4px;
}

.prev-next-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--accent);
}

.next-card {
  text-align: right;
  align-items: flex-end;
}

@media (max-width: 640px) {
  .prev-next-nav {
    grid-template-columns: 1fr;
  }
}

/* Search modal styles */
.search-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1000;
}

.search-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
}

.search-container {
  position: absolute;
  top: 100px;
  left: 50%;
  transform: translateX(-50%);
  width: 90%;
  max-width: 600px;
  background: var(--bg);
  border-radius: 8px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
  overflow: hidden;
}

.search-header {
  display: flex;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid var(--border);
  gap: 12px;
}

.search-input {
  flex: 1;
  border: none;
  background: transparent;
  font-size: 16px;
  color: var(--text);
  outline: none;
}

.search-input::placeholder {
  color: var(--text-muted);
}

.search-close {
  background: none;
  border: none;
  font-size: 24px;
  color: var(--text-muted);
  cursor: pointer;
}

.search-results {
  max-height: 400px;
  overflow-y: auto;
}

.search-result {
  display: block;
  padding: 12px 16px;
  text-decoration: none;
  color: var(--text);
  border-bottom: 1px solid var(--border);
}

.search-result:hover, .search-result.selected {
  background: var(--bg-secondary);
}

.search-result-title {
  font-weight: 600;
  margin-bottom: 4px;
}

.search-result-excerpt {
  font-size: 14px;
  color: var(--text-muted);
}

.search-result-excerpt mark {
  background: rgba(255, 215, 0, 0.3);
  color: inherit;
}

.search-footer {
  display: flex;
  justify-content: space-between;
  padding: 12px 16px;
  font-size: 12px;
  color: var(--text-muted);
  border-top: 1px solid var(--border);
}

.search-footer kbd {
  background: var(--bg-secondary);
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid var(--border);
}

.search-no-results {
  padding: 24px;
  text-align: center;
  color: var(--text-muted);
}

/* Math expressions (KaTeX) */
.math-block {
  overflow-x: auto;
  overflow-y: hidden;
  padding: 8px 0;
  margin-bottom: 16px;
}
.markdown-body .katex {
  font-size: 1.1em;
}

/* MDX Components - Light mode */
.callout {
  border-left: 4px solid;
  padding: 16px;
  border-radius: 6px;
  margin-bottom: 16px;
}
.callout-info {
  border-color: #0969da;
  background: #ddf4ff;
}
.callout-warning {
  border-color: #9a6700;
  background: #fff8c5;
}
.callout-danger {
  border-color: #cf222e;
  background: #ffebe9;
}
.callout-success {
  border-color: #1a7f37;
  background: #dafbe1;
}
.callout-tip {
  border-color: #bf3989;
  background: #ffeff7;
}

/* MDX Components - Dark mode */
[data-theme="dark"] .callout-info {
  border-color: #58a6ff;
  background: #0c1c38;
}
[data-theme="dark"] .callout-warning {
  border-color: #d29922;
  background: #241c04;
}
[data-theme="dark"] .callout-danger {
  border-color: #f85149;
  background: #3c0e0e;
}
[data-theme="dark"] .callout-success {
  border-color: #3fb950;
  background: #0f2616;
}
[data-theme="dark"] .callout-tip {
  border-color: #db61a2;
  background: #2a0e1f;
}

/* CodeGroup */
.code-group {
  border: 1px solid var(--border);
  border-radius: 6px;
  margin-bottom: 16px;
  overflow: hidden;
}
.code-group-title {
  background: var(--bg-secondary);
  padding: 8px 16px;
  border-bottom: 1px solid var(--border);
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

/* Steps */
.steps {
  counter-reset: step;
  margin-bottom: 16px;
}
.steps > * {
  position: relative;
  padding-left: 40px;
  margin-bottom: 16px;
}
.steps > *::before {
  counter-increment: step;
  content: counter(step);
  position: absolute;
  left: 0;
  top: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--accent);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
}

/* Cards */
.card-group {
  display: grid;
  gap: 16px;
  margin-bottom: 16px;
}
.card {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 16px;
  background: var(--bg-secondary);
  text-decoration: none;
  color: var(--text);
  display: block;
  transition: border-color 0.15s ease;
}
/* Cards render as <a class="card"> when href is set — keep link cards
   readable: inherit body text color and never underline the contents. */
.markdown-body a.card,
a.card {
  color: var(--text);
  text-decoration: none;
}
.markdown-body a.card:hover,
a.card:hover {
  text-decoration: none;
  border-color: var(--accent);
}
.card-title {
  font-weight: 600;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text);
  transition: color 0.15s ease;
}
a.card:hover .card-title {
  color: var(--accent);
}
.card-description {
  font-size: 14px;
  color: var(--text-muted);
}

/* Badge */
.badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}
.badge-blue { background: #0969da; color: white; }
.badge-green { background: #1a7f37; color: white; }
.badge-orange { background: #9a6700; color: white; }
.badge-red { background: #cf222e; color: white; }
.badge-purple { background: #8250df; color: white; }
.badge-gray { background: #6e7781; color: white; }

[data-theme="dark"] .badge-blue { background: #58a6ff; }
[data-theme="dark"] .badge-green { background: #3fb950; }
[data-theme="dark"] .badge-orange { background: #d29922; }
[data-theme="dark"] .badge-red { background: #f85149; }
[data-theme="dark"] .badge-purple { background: #a371f7; }
[data-theme="dark"] .badge-gray { background: #8c959f; }

/* Accordion (<Accordion> component and native <details> in .markdown-body) */
.accordion,
.markdown-body details {
  border: 1px solid var(--border);
  border-radius: 6px;
  margin-bottom: 16px;
}
.accordion-summary,
.markdown-body details > summary {
  padding: 12px 16px;
  cursor: pointer;
  font-weight: 400;
  background: var(--bg-secondary);
  border-radius: 6px;
  list-style: none;
  display: flex;
  align-items: center;
  gap: 8px;
}
/* authors often wrap whole titles in **...**; keep the title at normal
   weight instead of resolving bolder (which jumps to 700 or 900). */
.accordion-summary strong,
.accordion-summary b,
.markdown-body details > summary strong,
.markdown-body details > summary b {
  font-weight: inherit;
}
.accordion-summary::-webkit-details-marker,
.markdown-body details > summary::-webkit-details-marker {
  display: none;
}
.accordion-summary::after,
.markdown-body details > summary::after {
  content: "";
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  margin-left: auto;
  background: currentColor;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m9 18 6-6-6-6'/%3E%3C/svg%3E") no-repeat center / contain;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m9 18 6-6-6-6'/%3E%3C/svg%3E") no-repeat center / contain;
  transition: transform 0.2s;
}
.accordion[open],
.markdown-body details[open] {
  padding: 0 16px 12px;
}
.accordion[open] .accordion-summary,
.markdown-body details[open] > summary {
  margin: 0 -16px 12px;
  border-radius: 6px 6px 0 0;
  border-bottom: 1px solid var(--border);
}
.accordion[open] .accordion-summary::after,
.markdown-body details[open] > summary::after {
  transform: rotate(90deg);
}

/* Tabs */
.tabs-container {
  margin-bottom: 16px;
}
.tabs {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  max-width: 100%;
  padding: 3px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg-secondary);
}
.tab {
  padding: 5px 14px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.15s, background-color 0.15s, box-shadow 0.15s;
}
.tab:hover:not(.active) {
  color: var(--text);
}
.tab:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.tab.active {
  background: var(--bg);
  color: var(--text);
  font-weight: 600;
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.1),
    0 0 0 1px var(--border);
}
[data-theme="dark"] .tab.active {
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.45),
    0 0 0 1px var(--border);
}
.tab-content {
  margin-top: 10px;
  padding: 16px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}
.tab-content > :first-child {
  margin-top: 0;
}
.tab-content > :last-child {
  margin-bottom: 0;
}

/* Quiz */
.quiz {
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg-secondary);
  padding: 16px;
  margin-bottom: 16px;
}
.quiz-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}
.quiz-title {
  font-weight: 600;
}
.quiz-progress {
  font-size: 13px;
  color: var(--text-muted);
  white-space: nowrap;
}
.quiz-question {
  padding: 12px 0;
  border-top: 1px solid var(--border);
}
.quiz-question-text {
  margin-bottom: 8px;
}
.quiz-options {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.quiz-option {
  display: block;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  cursor: pointer;
}
.quiz-option:hover {
  border-color: var(--accent);
}
.quiz-option input {
  accent-color: var(--accent);
}
.quiz-option.correct {
  border-color: #1a7f37;
  background: #dafbe1;
}
.quiz-option.incorrect {
  border-color: #cf222e;
  background: #ffebe9;
}
[data-theme="dark"] .quiz-option.correct {
  border-color: #3fb950;
  background: #0f2616;
}
[data-theme="dark"] .quiz-option.incorrect {
  border-color: #f85149;
  background: #3c0e0e;
}
.quiz-question.graded .quiz-option {
  cursor: default;
}
.quiz-question.graded .quiz-option:hover {
  border-color: var(--border);
}
.quiz-question.graded .quiz-option.correct:hover {
  border-color: #1a7f37;
}
.quiz-question.graded .quiz-option.incorrect:hover {
  border-color: #cf222e;
}
[data-theme="dark"] .quiz-question.graded .quiz-option.correct:hover {
  border-color: #3fb950;
}
[data-theme="dark"] .quiz-question.graded .quiz-option.incorrect:hover {
  border-color: #f85149;
}
.quiz-explanation,
.quiz-model-answer {
  border-left: 4px solid #0969da;
  background: #ddf4ff;
  border-radius: 4px;
  padding: 10px 14px;
  margin-top: 8px;
  font-size: 14px;
}
[data-theme="dark"] .quiz-explanation,
[data-theme="dark"] .quiz-model-answer {
  border-color: #58a6ff;
  background: #0c1c38;
}
.quiz-practice-check,
.quiz-reveal {
  margin-top: 8px;
}
.quiz-self-mark {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.quiz-self-mark button.selected {
  border-color: var(--accent);
  color: var(--accent);
  font-weight: 600;
}
.quiz-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
.quiz button,
.cloze-reveal-all {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s;
}
.quiz button:hover:not(:disabled),
.cloze-reveal-all:hover:not(:disabled) {
  border-color: var(--accent);
  color: var(--accent);
}
.quiz button:disabled,
.cloze-reveal-all:disabled {
  opacity: 0.6;
  cursor: default;
}
.quiz button.quiz-check {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}
.quiz button.quiz-check:hover:not(:disabled) {
  color: #fff;
  opacity: 0.9;
}
.quiz-result {
  margin-top: 12px;
  padding: 12px 16px;
  border: 1px solid var(--border);
  border-left: 4px solid var(--accent);
  border-radius: 6px;
  background: var(--bg);
}
.quiz-score {
  font-weight: 600;
  font-size: 16px;
}
.quiz-breakdown,
.quiz-history {
  font-size: 13px;
  color: var(--text-muted);
  margin-top: 4px;
}
.quiz-error {
  border-left: 4px solid #cf222e;
  background: #ffebe9;
}
[data-theme="dark"] .quiz-error {
  border-color: #f85149;
  background: #3c0e0e;
}
.quiz-error strong {
  display: block;
  margin-bottom: 4px;
}

/* Content blocks: flashcard, cloze, highlight, timeline */
.content-block-error {
  border: 1px solid var(--border);
  border-left: 4px solid #cf222e;
  border-radius: 6px;
  background: #ffebe9;
  padding: 16px;
  margin-bottom: 16px;
}
[data-theme="dark"] .content-block-error {
  border-color: #f85149;
  background: #3c0e0e;
}
.content-block-error strong {
  display: block;
  margin-bottom: 4px;
}
.flashcard-deck {
  margin-bottom: 16px;
  padding: 8px 0;
}
.flashcard-stage {
  position: relative;
  max-width: 32rem;
  margin: 0 auto;
  aspect-ratio: 1.586 / 1;
  perspective: 1200px;
}
.flashcard {
  position: absolute;
  inset: 0;
  z-index: 10;
  transition: transform 0.2s ease-out;
}
.flashcard-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
  cursor: pointer;
  outline: none;
  touch-action: pan-y;
}
.flashcard-inner:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.flashcard.flipped .flashcard-inner {
  transform: rotateY(180deg);
}
@keyframes flashcard-enter-next {
  from { opacity: 0; transform: translateX(28px) scale(0.96); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}
@keyframes flashcard-enter-prev {
  from { opacity: 0; transform: translateX(-28px) scale(0.96); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}
@keyframes flashcard-exit-next {
  to { opacity: 0; transform: translateX(-60px) scale(0.94); }
}
@keyframes flashcard-exit-prev {
  to { opacity: 0; transform: translateX(60px) scale(0.94); }
}
.flashcard-enter-next {
  animation: flashcard-enter-next 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.flashcard-enter-prev {
  animation: flashcard-enter-prev 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.flashcard-exit-next {
  animation: flashcard-exit-next 0.22s ease-in forwards;
}
.flashcard-exit-prev {
  animation: flashcard-exit-prev 0.22s ease-in forwards;
}
.flashcard-face {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
  text-align: center;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
[data-theme="dark"] .flashcard-face {
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.4);
}
.flashcard-front {
  background:
    radial-gradient(
      120% 90% at 12% 8%,
      color-mix(in srgb, var(--accent) 16%, transparent) 0%,
      transparent 60%
    ),
    radial-gradient(
      110% 85% at 88% 95%,
      color-mix(in srgb, var(--accent) 10%, transparent) 0%,
      transparent 55%
    ),
    var(--bg);
}
.flashcard-back {
  transform: rotateY(180deg);
}
.flashcard-front .flashcard-text {
  font-size: 19px;
  font-weight: 700;
  line-height: 1.5;
  color: var(--accent);
}
.flashcard-back .flashcard-text {
  font-size: 17px;
  font-weight: 600;
  line-height: 1.5;
  opacity: 0.85;
}
.flashcard-caption {
  position: absolute;
  bottom: 10px;
  font-size: 11px;
  color: var(--text-muted);
  pointer-events: none;
}
.flashcard-count {
  left: 14px;
}
.flashcard-hint {
  right: 14px;
}
/* Touch hints below the card: prev / reveal / swipe-next. On coarse
   pointers the in-card captions collide with the swipe affordance, so the
   counter and reveal hint live under the card instead. */
.flashcard-touch-hints {
  display: none;
}
@media (pointer: coarse) {
  .flashcard-caption {
    display: none;
  }
  .flashcard-touch-hints {
    display: flex;
    align-items: center;
    justify-content: space-between;
    max-width: 32rem;
    margin: 12px auto 0;
    font-size: 12px;
    color: var(--text-muted);
  }
  .flashcard-touch-count {
    font-variant-numeric: tabular-nums;
  }
  .flashcard-touch-swipe {
    display: inline-flex;
    align-items: center;
    gap: 2px;
  }
  .flashcard-touch-swipe svg {
    width: 14px;
    height: 14px;
  }
}
/* The slivers of neighbouring cards peeking out on either side double as
   the prev/next controls. */
.flashcard-peek {
  position: absolute;
  top: 8%;
  bottom: 8%;
  left: 0;
  right: 0;
  z-index: 0;
  display: flex;
  align-items: center;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: color-mix(in srgb, var(--accent) 7%, var(--bg));
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.08);
  color: var(--text-muted);
  cursor: pointer;
  transition: transform 0.2s, color 0.15s;
}
.flashcard-peek:hover {
  color: var(--text);
}
.flashcard-peek-prev {
  transform: translateX(-48px) scale(0.9);
  justify-content: flex-start;
  padding-left: 8px;
}
.flashcard-peek-prev:hover {
  transform: translateX(-76px) scale(0.9);
}
.flashcard-peek-next {
  transform: translateX(48px) scale(0.9);
  justify-content: flex-end;
  padding-right: 8px;
}
.flashcard-peek-next:hover {
  transform: translateX(76px) scale(0.9);
}
.cloze {
  font: inherit;
  color: var(--text);
  display: inline-block;
  max-width: 100%;
  margin: 0 4px;
  padding: 0 6px;
  border: none;
  border-bottom: 2px solid color-mix(in srgb, var(--accent) 40%, transparent);
  border-radius: 4px;
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  line-height: 1.5;
  vertical-align: baseline;
  cursor: pointer;
  transition: background-color 0.2s;
}
.cloze:hover:not(.revealed) {
  background: color-mix(in srgb, var(--accent) 16%, transparent);
}
.cloze:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.cloze:not(.revealed) .cloze-answer {
  color: transparent;
  user-select: none;
}
.cloze-block {
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 16px;
  margin-bottom: 16px;
}
.cloze-reveal-all {
  margin-top: 12px;
}
mark {
  padding: 0.375rem 0.125rem;
  border-radius: 0;
  background: #d9f99d;
  color: #1a2e05;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
[data-theme="dark"] mark {
  background: rgba(163, 230, 53, 0.2);
  color: #d9f99d;
}
.markdown-body mark code {
  background: transparent;
  padding: 0;
}
.timeline {
  margin-bottom: 16px;
}
.timeline-item {
  position: relative;
  padding: 0 0 16px 24px;
  border-left: 2px solid var(--border);
}
.timeline-item:last-child {
  padding-bottom: 0;
}
.timeline-marker {
  position: absolute;
  left: -7px;
  top: 5px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--accent);
  border: 2px solid var(--bg);
}
.timeline-time {
  font-size: 13px;
  font-weight: 600;
  color: var(--accent);
  margin-bottom: 2px;
}
.timeline-title {
  font-weight: 600;
}
.timeline-description {
  color: var(--text-muted);
  font-size: 14px;
  margin-top: 2px;
}

/* Mermaid wrapper */
.mermaid-wrapper {
  display: block;
  margin-bottom: 16px;
}

/* Mermaid container */
.mermaid-container {
  position: relative;
  border-radius: 6px;
  overflow: hidden;
}
.mermaid-toolbar {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s;
  z-index: 10;
}
.mermaid-container:hover .mermaid-toolbar {
  opacity: 1;
}
.mermaid-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg);
  color: var(--text-muted);
  cursor: pointer;
  transition: color 0.15s, border-color 0.15s, background 0.15s;
}
.mermaid-btn:hover {
  color: var(--text);
  border-color: var(--accent);
  background: var(--bg-secondary);
}
.mermaid-btn.active {
  color: var(--accent);
  border-color: var(--accent);
  background: var(--bg-secondary);
}
.mermaid-zoom-controls {
  position: absolute;
  bottom: 8px;
  right: 8px;
  display: none;
  flex-direction: column;
  gap: 2px;
  opacity: 0;
  transition: opacity 0.2s;
  z-index: 10;
}
.mermaid-container[data-mode="code"] .mermaid-zoom-controls {
  display: none;
}
.mermaid-chart {
  padding: 16px;
  overflow: auto;
  text-align: center;
  min-height: 80px;
}
.mermaid-chart .mermaid svg {
  max-width: 100%;
  height: auto;
  transform-origin: center center;
}
.mermaid-source {
  display: none;
  margin: 0;
  border-radius: 0;
  background: var(--code-bg);
  padding: 16px;
}
.mermaid-container[data-mode="code"] .mermaid-chart {
  display: none;
}
.mermaid-container[data-mode="code"] .mermaid-source {
  display: block;
}
/* Pele-rendered diagrams resolve colors and fonts from these variables:
   a single server render adapts to the active theme automatically. */
.pele {
  --pele-bg: var(--bg);
  --pele-fg: var(--text);
  --pele-fg-on-light: var(--text);
  --pele-muted: var(--text-muted);
  --pele-line: var(--text);
  --pele-surface: color-mix(in srgb, var(--accent) 10%, var(--bg));
  --pele-surface-alt: color-mix(in srgb, var(--accent) 16%, var(--bg));
  --pele-border: color-mix(in srgb, var(--accent) 45%, var(--border));
  --pele-accent: var(--accent);
  --pele-font: ${settings.appearance.fontFamily.body || "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif"};
  --pele-font-mono: ${settings.appearance.fontFamily.code || "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace"};
}
[data-theme="dark"] .pele {
  --pele-fg-on-dark: #ffffff;
}
.mermaid-error {
  border-left: 4px solid #cf222e;
  background: #ffebe9;
  padding: 12px 16px;
  border-radius: 4px;
  text-align: left;
  font-size: 14px;
}
[data-theme="dark"] .mermaid-error {
  border-color: #f85149;
  background: #3c0e0e;
}
/* Mermaid fullscreen */
.mermaid-container.fullscreen {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  width: 100%;
  height: 100%;
  z-index: 9999;
  border-radius: 0;
  border: none;
  margin: 0;
  overflow: visible;
  background: var(--bg);
}
.mermaid-container.fullscreen .mermaid-toolbar {
  opacity: 1;
  top: 16px;
  right: 16px;
}
.mermaid-container.fullscreen .mermaid-zoom-controls {
  display: flex;
  opacity: 1;
  bottom: 16px;
  right: 16px;
}
.mermaid-container.fullscreen .mermaid-chart {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 48px;
  overflow: hidden;
  cursor: grab;
  user-select: none;
}
.mermaid-container.fullscreen .mermaid-chart:active {
  cursor: grabbing;
}
.mermaid-container.fullscreen .mermaid-chart .mermaid {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}


/* Responsive */
@media (max-width: 1024px) {
  .toc-sidebar {
    display: none;
  }
  .content,
  .has-toc .content {
    max-width: calc(100% - var(--sidebar-width));
    margin-right: 0;
  }
}

@media (max-width: 768px) {
  .sidebar {
    transform: translateX(-100%);
    transition: transform 0.2s;
    z-index: 90;
    box-shadow: 2px 0 12px rgba(0,0,0,0.12);
  }
  .sidebar.open {
    transform: translateX(0);
  }
  .sidebar-overlay {
    display: block;
    position: fixed;
    left: 0;
    right: 0;
    top: var(--header-height);
    bottom: 0;
    background: rgba(0, 0, 0, 0.35);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease;
    z-index: 85;
  }
  .sidebar.open + .sidebar-overlay {
    opacity: 1;
    pointer-events: auto;
  }
  .content,
  .has-toc .content {
    margin-left: 0;
    max-width: 100%;
    padding: 24px;
  }
  .site-container {
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nav-children, .nav-toggle svg, .nav-link, .nav-item-header,
  .site-logo-name, .sidebar, .sidebar-overlay, .content,
  .search-trigger, .theme-toggle, .view-toggle, .sidebar-toggle,
  .dir-listing-toggle svg,
  .flashcard, .flashcard-inner, .flashcard-peek {
    transition: none;
  }
  .flashcard-enter-next, .flashcard-enter-prev,
  .flashcard-exit-next, .flashcard-exit-prev {
    animation: none;
  }
}

/* Theme icons */
:root[data-theme="light"] .theme-icon-dark,
:root[data-theme="dark"] .theme-icon-light {
  display: none;
}
`;
}

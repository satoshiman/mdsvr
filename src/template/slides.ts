// Styles and client script for ```slide decks. Both are only injected when
// the rendered body contains a deck (template/index.ts gates on the
// .mdsvr-presentation marker class), so pages without slides stay identical.

/**
 * Deck styles: semantic --slide-* tokens + 5 built-in themes (each also
 * maps --pele-* so Mermaid diagrams match the slide theme, independent of
 * the site's light/dark mode). Everything lives under .mdsvr-presentation.
 */
export function getSlidesStyles(): string {
  return `/* --- Markdown slides --- */
.mdsvr-presentation {
  --slide-transition-duration: 300ms;
  --slide-transition-easing: cubic-bezier(0.22, 0.61, 0.36, 1);
  --slide-radius: 12px;
  --slide-shadow: 0 1px 2px rgba(16, 24, 40, 0.06), 0 12px 32px rgba(16, 24, 40, 0.08);
  --slide-padding: 56px;
  --slide-gap: 32px;
  --slide-chrome-size: 14px;
  --slide-chrome-offset: 16px;
  --slide-content-width: 100%;
  --slide-title-size: 2.6em;
  --slide-heading-size: 2em;
  --slide-body-size: 24px;
  counter-reset: mdsvr-slide;
  margin: 24px 0;
}
.mdsvr-slide-theme-academic {
  --slide-bg: #ffffff; --slide-fg: #24292f; --slide-muted: #6e7781;
  --slide-accent: #0969da; --slide-surface: #f6f8fa; --slide-border: #d0d7de;
  --slide-font-heading: Georgia, 'Times New Roman', serif;
  --slide-font-body: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  --slide-font-code: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-code-bg: #f6f8fa; --slide-code-fg: #24292f;
}
.mdsvr-slide-theme-dark {
  --slide-bg: #0d1117; --slide-fg: #e6edf3; --slide-muted: #8b949e;
  --slide-accent: #58a6ff; --slide-surface: #161b22; --slide-border: #30363d;
  --slide-font-heading: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  --slide-font-body: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  --slide-font-code: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-code-bg: #161b22; --slide-code-fg: #e6edf3;
}
.mdsvr-slide-theme-editorial {
  --slide-bg: #fdf8f1; --slide-fg: #2b2620; --slide-muted: #8a8175;
  --slide-accent: #b05a2a; --slide-surface: #f3ece1; --slide-border: #ddd2c2;
  --slide-font-heading: 'Iowan Old Style', Georgia, 'Times New Roman', serif;
  --slide-font-body: Georgia, 'Times New Roman', serif;
  --slide-font-code: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-code-bg: #f3ece1; --slide-code-fg: #2b2620;
}
.mdsvr-slide-theme-corporate {
  --slide-bg: #ffffff; --slide-fg: #1a1a2e; --slide-muted: #5c6370;
  --slide-accent: #1f4e79; --slide-surface: #eef2f6; --slide-border: #c9d2dc;
  --slide-font-heading: 'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif;
  --slide-font-body: 'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif;
  --slide-font-code: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-code-bg: #eef2f6; --slide-code-fg: #1a1a2e;
}
.mdsvr-slide-theme-developer {
  --slide-bg: #0c0f14; --slide-fg: #d5dee9; --slide-muted: #6b7686;
  --slide-accent: #4ade80; --slide-surface: #141922; --slide-border: #2a3342;
  --slide-font-heading: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-font-body: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-font-code: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-code-bg: #141922; --slide-code-fg: #d5dee9;
}
/* Mermaid inside a deck resolves colors from --pele-*; map slide tokens so
   diagrams match the slide theme regardless of site light/dark mode. */
.mdsvr-presentation {
  --pele-bg: var(--slide-bg);
  --pele-fg: var(--slide-fg);
  --pele-fg-on-light: var(--slide-fg);
  --pele-fg-on-dark: #ffffff;
  --pele-muted: var(--slide-muted);
  --pele-line: var(--slide-fg);
  --pele-surface: var(--slide-surface);
  --pele-surface-alt: color-mix(in srgb, var(--slide-accent) 16%, var(--slide-bg));
  --pele-border: var(--slide-border);
  --pele-accent: var(--slide-accent);
  --pele-font: var(--slide-font-body);
  --pele-font-mono: var(--slide-font-code);
}

/* --- List view: default render before JS enhancement (no-JS fallback) --- */
.mdsvr-presentation .mdsvr-deck-controls,
.mdsvr-presentation .mdsvr-deck-notes-panel { display: none; }
.mdsvr-presentation.is-enhanced .mdsvr-deck-controls { display: flex; }
.mdsvr-presentation.is-enhanced .mdsvr-deck-notes-panel { display: block; }
.mdsvr-presentation.is-enhanced .mdsvr-deck-notes-panel[hidden] { display: none; }

.mdsvr-slide {
  counter-increment: mdsvr-slide;
  position: relative;
  box-sizing: border-box;
  aspect-ratio: 16 / 9;
  margin-bottom: 24px;
  overflow: hidden;
  background: var(--slide-bg);
  color: var(--slide-fg);
  border: 1px solid var(--slide-border);
  border-radius: var(--slide-radius);
  box-shadow: var(--slide-shadow);
  font-family: var(--slide-font-body);
  line-height: 1.5;
  /* Slide scope remaps the site palette so nested markdown (headings,
     links, blockquotes, tables, code, content blocks) follows the deck
     theme instead of the site's light/dark mode. */
  --text: var(--slide-fg);
  --text-muted: var(--slide-muted);
  --accent: var(--slide-accent);
  --bg: var(--slide-bg);
  --bg-secondary: var(--slide-surface);
  --border: var(--slide-border);
  --code-bg: var(--slide-code-bg);
  --code-inline-bg: color-mix(in srgb, var(--slide-muted) 28%, transparent);
}
.mdsvr-presentation[data-ratio="4:3"] .mdsvr-slide { aspect-ratio: 4 / 3; }
/* Numbering in list view via CSS counter; suppressed when the deck already
   renders an explicit slide number. */
.mdsvr-presentation:not(.is-enhanced) .mdsvr-slide:not(:has(.mdsvr-slide-number))::after {
  content: counter(mdsvr-slide);
  position: absolute;
  right: var(--slide-chrome-offset);
  bottom: calc(var(--slide-chrome-offset) * 0.5);
  font-size: var(--slide-chrome-size);
  color: var(--slide-muted);
}

.mdsvr-slide-body {
  box-sizing: border-box;
  height: 100%;
  padding: var(--slide-padding);
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--slide-border) transparent;
  display: grid;
  gap: var(--slide-gap);
  align-content: start;
  font-size: var(--slide-body-size);
  overflow-wrap: break-word;
}
/* Footer and number chrome sit in the padding zone; reserve room so
   scrollable content never slides underneath them. */
.mdsvr-slide:not(.mdsvr-layout-full):has(> .mdsvr-slide-footer) .mdsvr-slide-body,
.mdsvr-slide:not(.mdsvr-layout-full):has(> .mdsvr-slide-number) .mdsvr-slide-body {
  padding-bottom: calc(var(--slide-padding) + 1.25em);
}
.mdsvr-slide-body > * { min-width: 0; }
/* Block spacing inside a slot comes from margins on the rendered
   fragment; normalize them to a single em-based rhythm. */
.mdsvr-slot > * { margin-top: 0; margin-bottom: 0; }
.mdsvr-slot > * + * { margin-top: 0.75em; }

.mdsvr-slide-body h1, .mdsvr-slide-body h2, .mdsvr-slide-body h3,
.mdsvr-slide-body h4, .mdsvr-slide-body h5, .mdsvr-slide-body h6 {
  font-family: var(--slide-font-heading);
  color: var(--slide-fg);
  margin: 0;
  padding: 0;
  border: none;
  line-height: 1.2;
  letter-spacing: -0.01em;
  scroll-margin-top: 0;
}
.mdsvr-slide-body h1 { font-size: var(--slide-heading-size); line-height: 1.15; }
.mdsvr-slide-body h2 { font-size: 1.55em; }
.mdsvr-slide-body h3 { font-size: 1.3em; }
.mdsvr-slide-body h4 { font-size: 1.1em; }
.mdsvr-slide-body h5 { font-size: 1em; }
.mdsvr-slide-body h6 { font-size: 0.9em; color: var(--slide-muted); }
.mdsvr-slide-body h1, .mdsvr-slide-body h2, .mdsvr-slide-body h3 { text-wrap: balance; }
.mdsvr-slide-body a { text-underline-offset: 0.15em; }
.mdsvr-slide-body ul, .mdsvr-slide-body ol { padding-left: 1.4em; }
.mdsvr-slide-body li + li { margin-top: 0.3em; }
.mdsvr-slide-body li::marker { color: var(--slide-accent); }
.mdsvr-slide-body table { font-size: 0.85em; }
.mdsvr-slide-body ::selection {
  background: color-mix(in srgb, var(--slide-accent) 30%, transparent);
}
.mdsvr-slide-body pre, .mdsvr-slide-body code { font-family: var(--slide-font-code); }
.mdsvr-slide-body pre {
  background: var(--slide-code-bg);
  color: var(--slide-code-fg);
  font-size: 0.85em;
  border-radius: 8px;
  padding: 1em 1.15em;
}
.mdsvr-slide-body .code-block-container {
  border: 1px solid var(--slide-border);
  border-radius: 8px;
}
.mdsvr-slide-body .code-block-container pre {
  padding: 1em 1.15em;
  border-radius: 0;
}
.mdsvr-slide-body img { max-height: 100%; object-fit: contain; }

.mdsvr-slide-footer {
  position: absolute;
  left: var(--slide-padding);
  bottom: var(--slide-chrome-offset);
  max-width: 60%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--slide-chrome-size);
  letter-spacing: 0.01em;
  color: var(--slide-muted);
}
.mdsvr-slide-number {
  position: absolute;
  right: var(--slide-chrome-offset);
  bottom: calc(var(--slide-chrome-offset) * 0.75);
  font-size: var(--slide-chrome-size);
  color: var(--slide-muted);
  font-variant-numeric: tabular-nums;
}

/* Container queries scale the fixed canvas proportionally in list view
   (and any narrow context), matching what deck mode does with a transform.
   Without support the px tokens above apply unchanged. */
@supports (container-type: inline-size) {
  .mdsvr-slide { container-type: inline-size; }
  .mdsvr-presentation {
    --slide-body-size: 1.875cqw;
    --slide-padding: 4.375cqw;
    --slide-gap: 2.5cqw;
    --slide-chrome-size: 1.1cqw;
    --slide-chrome-offset: 1.25cqw;
  }
  .mdsvr-presentation[data-ratio="4:3"] {
    --slide-body-size: 2.34375cqw;
    --slide-padding: 5.46875cqw;
    --slide-gap: 3.125cqw;
    --slide-chrome-size: 1.37cqw;
    --slide-chrome-offset: 1.5625cqw;
  }
}

/* Slot regions */
.mdsvr-slot-default { grid-area: default; }
.mdsvr-slot-left { grid-area: left; }
.mdsvr-slot-right { grid-area: right; }
.mdsvr-slot-middle { grid-area: middle; }
.mdsvr-slot-media { grid-area: media; }

.mdsvr-layout-default .mdsvr-slide-body,
.mdsvr-layout-cover .mdsvr-slide-body,
.mdsvr-layout-section .mdsvr-slide-body,
.mdsvr-layout-center .mdsvr-slide-body,
.mdsvr-layout-quote .mdsvr-slide-body {
  grid-template-areas: "default";
  grid-template-columns: 1fr;
}
.mdsvr-layout-cover .mdsvr-slide-body,
.mdsvr-layout-section .mdsvr-slide-body,
.mdsvr-layout-center .mdsvr-slide-body {
  align-content: center;
  align-content: safe center;
  justify-items: center;
  justify-items: safe center;
  text-align: center;
}
.mdsvr-layout-cover .mdsvr-slide-body :is(h1, h2):first-child,
.mdsvr-layout-section .mdsvr-slide-body :is(h1, h2):first-child {
  font-size: var(--slide-title-size);
  line-height: 1.08;
  letter-spacing: -0.02em;
}
.mdsvr-layout-section .mdsvr-slide-body :is(h1, h2):first-child { color: var(--slide-accent); }
.mdsvr-layout-section .mdsvr-slide-body :is(h1, h2):first-child::after {
  content: "";
  display: block;
  width: 64px;
  height: 3px;
  margin: 0.35em auto 0;
  background: var(--slide-accent);
  border-radius: 2px;
}
.mdsvr-layout-quote .mdsvr-slide-body {
  align-content: center;
  align-content: safe center;
}
.mdsvr-layout-quote .mdsvr-slide-body blockquote {
  font-size: 1.45em;
  font-style: italic;
  color: var(--slide-fg);
  background: transparent;
  border-left: 4px solid var(--slide-accent);
  border-radius: 0;
  padding: 0 0 0 1em;
}
.mdsvr-layout-two-cols .mdsvr-slide-body {
  grid-template-areas: "default default" "left right";
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto 1fr;
}
.mdsvr-layout-two-cols .mdsvr-slide[data-split="2:1"] .mdsvr-slide-body { grid-template-columns: 2fr 1fr; }
.mdsvr-layout-two-cols .mdsvr-slide[data-split="1:2"] .mdsvr-slide-body { grid-template-columns: 1fr 2fr; }
.mdsvr-layout-three-cols .mdsvr-slide-body {
  grid-template-areas: "default default default" "left middle right";
  grid-template-columns: 1fr 1fr 1fr;
  grid-template-rows: auto 1fr;
}
.mdsvr-layout-image-left .mdsvr-slide-body {
  grid-template-areas: "media default";
  grid-template-columns: 1fr 1fr;
}
.mdsvr-layout-image-right .mdsvr-slide-body {
  grid-template-areas: "default media";
  grid-template-columns: 1fr 1fr;
}
.mdsvr-layout-image-left .mdsvr-slot-media,
.mdsvr-layout-image-right .mdsvr-slot-media {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 0;
}
.mdsvr-layout-full .mdsvr-slide-body { padding: 0; }
.mdsvr-layout-full .mdsvr-slide-body > * { margin: 0; }

/* --- Deck mode (JS enhanced) --- */
.mdsvr-presentation:focus-visible {
  outline: 2px solid var(--accent, #0969da);
  outline-offset: 3px;
}
.mdsvr-presentation.is-enhanced .mdsvr-deck-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--slide-radius);
  background: var(--slide-bg);
  box-shadow: var(--slide-shadow);
}
.mdsvr-presentation.is-enhanced[data-ratio="4:3"] .mdsvr-deck-viewport { aspect-ratio: 4 / 3; }
.mdsvr-presentation.is-enhanced .mdsvr-deck-stage {
  position: absolute;
  top: 0;
  left: 0;
  width: 1280px;
  height: 720px;
  transform: scale(var(--deck-scale, 1));
  transform-origin: top left;
}
.mdsvr-presentation.is-enhanced[data-ratio="4:3"] .mdsvr-deck-stage {
  width: 1024px;
  height: 768px;
}
.mdsvr-presentation.is-enhanced .mdsvr-slide {
  position: absolute;
  inset: 0;
  margin: 0;
  visibility: hidden;
  transition:
    transform var(--slide-transition-duration) var(--slide-transition-easing),
    opacity var(--slide-transition-duration) var(--slide-transition-easing);
}
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-active,
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-leaving { visibility: visible; }
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-active { z-index: 2; }
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-leaving { z-index: 1; }

/* Transition start/end states; only transform + opacity are animated. */
.mdsvr-slide.is-enter-from[data-transition="slide"][data-direction="forward"],
.mdsvr-slide.is-leave-to[data-transition="slide"][data-direction="backward"] { transform: translateX(4%); opacity: 0; }
.mdsvr-slide.is-enter-from[data-transition="slide"][data-direction="backward"],
.mdsvr-slide.is-leave-to[data-transition="slide"][data-direction="forward"] { transform: translateX(-4%); opacity: 0; }
.mdsvr-slide.is-enter-from[data-transition="fade"],
.mdsvr-slide.is-leave-to[data-transition="fade"] { opacity: 0; }
.mdsvr-slide.is-enter-from[data-transition="zoom"] { transform: scale(0.92); opacity: 0; }
.mdsvr-slide.is-leave-to[data-transition="zoom"] { transform: scale(1.05); opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .mdsvr-presentation .mdsvr-slide,
  .mdsvr-presentation .mdsvr-deck-progress span { transition-duration: 0.01ms !important; }
}

/* Controls */
.mdsvr-deck-controls {
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}
.mdsvr-deck-controls button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid var(--border, #d0d7de);
  border-radius: 8px;
  background: var(--bg-secondary, transparent);
  color: var(--text-muted, #57606a);
  cursor: pointer;
  transition: color 0.15s, background 0.15s, border-color 0.15s, transform 0.05s;
}
.mdsvr-deck-controls button:hover {
  color: var(--text, #24292f);
  background: color-mix(in srgb, var(--text, #24292f) 6%, transparent);
}
.mdsvr-deck-controls button:active { transform: translateY(1px); }
.mdsvr-deck-controls button:focus-visible {
  outline: 2px solid var(--accent, #0969da);
  outline-offset: 2px;
}
.mdsvr-deck-controls button[aria-pressed="true"] {
  color: var(--accent, #0969da);
  border-color: var(--accent, #0969da);
}
.mdsvr-deck-counter {
  padding: 0 2px;
  font-size: 13px;
  color: var(--text-muted, #57606a);
  font-variant-numeric: tabular-nums;
}
.mdsvr-deck-progress {
  flex: 1;
  height: 4px;
  margin: 0 6px;
  border-radius: 999px;
  background: var(--border, #d0d7de);
  overflow: hidden;
}
.mdsvr-deck-progress span {
  display: block;
  height: 100%;
  width: 0;
  border-radius: inherit;
  background: var(--accent, #0969da);
  transition: width 0.2s ease;
}
.mdsvr-deck-notes-panel {
  margin-top: 12px;
  padding: 12px 16px;
  border: 1px dashed var(--border, #d0d7de);
  border-radius: 8px;
  font-size: 0.9em;
  color: var(--text-muted, #57606a);
}

/* Overflow indicator: only in dev (dynamic) mode. */
.mdsvr-presentation[data-dev] .mdsvr-slide[data-overflow]::before {
  content: "overflow";
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 5;
  padding: 1px 8px;
  font-size: 11px;
  border-radius: 999px;
  background: #bf8700;
  color: #fff;
}

/* Fullscreen */
.mdsvr-presentation:fullscreen {
  margin: 0;
  background: var(--slide-bg);
}
.mdsvr-presentation:fullscreen .mdsvr-deck-viewport {
  height: 100%;
  border-radius: 0;
  box-shadow: none;
}
.mdsvr-presentation:fullscreen .mdsvr-slide { border-radius: 0; }
.mdsvr-presentation:fullscreen .mdsvr-deck-controls {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 8px 16px;
  margin: 0;
  background: color-mix(in srgb, var(--slide-bg) 72%, transparent);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  transition: opacity 0.3s;
}
.mdsvr-presentation:fullscreen.is-idle .mdsvr-deck-controls { opacity: 0; }

/* Notes panel + presenter bar */
.mdsvr-deck-notes-panel .mdsvr-slide-notes-title {
  font-weight: 600;
  margin-bottom: 4px;
  color: var(--text, #24292f);
}

html.mdsvr-presenter-mode .site-header,
html.mdsvr-presenter-mode .sidebar,
html.mdsvr-presenter-mode .sidebar-overlay,
html.mdsvr-presenter-mode .toc,
html.mdsvr-presenter-mode .breadcrumbs,
html.mdsvr-presenter-mode .prev-next,
html.mdsvr-presenter-mode .site-footer,
html.mdsvr-presenter-mode .page-footer { display: none !important; }
html.mdsvr-presenter-mode .site-container { display: block; }
html.mdsvr-presenter-mode .content { margin: 0; max-width: none; padding: 0; }
html.mdsvr-presenter-mode .markdown-body > :not(.mdsvr-presentation) { display: none; }
html.mdsvr-presenter-mode .mdsvr-presentation { margin: 0; }
html.mdsvr-presenter-mode .mdsvr-presentation .mdsvr-deck-viewport { height: calc(100vh - 190px); aspect-ratio: auto; }
html.mdsvr-presenter-mode .mdsvr-deck-controls { display: none !important; }

.mdsvr-presenter-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 80;
  display: flex;
  gap: 16px;
  align-items: stretch;
  height: 174px;
  padding: 8px 16px;
  background: var(--bg-secondary, #f6f8fa);
  border-top: 1px solid var(--border, #d0d7de);
  color: var(--text, #24292f);
  font-size: 14px;
}
.mdsvr-presenter-bar .mdsvr-presenter-next {
  width: 300px;
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mdsvr-presenter-next-frame {
  position: relative;
  flex: 1;
  overflow: hidden;
  border: 1px solid var(--border, #d0d7de);
  border-radius: 6px;
  background: #000;
}
.mdsvr-presenter-next-frame .mdsvr-slide {
  position: absolute;
  top: 0;
  left: 0;
  margin: 0;
  border-radius: 0;
  transform-origin: top left;
}
.mdsvr-presenter-bar .mdsvr-presenter-notes {
  flex: 1;
  min-width: 0;
  overflow-y: auto;
}
.mdsvr-presenter-bar .mdsvr-presenter-side {
  width: 200px;
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: right;
}
.mdsvr-presenter-clock { font-size: 22px; font-variant-numeric: tabular-nums; }
.mdsvr-presenter-elapsed { font-size: 18px; font-variant-numeric: tabular-nums; }
.mdsvr-presenter-bar button {
  padding: 2px 10px;
  font-size: 12px;
  border: 1px solid var(--border, #d0d7de);
  border-radius: 6px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.mdsvr-presenter-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-muted, #57606a);
}

/* Print: every slide on its own landscape page, no chrome. */
@media print {
  @page { size: landscape; }
  .mdsvr-presentation .mdsvr-deck-controls,
  .mdsvr-presentation .mdsvr-deck-notes-panel { display: none !important; }
  .mdsvr-presentation.is-enhanced .mdsvr-deck-viewport { aspect-ratio: auto; overflow: visible; }
  .mdsvr-presentation.is-enhanced .mdsvr-deck-stage {
    position: static;
    width: auto;
    height: auto;
    transform: none !important;
  }
  .mdsvr-presentation.is-enhanced .mdsvr-slide {
    position: relative;
    inset: auto;
    visibility: visible;
    opacity: 1;
    transform: none;
  }
  .mdsvr-presentation .mdsvr-slide {
    break-after: page;
    page-break-after: always;
    box-shadow: none;
  }
  .mdsvr-presentation .mdsvr-slide:last-child { break-after: auto; page-break-after: auto; }
}
`;
}

/**
 * Deck client script (vanilla JS, injected inside the page's main <script>
 * when a deck is present). isStaticExport disables the dev-only overflow
 * indicator.
 */
export function getSlidesScript(isStaticExport: boolean): string {
  return `
// --- Markdown slides ---
function initSlides() {
  var decks = document.querySelectorAll('.mdsvr-presentation');
  if (!decks.length) return;

  var presenterTarget = null;
  try {
    presenterTarget = new URLSearchParams(location.search).get('presenter');
  } catch (e) {}

  decks.forEach(function(deck) {
    initSlideDeck(deck, presenterTarget === deck.id);
  });
}

function initSlideDeck(deck, isPresenter) {
  var stage = deck.querySelector('.mdsvr-deck-stage');
  var viewport = deck.querySelector('.mdsvr-deck-viewport');
  var slides = stage
    ? Array.prototype.slice.call(stage.querySelectorAll(':scope > .mdsvr-slide'))
    : [];
  if (!slides.length) return;
  var count = slides.length;
  var hasNotes = deck.getAttribute('data-notes') === 'true';
  var state = { index: 0, animating: false };
  var sourceId = 'w' + Math.random().toString(36).slice(2);
  var channel = null;
  var listView = false;
  var devMode = ${isStaticExport ? "false" : "true"};
  var reduced = function() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  if (devMode) deck.setAttribute('data-dev', '');
  if (isPresenter) {
    document.documentElement.classList.add('mdsvr-presenter-mode');
    buildPresenterBar();
  }
  if (hasNotes && typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('mdsvr-slides:' + location.pathname + ':' + deck.id);
    channel.onmessage = function(ev) {
      var msg = ev.data;
      if (!msg || msg.source === sourceId) return;
      if (msg.type === 'goto') goTo(msg.index, { remote: true });
    };
  }
  function broadcast(index) {
    if (channel) channel.postMessage({ type: 'goto', index: index, source: sourceId });
  }

  function canvasSize() {
    return deck.getAttribute('data-ratio') === '4:3' ? [1024, 768] : [1280, 720];
  }
  function rescale() {
    if (!viewport) return;
    var rect = viewport.getBoundingClientRect();
    var size = canvasSize();
    var scale = Math.min(rect.width / size[0], rect.height / size[1]);
    deck.style.setProperty('--deck-scale', String(scale));
  }
  if (typeof ResizeObserver !== 'undefined' && viewport) {
    new ResizeObserver(rescale).observe(viewport);
  }

  function transitionOf(slide) {
    return slide.getAttribute('data-transition') || deck.getAttribute('data-transition') || 'none';
  }
  function transitionMs() {
    var raw = getComputedStyle(deck).getPropertyValue('--slide-transition-duration').trim();
    var ms = parseFloat(raw);
    if (isNaN(ms)) return 300;
    return raw.slice(-1) === 's' && raw.slice(-2) !== 'ms' ? ms * 1000 : ms;
  }

  function updateUi() {
    var counter = deck.querySelector('.mdsvr-deck-counter');
    if (counter) counter.textContent = (state.index + 1) + ' / ' + count;
    var progress = deck.querySelector('.mdsvr-deck-progress > span');
    if (progress) progress.style.width = (((state.index + 1) / count) * 100) + '%';
  }

  function checkOverflow(slide) {
    if (!devMode) return;
    var body = slide.querySelector('.mdsvr-slide-body');
    if (body && body.scrollHeight > body.clientHeight + 1) {
      slide.setAttribute('data-overflow', '');
    } else {
      slide.removeAttribute('data-overflow');
    }
  }

  function notesHtml(slide) {
    var tpl = slide.querySelector('template.mdsvr-slide-notes');
    return tpl ? tpl.innerHTML : '';
  }

  var notesPanel = deck.querySelector('.mdsvr-deck-notes-panel');
  function updateNotesPanel() {
    if (notesPanel && !notesPanel.hidden) {
      notesPanel.innerHTML = '<div class="mdsvr-slide-notes-title">Notes</div>' +
        (notesHtml(slides[state.index]) || '<em>No notes for this slide</em>');
    }
  }

  function updateHash() {
    try {
      history.replaceState(null, '', '#' + deck.id + '-' + (state.index + 1));
    } catch (e) {}
  }

  // Presenter bar (next slide preview, notes, counter, clock, timer)
  var presenter = null;
  function buildPresenterBar() {
    presenter = document.createElement('div');
    presenter.className = 'mdsvr-presenter-bar';
    presenter.innerHTML =
      '<div class="mdsvr-presenter-next"><span class="mdsvr-presenter-label">Next</span><div class="mdsvr-presenter-next-frame"></div></div>' +
      '<div class="mdsvr-presenter-notes"><span class="mdsvr-presenter-label">Notes</span><div class="mdsvr-presenter-notes-body"></div></div>' +
      '<div class="mdsvr-presenter-side">' +
        '<div class="mdsvr-presenter-clock"></div>' +
        '<div><span class="mdsvr-presenter-elapsed">0:00</span></div>' +
        '<div><button type="button" data-timer="toggle">Start</button> <button type="button" data-timer="reset">Reset</button></div>' +
        '<div class="mdsvr-presenter-counter"></div>' +
      '</div>';
    document.body.appendChild(presenter);

    var toggleBtn = presenter.querySelector('[data-timer="toggle"]');
    var resetBtn = presenter.querySelector('[data-timer="reset"]');
    var elapsedEl = presenter.querySelector('.mdsvr-presenter-elapsed');
    var clockEl = presenter.querySelector('.mdsvr-presenter-clock');
    var timerState = { running: false, elapsed: 0, started: 0 };
    function fmt(sec) {
      sec = Math.floor(sec);
      var m = Math.floor(sec / 60), s = sec % 60;
      return m + ':' + (s < 10 ? '0' : '') + s;
    }
    function tickTimer() {
      var total = timerState.elapsed + (timerState.running ? (Date.now() - timerState.started) / 1000 : 0);
      elapsedEl.textContent = fmt(total);
    }
    toggleBtn.addEventListener('click', function() {
      if (timerState.running) {
        timerState.elapsed += (Date.now() - timerState.started) / 1000;
        timerState.running = false;
        toggleBtn.textContent = 'Start';
      } else {
        timerState.started = Date.now();
        timerState.running = true;
        toggleBtn.textContent = 'Pause';
      }
      tickTimer();
    });
    resetBtn.addEventListener('click', function() {
      timerState.elapsed = 0; timerState.started = Date.now(); tickTimer();
    });
    window.setInterval(tickTimer, 500);
    window.setInterval(function() {
      var d = new Date();
      clockEl.textContent = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' +
        (d.getMinutes() < 10 ? '0' : '') + d.getMinutes();
    }, 1000);
  }

  function fitClone(frame, slideEl) {
    var size = canvasSize();
    var w = frame.clientWidth;
    if (!w) return;
    slideEl.style.width = size[0] + 'px';
    slideEl.style.height = size[1] + 'px';
    slideEl.style.transform = 'scale(' + (w / size[0]) + ')';
  }

  function syncPresenter() {
    if (!presenter) return;
    var counterEl = presenter.querySelector('.mdsvr-presenter-counter');
    if (counterEl) counterEl.textContent = (state.index + 1) + ' / ' + count;
    var notesBody = presenter.querySelector('.mdsvr-presenter-notes-body');
    if (notesBody) notesBody.innerHTML = notesHtml(slides[state.index]) || '<em>No notes</em>';
    var frame = presenter.querySelector('.mdsvr-presenter-next-frame');
    if (frame) {
      frame.innerHTML = '';
      var next = slides[state.index + 1];
      if (next) {
        var clone = next.cloneNode(true);
        clone.removeAttribute('id');
        clone.classList.add('is-active');
        clone.setAttribute('inert', '');
        clone.setAttribute('aria-hidden', 'true');
        frame.appendChild(clone);
        fitClone(frame, clone);
      } else {
        frame.innerHTML = '<div style="color:#888;font-size:13px;padding:8px">End of deck</div>';
      }
    }
  }

  function cleanupTransition() {
    slides.forEach(function(s) {
      s.classList.remove('is-enter-from', 'is-leaving', 'is-leave-to');
      s.removeAttribute('data-direction');
      if (!s.classList.contains('is-active')) {
        s.setAttribute('inert', '');
        s.setAttribute('aria-hidden', 'true');
      }
    });
    state.animating = false;
  }

  function goTo(n, opts) {
    n = Math.max(0, Math.min(count - 1, n));
    if (state.animating) cleanupTransition();
    if (n === state.index) { updateHash(); return; }
    var direction = n > state.index ? 'forward' : 'backward';
    var prev = slides[state.index];
    var next = slides[n];
    state.index = n;
    updateUi();
    if (!(opts && opts.remote)) broadcast(n);

    if (!listView && transitionOf(next) !== 'none' && !reduced()) {
      state.animating = true;
      prev.setAttribute('data-direction', direction);
      next.setAttribute('data-direction', direction);
      prev.classList.add('is-leaving');
      next.classList.add('is-active', 'is-enter-from');
      next.removeAttribute('inert');
      next.removeAttribute('aria-hidden');
      void next.offsetHeight;
      next.classList.remove('is-enter-from');
      prev.classList.add('is-leave-to');
      window.setTimeout(function() {
        if (state.animating) cleanupTransition();
        checkOverflow(next);
      }, transitionMs() + 30);
    } else {
      prev.classList.remove('is-active');
      prev.setAttribute('inert', '');
      prev.setAttribute('aria-hidden', 'true');
      next.classList.add('is-active');
      next.removeAttribute('inert');
      next.removeAttribute('aria-hidden');
      checkOverflow(next);
    }
    updateHash();
    updateNotesPanel();
    syncPresenter();
  }

  function isInteractiveTarget(t) {
    return !!(t && t.closest &&
      t.closest('input, textarea, select, [contenteditable], .quiz, .tabs, .flashcard, .cloze, .timeline'));
  }

  function onKey(e) {
    if (isInteractiveTarget(e.target)) return;
    var handled = true;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown':
        goTo(state.index + 1); break;
      case ' ':
        goTo(e.shiftKey ? state.index - 1 : state.index + 1); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp':
        goTo(state.index - 1); break;
      case 'Home': goTo(0); break;
      case 'End': goTo(count - 1); break;
      case 'f': case 'F': toggleFullscreen(); break;
      case 's': case 'S': openPresenter(); break;
      case 'n': case 'N': toggleNotesPanel(); break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  }
  deck.addEventListener('keydown', onKey);
  // In fullscreen the focused element may not sit under the deck listener.
  document.addEventListener('keydown', function(e) {
    if (document.fullscreenElement === deck) onKey(e);
  });

  function toggleFullscreen() {
    if (document.fullscreenElement === deck) {
      document.exitFullscreen();
    } else if (deck.requestFullscreen) {
      deck.requestFullscreen();
    }
  }

  function openPresenter() {
    if (!hasNotes) return;
    if (typeof BroadcastChannel === 'undefined') {
      toggleNotesPanel(true);
      return;
    }
    var win = null;
    try {
      win = window.open(location.pathname + '?presenter=' + deck.id + location.hash, 'mdsvr-presenter-' + deck.id);
    } catch (e) {}
    if (!win) toggleNotesPanel(true);
  }

  function toggleNotesPanel(force) {
    if (!hasNotes || !notesPanel) return;
    var show = force === true ? true : notesPanel.hidden;
    notesPanel.hidden = !show;
    if (show) updateNotesPanel();
  }

  // Controls
  var prevBtn = deck.querySelector('.mdsvr-deck-prev');
  var nextBtn = deck.querySelector('.mdsvr-deck-next');
  var listBtn = deck.querySelector('.mdsvr-deck-list');
  var presenterBtn = deck.querySelector('.mdsvr-deck-presenter');
  var fsBtn = deck.querySelector('.mdsvr-deck-fullscreen');
  if (prevBtn) prevBtn.addEventListener('click', function() { goTo(state.index - 1); });
  if (nextBtn) nextBtn.addEventListener('click', function() { goTo(state.index + 1); });
  if (listBtn) listBtn.addEventListener('click', function() {
    listView = !listView;
    deck.classList.toggle('is-enhanced', !listView);
    listBtn.setAttribute('aria-pressed', String(listView));
    if (listView) {
      slides.forEach(function(s) {
        s.removeAttribute('inert');
        s.removeAttribute('aria-hidden');
      });
    } else {
      rescale();
      markOnlyActive();
    }
  });
  if (presenterBtn) presenterBtn.addEventListener('click', openPresenter);
  if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);

  function markOnlyActive() {
    slides.forEach(function(s, i) {
      var active = i === state.index;
      s.classList.toggle('is-active', active);
      if (active) {
        s.removeAttribute('inert');
        s.removeAttribute('aria-hidden');
      } else {
        s.setAttribute('inert', '');
        s.setAttribute('aria-hidden', 'true');
      }
    });
  }

  // Swipe navigation
  var touchX = null;
  deck.addEventListener('pointerdown', function(e) {
    touchX = e.clientX;
  });
  deck.addEventListener('pointerup', function(e) {
    if (touchX === null) return;
    var dx = e.clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) {
      goTo(dx < 0 ? state.index + 1 : state.index - 1);
    }
  });

  // Idle-hiding controls in fullscreen
  var idleTimer = null;
  deck.addEventListener('mousemove', function() {
    if (document.fullscreenElement !== deck) return;
    deck.classList.remove('is-idle');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = window.setTimeout(function() {
      deck.classList.add('is-idle');
    }, 3000);
  });
  document.addEventListener('fullscreenchange', function() {
    if (document.fullscreenElement !== deck) deck.classList.remove('is-idle');
    rescale();
  });

  // Deep link: #<deck-id>-<n>
  var startIndex = 0;
  if (location.hash.indexOf('#' + deck.id + '-') === 0) {
    var n = parseInt(location.hash.slice(deck.id.length + 2), 10);
    if (!isNaN(n)) startIndex = Math.max(0, Math.min(count - 1, n - 1));
  }
  state.index = startIndex;

  // Enhance: slide mode unless the reader toggles list view.
  deck.classList.add('is-enhanced');
  slides.forEach(function(s, i) {
    s.classList.toggle('is-active', i === state.index);
    if (i !== state.index) {
      s.setAttribute('inert', '');
      s.setAttribute('aria-hidden', 'true');
    }
  });
  rescale();
  updateUi();
  updateNotesPanel();
  syncPresenter();
  slides.forEach(checkOverflow);
}
`;
}

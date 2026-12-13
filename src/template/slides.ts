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
  position: relative;
  margin: 24px 0;
}
/* auto swaps its color palette when the site's effective theme (system +
   stored preference) resolves to dark; fonts stay the same in both modes. */
.mdsvr-slide-theme-auto {
  --slide-bg: #ffffff; --slide-fg: #24292f; --slide-muted: #6e7781;
  --slide-accent: #0969da; --slide-surface: #f6f8fa; --slide-border: #d0d7de;
  --slide-font-heading: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  --slide-font-body: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  --slide-font-code: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-code-bg: #f6f8fa; --slide-code-fg: #24292f;
}
@media screen {
html[data-theme="dark"] .mdsvr-slide-theme-auto {
  --slide-bg: #0d1117; --slide-fg: #e6edf3; --slide-muted: #8b949e;
  --slide-accent: #58a6ff; --slide-surface: #161b22; --slide-border: #30363d;
  --slide-font-heading: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  --slide-font-body: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  --slide-font-code: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  --slide-code-bg: #161b22; --slide-code-fg: #e6edf3;
}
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
.mdsvr-presentation.is-list .mdsvr-deck-controls { display: none; }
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
  line-height: 1.45;
  user-select: none;
  -webkit-user-select: none;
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
  /* --slide-fit-scale is driven by the client autofit (data-fit="true");
     em-based descendants scale with it. */
  font-size: calc(var(--slide-body-size) * var(--slide-fit-scale, 1));
  overflow-wrap: break-word;
}
/* Footer and number chrome sit in the padding zone; reserve room so
   scrollable content never slides underneath them. */
.mdsvr-slide:not(.mdsvr-layout-full):has(> .mdsvr-slide-footer) .mdsvr-slide-body,
.mdsvr-slide:not(.mdsvr-layout-full):has(> .mdsvr-slide-number) .mdsvr-slide-body {
  padding-bottom: calc(var(--slide-padding) + 1.25em);
}
.mdsvr-slide-body > * { min-width: 0; min-height: 0; }
/* Slots are flex columns so media-bearing blocks (images, Mermaid,
   code) can flex into leftover space instead of hugging the top or
   overflowing the canvas. */
.mdsvr-slot { display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.mdsvr-slot > * { flex: none; }
/* Block spacing inside a slot comes from margins on the rendered
   fragment; normalize them to a single em-based rhythm. */
.mdsvr-slot > * { margin-top: 0; margin-bottom: 0; }
.mdsvr-slot > * + * { margin-top: 0.75em; }
.mdsvr-slot > :is(h1, h2, h3, h4, h5, h6) + * { margin-top: 1.25em; }

.mdsvr-slide-body h1, .mdsvr-slide-body h2, .mdsvr-slide-body h3,
.mdsvr-slide-body h4, .mdsvr-slide-body h5, .mdsvr-slide-body h6 {
  font-family: var(--slide-font-heading);
  color: var(--slide-accent);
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
.mdsvr-slide-body p { text-wrap: pretty; }
/* Thin accent rule under the lead heading of content layouts; reads as
   a title band without eating vertical space. Centered layouts
   (cover/section/center/quote) keep their own title treatment. */
.mdsvr-slide:not(.mdsvr-layout-cover):not(.mdsvr-layout-section):not(.mdsvr-layout-center):not(.mdsvr-layout-quote) .mdsvr-slot-default > :is(h1, h2):first-child::after {
  content: "";
  display: block;
  width: 48px;
  height: 3px;
  margin-top: 0.3em;
  background: color-mix(in srgb, var(--slide-accent) 55%, transparent);
  border-radius: 2px;
}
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
/* Floating toolbars inside slides are hidden so they never cover slide
   content; code wraps instead of scrolling horizontally. */
.mdsvr-slide .code-block-toolbar,
.mdsvr-slide .mermaid-toolbar,
.mdsvr-slide .mermaid-zoom-controls,
.mdsvr-slide .table-toolbar { display: none; }
.mdsvr-slide-body .code-block-container pre {
  white-space: pre-wrap;
  word-wrap: break-word;
  overflow: visible;
}
.mdsvr-slide-body img { max-height: 100%; object-fit: contain; }

/* Footer and number chrome sit on a translucent pill so they stay
   readable over full-bleed media (full/media/image layouts). */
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
  padding: 2px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--slide-bg) 72%, transparent);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
}
.mdsvr-slide-number {
  position: absolute;
  right: var(--slide-chrome-offset);
  bottom: calc(var(--slide-chrome-offset) * 0.75);
  font-size: var(--slide-chrome-size);
  color: var(--slide-muted);
  font-variant-numeric: tabular-nums;
  padding: 2px 10px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--slide-bg) 72%, transparent);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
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
.mdsvr-slot-default { grid-area: top; }
.mdsvr-slot-left { grid-area: left; }
.mdsvr-slot-right { grid-area: right; }
.mdsvr-slot-middle { grid-area: middle; }
.mdsvr-slot-body { grid-area: body; }
.mdsvr-slot-media { grid-area: media; }

.mdsvr-layout-default .mdsvr-slide-body,
.mdsvr-layout-cover .mdsvr-slide-body,
.mdsvr-layout-section .mdsvr-slide-body,
.mdsvr-layout-center .mdsvr-slide-body,
.mdsvr-layout-quote .mdsvr-slide-body {
  grid-template-areas: "top";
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
  grid-template-areas: "top top" "left right";
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto 1fr;
}
.mdsvr-layout-two-cols .mdsvr-slide[data-split="2:1"] .mdsvr-slide-body { grid-template-columns: 2fr 1fr; }
.mdsvr-layout-two-cols .mdsvr-slide[data-split="1:2"] .mdsvr-slide-body { grid-template-columns: 1fr 2fr; }
.mdsvr-layout-three-cols .mdsvr-slide-body {
  grid-template-areas: "top top top" "left middle right";
  grid-template-columns: 1fr 1fr 1fr;
  grid-template-rows: auto 1fr;
}
.mdsvr-layout-image-left .mdsvr-slide-body,
.mdsvr-layout-image-right .mdsvr-slide-body {
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto minmax(0, 1fr);
}
.mdsvr-layout-image-left .mdsvr-slide-body {
  grid-template-areas: "top top" "media body";
}
.mdsvr-layout-image-right .mdsvr-slide-body {
  grid-template-areas: "top top" "body media";
}
.mdsvr-layout-media .mdsvr-slide-body {
  grid-template-areas: "top" "media";
  grid-template-columns: 1fr;
  grid-template-rows: auto minmax(0, 1fr);
}
.mdsvr-layout-image-left .mdsvr-slot-media,
.mdsvr-layout-image-right .mdsvr-slot-media {
  justify-content: flex-start;
}
.mdsvr-layout-media .mdsvr-slot-media {
  justify-content: center;
}
.mdsvr-layout-full .mdsvr-slide-body {
  padding: var(--slide-gap);
  grid-template-areas: "top";
  grid-template-columns: 1fr;
  grid-template-rows: minmax(0, 1fr);
}
.mdsvr-layout-full .mdsvr-slide-body > * { margin: 0; }
.mdsvr-layout-two-cols.mdsvr-no-top .mdsvr-slide-body {
  grid-template-areas: "left right";
  grid-template-rows: minmax(0, 1fr);
}
.mdsvr-layout-three-cols.mdsvr-no-top .mdsvr-slide-body {
  grid-template-areas: "left middle right";
  grid-template-rows: minmax(0, 1fr);
}
.mdsvr-layout-image-left.mdsvr-no-top .mdsvr-slide-body {
  grid-template-areas: "media body";
  grid-template-rows: minmax(0, 1fr);
}
.mdsvr-layout-image-right.mdsvr-no-top .mdsvr-slide-body {
  grid-template-areas: "body media";
  grid-template-rows: minmax(0, 1fr);
}
.mdsvr-layout-media.mdsvr-no-top .mdsvr-slide-body {
  grid-template-areas: "media";
  grid-template-rows: minmax(0, 1fr);
}

/* valign: resolved per slide into data-valign. Single-track layouts
   center the whole block via align-content; in multi-row grids each
   slot centers inside its own track. The "safe" keyword keeps
   overflowing content anchored to the start so the top never clips. */
.mdsvr-slide[data-valign="center"] .mdsvr-slide-body { align-content: safe center; }
.mdsvr-slide[data-valign="bottom"] .mdsvr-slide-body { align-content: safe end; }
.mdsvr-slide[data-valign="center"] .mdsvr-slide-body > .mdsvr-slot { align-self: safe center; }
.mdsvr-slide[data-valign="bottom"] .mdsvr-slide-body > .mdsvr-slot { align-self: safe end; }
/* Default layout opening with a heading: the heading stays pinned to the
   top and only the content below it is centered (or bottom-anchored) in
   the leftover space. Auto margins collapse to 0 on overflow, so tall
   slides keep the regular heading gap and still scroll or autofit. */
.mdsvr-slide.mdsvr-layout-default:is([data-valign="center"], [data-valign="bottom"]) .mdsvr-slide-body:has(> .mdsvr-slot-default > :is(h1, h2):first-child + *) {
  align-content: stretch;
}
.mdsvr-slide.mdsvr-layout-default:is([data-valign="center"], [data-valign="bottom"]) .mdsvr-slide-body > .mdsvr-slot-default:has(> :is(h1, h2):first-child + *) {
  align-self: stretch;
}
.mdsvr-slide.mdsvr-layout-default:is([data-valign="center"], [data-valign="bottom"]) .mdsvr-slot-default > :is(h1, h2):first-child:has(+ *) {
  margin-bottom: 1.25em;
}
.mdsvr-slide.mdsvr-layout-default:is([data-valign="center"], [data-valign="bottom"]) .mdsvr-slot-default > :is(h1, h2):first-child + * {
  margin-top: auto;
}
.mdsvr-slide.mdsvr-layout-default[data-valign="center"] .mdsvr-slot-default > :is(h1, h2):first-child ~ :last-child {
  margin-bottom: auto;
}

/* Media fit: an image-only paragraph or a Mermaid diagram inside a slot
   flexes into leftover vertical space and letterboxes its content
   (object-fit / viewBox preserve aspect), so full-bleed and media
   layouts fill the canvas instead of overflowing or hugging the top. */
.mdsvr-slot > p:has(> img:only-child),
.mdsvr-slot > .md-figure,
.mdsvr-slot > .mermaid-wrapper {
  flex: 1 1 auto;
  min-height: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
}
.mdsvr-slot > p:has(> img:only-child) > img,
.mdsvr-slot > .md-figure > img,
.mdsvr-slot > .md-figure > a {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  object-fit: contain;
}
.mdsvr-slot > .md-figure > a { display: flex; flex-direction: column; }
.mdsvr-slot > .md-figure > a > img {
  flex: 1 1 auto;
  min-height: 0;
  width: 100%;
  object-fit: contain;
}
.mdsvr-layout-image-left .mdsvr-slot-media img,
.mdsvr-layout-image-right .mdsvr-slot-media img {
  object-position: center top;
}
.mdsvr-slide:is(.mdsvr-layout-image-left, .mdsvr-layout-image-right):not([data-valign="top"]) .mdsvr-slot-media {
  align-self: stretch;
  justify-content: center;
}
.mdsvr-slide:is(.mdsvr-layout-image-left, .mdsvr-layout-image-right)[data-valign="center"] .mdsvr-slot-media img {
  object-position: center;
}
.mdsvr-slide:is(.mdsvr-layout-image-left, .mdsvr-layout-image-right)[data-valign="bottom"] .mdsvr-slot-media img {
  object-position: center bottom;
}
.mdsvr-slide-body .mermaid-wrapper .mermaid-container {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.mdsvr-slide-body .mermaid-chart {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.mdsvr-slide-body .mermaid-chart .mermaid {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
}
/* Pele emits inline "max-width:100%;height:auto", so filling the media
   region needs !important; the viewBox letterboxes content centered. */
.mdsvr-slide-body .mermaid-chart .mermaid > svg {
  width: 100%;
  height: 100% !important;
}

/* --- Deck mode (JS enhanced) --- */
/* No focus rings inside a deck: the deck itself and focusable slide content
   stay clean; toolbar/menu/popover controls keep their own indicators. */
.mdsvr-presentation:focus-visible,
.mdsvr-slide :focus { outline: none; }
.mdsvr-presentation.is-enhanced .mdsvr-deck-viewport {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--slide-bg);
  /* The border frames the fixed viewport, so it never moves during
     transitions; slides stay chromeless inside it. */
  border: 1px solid var(--slide-border);
  box-shadow: var(--slide-shadow);
}
.mdsvr-presentation.is-enhanced[data-ratio="4:3"] .mdsvr-deck-viewport { aspect-ratio: 4 / 3; }
/* The stage is the exact slide canvas (letterboxed inside the viewport in
   fullscreen/presenter). Deck mode is chromeless — no border, no radius:
   the stage lives inside a scaled transform so a rounded border on it
   curves differently than the viewport's clip and its edge bleeds past
   the corner. The shadow alone frames the deck without touching content. */
.mdsvr-presentation.is-enhanced .mdsvr-deck-stage {
  position: absolute;
  top: 0;
  left: 0;
  width: 1280px;
  height: 720px;
  overflow: hidden;
  background: var(--slide-bg);
  transform: translate(var(--deck-x, 0px), var(--deck-y, 0px)) scale(var(--deck-scale, 1));
  transform-origin: top left;
}
.mdsvr-presentation.is-enhanced[data-ratio="4:3"] .mdsvr-deck-stage {
  width: 1024px;
  height: 768px;
}
/* Slides carry no chrome in deck mode — the shadow on the viewport frames
   the deck, so card edges never sweep across it mid-transition. */
.mdsvr-presentation.is-enhanced .mdsvr-slide {
  position: absolute;
  inset: 0;
  margin: 0;
  visibility: hidden;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  transition:
    transform var(--slide-transition-duration) var(--slide-transition-easing),
    opacity var(--slide-transition-duration) var(--slide-transition-easing);
}
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-active,
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-leaving { visibility: visible; }
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-active { z-index: 2; }
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-leaving { z-index: 1; }

/* Transition start/end states; only transform + opacity are animated. */
/* is-enter-from must snap to the start state: hidden slides still have a
   committed style, so without transition:none the browser animates toward
   the start state and the later class removal just retargets back. */
.mdsvr-presentation.is-enhanced .mdsvr-slide.is-enter-from { transition: none; }
.mdsvr-slide.is-enter-from[data-transition="slide"][data-direction="forward"],
.mdsvr-slide.is-leave-to[data-transition="slide"][data-direction="backward"] { transform: translateX(4%); opacity: 0; }
.mdsvr-slide.is-enter-from[data-transition="slide"][data-direction="backward"],
.mdsvr-slide.is-leave-to[data-transition="slide"][data-direction="forward"] { transform: translateX(-4%); opacity: 0; }
.mdsvr-slide.is-enter-from[data-transition="fade"],
.mdsvr-slide.is-leave-to[data-transition="fade"] { opacity: 0; }
.mdsvr-slide.is-enter-from[data-transition="zoom"] { transform: scale(0.92); opacity: 0; }
.mdsvr-slide.is-leave-to[data-transition="zoom"] { transform: scale(1.05); opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .mdsvr-presentation .mdsvr-slide { transition-duration: 0.01ms !important; }
}

/* Controls */
.mdsvr-deck-controls {
  align-items: center;
  gap: 4px;
  margin-top: 12px;
}
/* Bare floating controls: no pill wrapper so they cover as little slide
   content as possible. A faint halo in --slide-bg keeps glyphs readable
   over arbitrary slide content. */
.mdsvr-presentation.is-enhanced .mdsvr-deck-controls {
  position: absolute;
  left: 12px;
  bottom: 14px;
  z-index: 12;
  margin: 0;
  padding: 0;
  color: var(--slide-muted);
  opacity: 0;
  transform: translateY(6px);
  pointer-events: none;
  transition: opacity 0.18s ease, transform 0.18s ease;
  text-shadow: 0 0 2px var(--slide-bg), 0 0 6px var(--slide-bg);
  --text: var(--slide-fg);
  --text-muted: var(--slide-muted);
  --accent: var(--slide-accent);
  --border: var(--slide-border);
  --bg-secondary: var(--slide-surface);
}
.mdsvr-presentation.is-enhanced.is-chrome .mdsvr-deck-controls,
.mdsvr-presentation.is-enhanced .mdsvr-deck-controls:hover,
.mdsvr-presentation.is-enhanced .mdsvr-deck-controls:focus-within {
  opacity: 1;
  transform: none;
  pointer-events: auto;
}
.mdsvr-presentation.is-enhanced .mdsvr-deck-controls button {
  border-color: transparent;
  background: transparent;
  filter: drop-shadow(0 0 2px var(--slide-bg));
}
.mdsvr-presentation.is-enhanced .mdsvr-deck-controls button:hover {
  background: color-mix(in srgb, var(--slide-fg) 8%, transparent);
}
.mdsvr-presentation.is-enhanced .mdsvr-deck-controls button[aria-pressed="true"] {
  border-color: transparent;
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
.mdsvr-deck-controls .mdsvr-deck-goto {
  width: auto;
  min-width: 56px;
  padding: 0 8px;
  border-color: transparent;
  background: transparent;
}
.mdsvr-deck-counter {
  padding: 0 2px;
  font-size: 13px;
  color: var(--text-muted, #57606a);
  font-variant-numeric: tabular-nums;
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

/* Fullscreen: the viewport fills the screen and the stage is centered by
   --deck-x/--deck-y; letterbox bars stay black. */
.mdsvr-presentation:fullscreen {
  margin: 0;
  background: #000;
}
.mdsvr-presentation:fullscreen .mdsvr-deck-viewport {
  height: 100%;
  aspect-ratio: auto;
  border: 0;
  box-shadow: none;
  background: #000;
}
/* In letterboxed modes the border moves to the stage (the real canvas);
   no radius, so nothing curves off the scaled frame. */
.mdsvr-presentation:fullscreen .mdsvr-deck-stage {
  border: 1px solid var(--slide-border);
}
.mdsvr-presentation:fullscreen.is-idle,
.mdsvr-presentation:fullscreen.is-idle * { cursor: none !important; }
.mdsvr-presentation:fullscreen .mdsvr-slide { border-radius: 0; }
.mdsvr-presentation:fullscreen.is-idle .mdsvr-deck-controls {
  opacity: 0;
  transform: translateY(6px);
  pointer-events: none;
}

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
html.mdsvr-presenter-mode .toc-sidebar,
html.mdsvr-presenter-mode .breadcrumbs,
html.mdsvr-presenter-mode .prev-next-nav,
html.mdsvr-presenter-mode .footer { display: none !important; }
html.mdsvr-presenter-mode .site-container { display: block; margin-top: 0; min-height: 0; }
html.mdsvr-presenter-mode .content { margin: 0; max-width: none; padding: 0; }
html.mdsvr-presenter-mode .markdown-body { max-width: none; margin: 0; padding: 0; }
html.mdsvr-presenter-mode .markdown-body > :not(.mdsvr-presentation) { display: none; }
html.mdsvr-presenter-mode .mdsvr-presentation:not(.is-presenter) { display: none; }
html.mdsvr-presenter-mode .mdsvr-presentation { margin: 0; }
/* Neutral gray behind the letterboxed stage so the slide reads clearly. */
html.mdsvr-presenter-mode body { background: #e8ebef; }
html[data-theme="dark"].mdsvr-presenter-mode body { background: #21262d; }
html.mdsvr-presenter-mode .mdsvr-presentation .mdsvr-deck-viewport {
  /* 190px reserves room for the ~175px presenter bar; centering the
     viewport in that slack leaves equal gaps above and below the stage. */
  height: calc(100vh - 190px);
  margin-top: 8px;
  aspect-ratio: auto;
  border: 0;
  box-shadow: none;
  background: transparent;
}
/* Border + shadow on the stage (the real canvas) frame the slide against
   the transparent letterbox. */
html.mdsvr-presenter-mode .mdsvr-deck-stage {
  border: 1px solid var(--slide-border);
  box-shadow: var(--slide-shadow);
}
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
/* Cloned previews live outside .mdsvr-presentation, so they cannot inherit
   the structural --slide-* tokens; restate them or padding/sizing collapse
   (var() of an undefined custom property falls back to 0/inherit). */
.mdsvr-presenter-next-frame .mdsvr-slide,
.mdsvr-deck-thumb-frame .mdsvr-slide {
  --slide-padding: 56px;
  --slide-gap: 32px;
  --slide-chrome-size: 14px;
  --slide-chrome-offset: 16px;
  --slide-content-width: 100%;
  --slide-title-size: 2.6em;
  --slide-heading-size: 2em;
  --slide-body-size: 24px;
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

/* Reader-toggled list view: clicking a slide reopens slide mode there. */
.mdsvr-presentation.is-list .mdsvr-slide { cursor: pointer; border-radius: 0; transition: outline-color 0.15s; outline: 2px solid transparent; outline-offset: 3px; }
.mdsvr-presentation.is-list .mdsvr-slide:hover { outline-color: var(--accent, #0969da); }

/* Overlays (overview, goto, help, menu, toast, progress preview, laser) */
.mdsvr-deck-backdrop[hidden],
.mdsvr-deck-popover[hidden],
.mdsvr-deck-laser[hidden] { display: none !important; }
.mdsvr-deck-popover:focus { outline: none; }
.mdsvr-deck-controls { position: relative; }
.mdsvr-deck-popover {
  position: fixed;
  z-index: 9995;
  box-sizing: border-box;
  background: var(--bg, #ffffff);
  color: var(--text, #24292f);
  border: 1px solid var(--border, #d0d7de);
  border-radius: 10px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.22);
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  font-size: 14px;
  line-height: 1.4;
}
.mdsvr-deck-backdrop {
  position: fixed;
  inset: 0;
  z-index: 9990;
  overflow-y: auto;
  background: rgba(0, 0, 0, 0.72);
  -webkit-backdrop-filter: blur(6px);
  backdrop-filter: blur(6px);
}

.mdsvr-deck-overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px;
  max-width: 1400px;
  margin: 0 auto;
  padding: 32px;
}
.mdsvr-deck-thumb {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  color: #e6edf3;
  font: 13px/1.3 -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
  text-align: left;
  cursor: pointer;
}
.mdsvr-deck-thumb-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 8px;
  outline: 2px solid rgba(255, 255, 255, 0.12);
  transition: outline-color 0.15s, transform 0.15s;
}
.mdsvr-presentation[data-ratio="4:3"] .mdsvr-deck-thumb-frame { aspect-ratio: 4 / 3; }
.mdsvr-deck-thumb-frame .mdsvr-slide {
  position: absolute;
  top: 0;
  left: 0;
  margin: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  visibility: visible;
  transform-origin: top left;
  pointer-events: none;
}
.mdsvr-deck-thumb:hover .mdsvr-deck-thumb-frame,
.mdsvr-deck-thumb:focus-visible .mdsvr-deck-thumb-frame { outline-color: rgba(255, 255, 255, 0.6); }
.mdsvr-deck-thumb:focus-visible { outline: none; }
.mdsvr-deck-thumb.is-current .mdsvr-deck-thumb-frame { outline: 3px solid var(--slide-accent, #0969da); }
.mdsvr-deck-thumb-label { display: flex; gap: 8px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.mdsvr-deck-thumb-label b { font-variant-numeric: tabular-nums; opacity: 0.7; }

.mdsvr-deck-goto-panel { width: 320px; padding: 8px; }
.mdsvr-deck-goto-panel input {
  box-sizing: border-box;
  width: 100%;
  padding: 8px 10px;
  border: 1px solid var(--border, #d0d7de);
  border-radius: 6px;
  background: var(--bg-secondary, #f6f8fa);
  color: inherit;
  font: inherit;
}
.mdsvr-deck-goto-panel input:focus { outline: 2px solid var(--accent, #0969da); outline-offset: -1px; }
.mdsvr-presentation .mdsvr-deck-goto-list { max-height: 260px; overflow-y: auto; margin: 6px 0 0; padding: 0; list-style: none; }
.mdsvr-presentation .mdsvr-deck-goto-list li {
  margin: 0;
  display: flex;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mdsvr-deck-goto-list li b { min-width: 2ch; text-align: right; color: var(--text-muted, #57606a); font-weight: 500; font-variant-numeric: tabular-nums; }
.mdsvr-deck-goto-list li[aria-selected="true"] { background: color-mix(in srgb, var(--accent, #0969da) 14%, transparent); }
.mdsvr-deck-goto-empty { padding: 6px 8px; color: var(--text-muted, #57606a); }

.mdsvr-deck-menu { width: 240px; padding: 4px; }
.mdsvr-deck-menu-row { display: flex; gap: 2px; }
.mdsvr-deck-menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 7px 10px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.mdsvr-deck-menu-row button { justify-content: center; padding: 8px 0; }
.mdsvr-deck-menu button:hover:not(:disabled),
.mdsvr-deck-menu button:focus-visible { background: color-mix(in srgb, var(--text, #24292f) 8%, transparent); outline: none; }
.mdsvr-deck-menu button:disabled { opacity: 0.4; cursor: default; }
.mdsvr-deck-menu button[aria-checked="true"] { color: var(--accent, #0969da); }
.mdsvr-deck-menu kbd {
  margin-left: auto;
  font: 11px/1 'SFMono-Regular', Consolas, Menlo, monospace;
  color: var(--text-muted, #57606a);
}
.mdsvr-presentation .mdsvr-deck-menu hr { height: 0; margin: 4px 0; padding: 0; border: 0; border-top: 1px solid var(--border, #d0d7de); background: none; }

.mdsvr-deck-help {
  top: 50%;
  left: 50%;
  width: min(440px, calc(100vw - 32px));
  max-height: calc(100vh - 64px);
  overflow-y: auto;
  padding: 16px 20px;
  transform: translate(-50%, -50%);
}
.mdsvr-presentation .mdsvr-deck-help h2 { margin: 0 0 10px; padding: 0; border: 0; font-size: 16px; }
.mdsvr-presentation .mdsvr-deck-help table { width: 100%; margin: 0; border-collapse: collapse; font-size: 13px; }
.mdsvr-presentation .mdsvr-deck-help tr { background: none; }
.mdsvr-presentation .mdsvr-deck-help td { padding: 5px 0; border: 0; border-top: 1px solid var(--border, #d0d7de); background: none; }
.mdsvr-presentation .mdsvr-deck-help td:first-child { white-space: nowrap; padding-right: 16px; }
.mdsvr-deck-help kbd {
  display: inline-block;
  min-width: 1.4em;
  margin: 0 2px 0 0;
  padding: 1px 6px;
  border: 1px solid var(--border, #d0d7de);
  border-radius: 4px;
  font: 11px/1.5 'SFMono-Regular', Consolas, Menlo, monospace;
  text-align: center;
  background: var(--bg-secondary, #f6f8fa);
}

.mdsvr-deck-toast {
  left: 50%;
  bottom: 72px;
  padding: 8px 14px;
  transform: translateX(-50%);
  pointer-events: none;
}

.mdsvr-presentation.is-laser .mdsvr-deck-viewport,
.mdsvr-presentation.is-laser .mdsvr-deck-viewport * { cursor: none !important; }
.mdsvr-deck-laser {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 9998;
  width: 14px;
  height: 14px;
  margin: -7px 0 0 -7px;
  border-radius: 50%;
  background: #ff2d2d;
  box-shadow: 0 0 6px 3px rgba(255, 45, 45, 0.55), 0 0 18px 8px rgba(255, 45, 45, 0.25);
  pointer-events: none;
}

/* Print: only decks print, each slide on its own landscape page, no
   chrome. Everything that is not a deck, inside a deck, or an ancestor
   of a deck is removed so surrounding page content never reaches paper. */
@media print {
  /* Each slide fills its own page sized to the deck's ratio. */
  @page { size: landscape; }
  @page mdsvr-16x9 { size: 320mm 180mm; margin: 0; }
  @page mdsvr-4x3 { size: 320mm 240mm; margin: 0; }
  .mdsvr-presentation .mdsvr-slide { page: mdsvr-16x9; }
  .mdsvr-presentation[data-ratio="4:3"] .mdsvr-slide { page: mdsvr-4x3; }
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body *:not(:has(.mdsvr-presentation)):not(.mdsvr-presentation):not(.mdsvr-presentation *) {
    display: none !important;
  }
  /* Strip layout constraints on deck ancestors so slides can fill the
     page edge to edge. */
  body *:has(.mdsvr-presentation) {
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  .mdsvr-presentation { margin: 0 !important; }
  .mdsvr-presentation .mdsvr-deck-controls,
  .mdsvr-presentation .mdsvr-deck-notes-panel,
  .mdsvr-presentation .mdsvr-deck-backdrop,
  .mdsvr-presentation .mdsvr-deck-popover,
  .mdsvr-presentation .mdsvr-deck-laser { display: none !important; }
  .mdsvr-presentation.is-enhanced .mdsvr-deck-viewport { aspect-ratio: auto; overflow: visible; border: 0; }
  .mdsvr-presentation.is-enhanced .mdsvr-deck-stage {
    position: static;
    width: auto;
    height: auto;
    transform: none !important;
    overflow: visible;
    border: 0;
  }
  .mdsvr-presentation.is-enhanced .mdsvr-slide {
    position: relative;
    inset: auto;
    visibility: visible;
    opacity: 1;
    transform: none;
  }
  .mdsvr-presentation .mdsvr-slide {
    width: 100vw;
    margin: 0;
    break-after: page;
    page-break-after: always;
    border: 0;
    border-radius: 0;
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
  var presenter = null;
  var devMode = ${isStaticExport ? "false" : "true"};
  var reduced = function() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  };

  if (devMode) deck.setAttribute('data-dev', '');
  if (isPresenter) {
    document.documentElement.classList.add('mdsvr-presenter-mode');
    deck.classList.add('is-presenter');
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
    deck.style.setProperty('--deck-x', Math.max(0, (rect.width - size[0] * scale) / 2) + 'px');
    deck.style.setProperty('--deck-y', Math.max(0, (rect.height - size[1] * scale) / 2) + 'px');
  }
  if (typeof ResizeObserver !== 'undefined' && viewport) {
    new ResizeObserver(function() { rescale(); scheduleFit(); }).observe(viewport);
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

  // Autofit: slides with data-fit step --slide-fit-scale down until the
  // body stops overflowing (floor 0.6). Em-based descendants scale with
  // it; what still overflows afterwards is what checkOverflow reports.
  var fitTimer = 0;
  function fitSlide(slide) {
    if (slide.getAttribute('data-fit') !== 'true') return;
    var body = slide.querySelector('.mdsvr-slide-body');
    if (!body) return;
    var scale = 1;
    body.style.setProperty('--slide-fit-scale', '1');
    while (scale > 0.6 && body.scrollHeight > body.clientHeight + 1) {
      scale = Math.max(0.6, scale - 0.05);
      body.style.setProperty('--slide-fit-scale', String(scale));
    }
  }
  function fitSlides() { slides.forEach(fitSlide); }
  function scheduleFit() {
    if (fitTimer) window.clearTimeout(fitTimer);
    fitTimer = window.setTimeout(function() { fitTimer = 0; fitSlides(); }, 120);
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
  function buildPresenterBar() {
    presenter = document.createElement('div');
    var themeClass = (deck.className.match(/mdsvr-slide-theme-[a-z]+/) || [])[0];
    presenter.className = themeClass
      ? 'mdsvr-presenter-bar ' + themeClass
      : 'mdsvr-presenter-bar';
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
        // The source slide may be mid-transition (is-leave-to sets
        // opacity: 0 on fade) — strip transition state or the preview
        // renders as an empty dark frame.
        clone.classList.remove('is-leaving', 'is-enter-from', 'is-leave-to');
        clone.removeAttribute('data-direction');
        clone.removeAttribute('data-overflow');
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
    slides.forEach(function(s, i) {
      s.classList.remove('is-enter-from', 'is-leaving', 'is-leave-to');
      s.removeAttribute('data-direction');
      if (i !== state.index) {
        // The outgoing slide keeps is-active through the transition so it
        // stays visible; strip it here or it would linger on top of later
        // slides (it sits after them in DOM order).
        s.classList.remove('is-active');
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
    if (layer) { layer.key(e); return; }
    if (listView || e.metaKey || e.ctrlKey || e.altKey || isInteractiveTarget(e.target)) return;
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
      case 'o': case 'O': openOverview(); break;
      case 'g': case 'G': openGoto(); break;
      case 'l': case 'L': setLaser(!laserOn, true); break;
      case '?': openHelp(); break;
      default: handled = false;
    }
    if (handled) e.preventDefault();
  }
  deck.addEventListener('keydown', onKey);
  // In fullscreen the focused element may not sit under the deck listener.
  document.addEventListener('keydown', function(e) {
    if (document.fullscreenElement === deck && !deck.contains(e.target)) onKey(e);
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
    if (notesBtn) notesBtn.setAttribute('aria-pressed', String(show));
    if (show) updateNotesPanel();
  }

  // Controls
  var prevBtn = deck.querySelector('.mdsvr-deck-prev');
  var nextBtn = deck.querySelector('.mdsvr-deck-next');
  var gotoBtn = deck.querySelector('.mdsvr-deck-goto');
  var overviewBtn = deck.querySelector('.mdsvr-deck-overview');
  var listBtn = deck.querySelector('.mdsvr-deck-list');
  var notesBtn = deck.querySelector('.mdsvr-deck-notes-toggle');
  var presenterBtn = deck.querySelector('.mdsvr-deck-presenter');
  var fsBtn = deck.querySelector('.mdsvr-deck-fullscreen');
  var moreBtn = deck.querySelector('.mdsvr-deck-more');
  var controlsEl = deck.querySelector('.mdsvr-deck-controls');
  if (prevBtn) prevBtn.addEventListener('click', function() { goTo(state.index - 1); });
  if (nextBtn) nextBtn.addEventListener('click', function() { goTo(state.index + 1); });
  if (gotoBtn) gotoBtn.addEventListener('click', function() {
    if (layer && layer.el === gotoPanel) closeLayer(); else openGoto();
  });
  if (overviewBtn) overviewBtn.addEventListener('click', openOverview);
  if (listBtn) listBtn.addEventListener('click', function() { setListView(!listView); });
  if (notesBtn) notesBtn.addEventListener('click', function() { toggleNotesPanel(); });
  if (presenterBtn) presenterBtn.addEventListener('click', openPresenter);
  if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);
  if (moreBtn) moreBtn.addEventListener('click', function() {
    if (layer && layer.el === menu) { closeLayer(); return; }
    var r = moreBtn.getBoundingClientRect();
    openMenu(r.right, r.top - 8, { above: true, alignRight: true, anchor: moreBtn });
  });

  function setListView(on, index) {
    closeLayer(true);
    listView = on;
    deck.classList.toggle('is-enhanced', !on);
    deck.classList.toggle('is-list', on);
    if (listBtn) listBtn.setAttribute('aria-pressed', String(on));
    if (on) {
      setLaser(false);
      slides.forEach(function(s) {
        s.removeAttribute('inert');
        s.removeAttribute('aria-hidden');
      });
      return;
    }
    var jump = typeof index === 'number' && index >= 0;
    if (jump && index !== state.index) {
      state.index = index;
      updateUi();
      updateHash();
      updateNotesPanel();
      syncPresenter();
      broadcast(index);
    }
    rescale();
    scheduleFit();
    markOnlyActive();
    if (jump) {
      deck.scrollIntoView({ block: 'center' });
      deck.focus({ preventScroll: true });
    }
  }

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

  // List view: clicking a slide reopens slide mode at that slide.
  stage.addEventListener('click', function(e) {
    if (!listView) return;
    var slide = e.target.closest && e.target.closest('.mdsvr-slide');
    if (!slide || e.target.closest('a, button, input, textarea, select, summary, [contenteditable], .quiz, .tabs, .flashcard, .cloze, .timeline')) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed) return;
    setListView(false, slides.indexOf(slide));
  });

  // Layers: one overlay (overview, goto, menu, help) is open at a time.
  var layer = null;
  function setLayer(el, onLayerKey, opts) {
    layer = { el: el, key: onLayerKey, popover: !!(opts && opts.popover), anchor: opts && opts.anchor };
  }
  function closeLayer(keepFocus) {
    if (!layer) return;
    layer.el.hidden = true;
    layer = null;
    if (!keepFocus) deck.focus({ preventScroll: true });
  }
  document.addEventListener('pointerdown', function(e) {
    if (!layer || !layer.popover) return;
    if (layer.el.contains(e.target) || (layer.anchor && layer.anchor.contains(e.target))) return;
    closeLayer(true);
  }, true);
  function closePopoverOnViewportChange() {
    if (layer && layer.popover) closeLayer(true);
  }
  window.addEventListener('resize', closePopoverOnViewportChange);
  window.addEventListener('scroll', closePopoverOnViewportChange, { passive: true });

  // The floating toolbar only appears while the pointer nears the slide's
  // bottom edge (or while it is hovered/focused); it hides as soon as the
  // pointer leaves that zone.
  function updateChrome(e) {
    if (listView || !controlsEl) return;
    var c = controlsEl.getBoundingClientRect();
    var pad = 12;
    var near = e.clientX >= c.left - pad && e.clientX <= c.right + pad &&
        e.clientY >= c.top - pad && e.clientY <= c.bottom + pad;
    deck.classList.toggle('is-chrome', near);
  }
  deck.addEventListener('pointermove', updateChrome);
  deck.addEventListener('pointerdown', updateChrome);
  deck.addEventListener('pointerleave', function() {
    deck.classList.remove('is-chrome');
  });

  function placeAt(el, x, y, opts) {
    var w = el.offsetWidth, h = el.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight;
    var left = opts && opts.alignRight ? x - w : x;
    var top = opts && opts.above ? y - h : y;
    if (top + h > vh - 8) top = y - h;
    left = Math.max(8, Math.min(left, vw - w - 8));
    top = Math.max(8, Math.min(top, vh - h - 8));
    el.style.left = left + 'px';
    el.style.top = top + 'px';
  }

  var titles = null;
  function slideTitle(i) {
    if (!titles) {
      titles = slides.map(function(s, k) {
        var h = s.querySelector('.mdsvr-slide-body h1, .mdsvr-slide-body h2, .mdsvr-slide-body h3');
        return (h && h.textContent.trim()) || 'Slide ' + (k + 1);
      });
    }
    return titles[i];
  }

  function makeThumbFrame(i) {
    var frame = document.createElement('div');
    frame.className = 'mdsvr-deck-thumb-frame';
    var clone = slides[i].cloneNode(true);
    var size = canvasSize();
    clone.removeAttribute('id');
    clone.classList.remove('is-leaving', 'is-enter-from', 'is-leave-to');
    clone.classList.add('is-active');
    clone.removeAttribute('data-overflow');
    clone.setAttribute('inert', '');
    clone.setAttribute('aria-hidden', 'true');
    clone.style.width = size[0] + 'px';
    clone.style.height = size[1] + 'px';
    clone.style.transition = 'none';
    frame.appendChild(clone);
    return frame;
  }
  function fitThumb(frame) {
    var w = frame.clientWidth;
    if (w && frame.firstChild) frame.firstChild.style.transform = 'scale(' + (w / canvasSize()[0]) + ')';
  }

  // Overview grid
  var overview = null;
  function fitOverview() {
    if (overview && !overview.hidden) overview.querySelectorAll('.mdsvr-deck-thumb-frame').forEach(fitThumb);
  }
  function openOverview() {
    if (listView) return;
    closeLayer(true);
    if (!overview) {
      overview = document.createElement('div');
      overview.className = 'mdsvr-deck-backdrop';
      overview.setAttribute('role', 'dialog');
      overview.setAttribute('aria-modal', 'true');
      overview.setAttribute('aria-label', 'Slide overview');
      var grid = document.createElement('div');
      grid.className = 'mdsvr-deck-overview-grid';
      slides.forEach(function(_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'mdsvr-deck-thumb';
        b.setAttribute('aria-label', (i + 1) + '. ' + slideTitle(i));
        b.appendChild(makeThumbFrame(i));
        var label = document.createElement('span');
        label.className = 'mdsvr-deck-thumb-label';
        label.innerHTML = '<b>' + (i + 1) + '</b>';
        label.appendChild(document.createTextNode(slideTitle(i)));
        b.appendChild(label);
        b.addEventListener('click', function() { closeLayer(); goTo(i); });
        grid.appendChild(b);
      });
      overview.appendChild(grid);
      overview.addEventListener('click', function(e) {
        if (e.target === overview || e.target === grid) closeLayer();
      });
      deck.appendChild(overview);
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fitOverview).observe(grid);
    }
    overview.hidden = false;
    var thumbs = overview.querySelectorAll('.mdsvr-deck-thumb');
    thumbs.forEach(function(t, i) { t.classList.toggle('is-current', i === state.index); });
    fitOverview();
    thumbs[state.index].focus({ preventScroll: true });
    thumbs[state.index].scrollIntoView({ block: 'center' });
    setLayer(overview, overviewKey);
  }
  function overviewKey(e) {
    var items = Array.prototype.slice.call(overview.querySelectorAll('.mdsvr-deck-thumb'));
    var i = items.indexOf(document.activeElement);
    if (i < 0) i = state.index;
    var cols = 0;
    while (cols < items.length && items[cols].offsetTop === items[0].offsetTop) cols++;
    var n;
    switch (e.key) {
      case 'Escape': case 'o': case 'O': closeLayer(); e.preventDefault(); return;
      case 'ArrowRight': n = i + 1; break;
      case 'ArrowLeft': n = i - 1; break;
      case 'ArrowDown': n = i + Math.max(1, cols); break;
      case 'ArrowUp': n = i - Math.max(1, cols); break;
      case 'Home': n = 0; break;
      case 'End': n = count - 1; break;
      default: return;
    }
    e.preventDefault();
    n = Math.max(0, Math.min(count - 1, n));
    items[n].focus({ preventScroll: true });
    items[n].scrollIntoView({ block: 'nearest' });
  }

  // Go to slide (number or title search)
  var gotoPanel = null, gotoInput = null, gotoList = null;
  var gotoMatches = [], gotoSel = 0;
  function openGoto() {
    if (listView) return;
    closeLayer(true);
    if (!gotoPanel) {
      var listId = deck.id + '-goto-list';
      gotoPanel = document.createElement('div');
      gotoPanel.className = 'mdsvr-deck-popover mdsvr-deck-goto-panel';
      gotoPanel.setAttribute('role', 'dialog');
      gotoPanel.setAttribute('aria-label', 'Go to slide');
      gotoPanel.innerHTML =
        '<input type="text" autocomplete="off" spellcheck="false" placeholder="Slide number or title" ' +
        'aria-label="Slide number or title" role="combobox" aria-expanded="true" aria-controls="' + listId + '">' +
        '<ul class="mdsvr-deck-goto-list" role="listbox" id="' + listId + '"></ul>';
      deck.appendChild(gotoPanel);
      gotoInput = gotoPanel.querySelector('input');
      gotoList = gotoPanel.querySelector('ul');
      gotoInput.addEventListener('input', renderGoto);
      gotoList.addEventListener('click', function(e) {
        var li = e.target.closest('li[data-index]');
        if (!li) return;
        closeLayer();
        goTo(parseInt(li.getAttribute('data-index'), 10));
      });
    }
    gotoInput.value = '';
    gotoPanel.hidden = false;
    renderGoto();
    gotoInput.focus({ preventScroll: true });
    setLayer(gotoPanel, gotoKey, { popover: true, anchor: gotoBtn });
  }
  function placeGoto() {
    var r = gotoBtn ? gotoBtn.getBoundingClientRect() : null;
    if (r && r.width) placeAt(gotoPanel, r.left, r.top - 8, { above: true });
    else placeAt(gotoPanel, (window.innerWidth - gotoPanel.offsetWidth) / 2, 80);
  }
  function renderGoto() {
    var q = gotoInput.value.trim().toLowerCase();
    gotoMatches = [];
    for (var i = 0; i < count; i++) {
      if (!q || String(i + 1).indexOf(q) === 0 || slideTitle(i).toLowerCase().indexOf(q) !== -1) gotoMatches.push(i);
    }
    var exact = gotoMatches.indexOf(parseInt(q, 10) - 1);
    gotoSel = !q ? state.index : (exact >= 0 && String(parseInt(q, 10)) === q ? exact : 0);
    gotoList.innerHTML = gotoMatches.length ? '' : '<li class="mdsvr-deck-goto-empty">No matching slide</li>';
    gotoMatches.forEach(function(idx) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.id = deck.id + '-goto-' + idx;
      li.setAttribute('data-index', String(idx));
      li.innerHTML = '<b>' + (idx + 1) + '</b>';
      li.appendChild(document.createTextNode(slideTitle(idx)));
      gotoList.appendChild(li);
    });
    markGoto();
    placeGoto();
  }
  function markGoto() {
    var lis = gotoList.querySelectorAll('li[data-index]');
    lis.forEach(function(li, k) { li.setAttribute('aria-selected', String(k === gotoSel)); });
    var sel = lis[gotoSel];
    if (sel) {
      gotoInput.setAttribute('aria-activedescendant', sel.id);
      sel.scrollIntoView({ block: 'nearest' });
    } else {
      gotoInput.removeAttribute('aria-activedescendant');
    }
  }
  function gotoKey(e) {
    switch (e.key) {
      case 'Escape': closeLayer(); break;
      case 'ArrowDown': case 'ArrowUp':
        if (gotoMatches.length) {
          gotoSel = (gotoSel + (e.key === 'ArrowDown' ? 1 : -1) + gotoMatches.length) % gotoMatches.length;
          markGoto();
        }
        break;
      case 'Enter':
        if (gotoMatches.length) {
          var target = gotoMatches[gotoSel];
          closeLayer();
          goTo(target);
        }
        break;
      default: return;
    }
    e.preventDefault();
  }

  // Context menu (right-click on the slide, or the "more" button)
  var menu = null;
  var MENU_ICONS = {
    first: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m17 18-6-6 6-6"/><path d="M7 6v12"/></svg>',
    prev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    next: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>',
    last: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m7 18 6-6-6-6"/><path d="M17 6v12"/></svg>'
  };
  function menuIcon(action, label, disabled) {
    return '<button type="button" role="menuitem" data-action="' + action + '" aria-label="' + label + '" title="' + label + '"' +
      (disabled ? ' disabled' : '') + '>' + MENU_ICONS[action] + '</button>';
  }
  function menuItem(action, label, key, checked) {
    var role = typeof checked === 'boolean' ? 'menuitemcheckbox" aria-checked="' + checked : 'menuitem';
    return '<button type="button" role="' + role + '" data-action="' + action + '">' + label +
      (key ? '<kbd>' + key + '</kbd>' : '') + '</button>';
  }
  function openMenu(x, y, opts) {
    closeLayer(true);
    if (!menu) {
      menu = document.createElement('div');
      menu.className = 'mdsvr-deck-popover mdsvr-deck-menu';
      menu.setAttribute('role', 'menu');
      menu.setAttribute('aria-label', 'Slide actions');
      menu.tabIndex = -1;
      menu.addEventListener('contextmenu', function(e) { e.preventDefault(); });
      menu.addEventListener('click', function(e) {
        var btn = e.target.closest('button[data-action]');
        if (!btn || btn.disabled) return;
        closeLayer();
        runAction(btn.getAttribute('data-action'));
      });
      deck.appendChild(menu);
    }
    var atStart = state.index === 0, atEnd = state.index === count - 1;
    menu.innerHTML =
      '<div class="mdsvr-deck-menu-row">' +
        menuIcon('first', 'First slide', atStart) +
        menuIcon('prev', 'Previous slide', atStart) +
        menuIcon('next', 'Next slide', atEnd) +
        menuIcon('last', 'Last slide', atEnd) +
      '</div><hr>' +
      menuItem('overview', 'Slide overview', 'O') +
      menuItem('goto', 'Go to slide...', 'G') +
      (hasNotes ? menuItem('notes', notesPanel && !notesPanel.hidden ? 'Hide speaker notes' : 'Show speaker notes', 'N') +
        menuItem('presenter', 'Presenter view', 'S') : '') +
      menuItem('fullscreen', document.fullscreenElement === deck ? 'Exit fullscreen' : 'Fullscreen', 'F') +
      '<hr>' +
      menuItem('copy', 'Copy link to this slide', '') +
      menuItem('print', 'Print / save as PDF', '');
    menu.hidden = false;
    placeAt(menu, x, y, opts);
    menu.focus({ preventScroll: true });
    setLayer(menu, menuKey, { popover: true, anchor: opts && opts.anchor });
  }
  function menuKey(e) {
    var items = Array.prototype.slice.call(menu.querySelectorAll('button:not(:disabled)'));
    var i = items.indexOf(document.activeElement);
    switch (e.key) {
      case 'Escape': case 'Tab': closeLayer(); break;
      case 'ArrowDown': case 'ArrowRight': items[(i + 1) % items.length].focus(); break;
      case 'ArrowUp': case 'ArrowLeft': items[(i - 1 + items.length) % items.length].focus(); break;
      case 'Home': items[0].focus(); break;
      case 'End': items[items.length - 1].focus(); break;
      default: return;
    }
    e.preventDefault();
  }
  function runAction(action) {
    switch (action) {
      case 'first': goTo(0); break;
      case 'prev': goTo(state.index - 1); break;
      case 'next': goTo(state.index + 1); break;
      case 'last': goTo(count - 1); break;
      case 'overview': openOverview(); break;
      case 'goto': openGoto(); break;
      case 'notes': toggleNotesPanel(); break;
      case 'presenter': openPresenter(); break;
      case 'fullscreen': toggleFullscreen(); break;
      case 'laser': setLaser(!laserOn, true); break;
      case 'copy': copyLink(); break;
      case 'print': window.print(); break;
      case 'list': setListView(true); break;
      case 'help': openHelp(); break;
    }
  }
  if (viewport) viewport.addEventListener('contextmenu', function(e) {
    if (e.shiftKey || listView) return;
    e.preventDefault();
    openMenu(e.clientX, e.clientY);
  });

  // Keyboard shortcuts help
  var help = null;
  function openHelp() {
    closeLayer(true);
    if (!help) {
      var rows = [
        ['ArrowRight ArrowDown Space', 'Next slide'],
        ['ArrowLeft ArrowUp Shift+Space', 'Previous slide'],
        ['Home End', 'First / last slide'],
        ['G', 'Go to slide (number or title)'],
        ['O', 'Slide overview'],
        ['F', 'Toggle fullscreen'],
        ['L', 'Toggle laser pointer']
      ];
      if (hasNotes) rows.push(['N', 'Toggle notes panel'], ['S', 'Open presenter view']);
      rows.push(['?', 'Show this help'], ['Esc', 'Close panel / exit fullscreen'], ['Shift+RightClick', 'Browser context menu']);
      var names = { ArrowRight: '→', ArrowLeft: '←', ArrowUp: '↑', ArrowDown: '↓', 'Shift+RightClick': 'Shift + right-click' };
      help = document.createElement('div');
      help.className = 'mdsvr-deck-backdrop';
      help.innerHTML = '<div class="mdsvr-deck-popover mdsvr-deck-help" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" tabindex="-1">' +
        '<h2>Keyboard shortcuts</h2><table><tbody>' +
        rows.map(function(r) {
          return '<tr><td>' + r[0].split(' ').map(function(k) { return '<kbd>' + (names[k] || k) + '</kbd>'; }).join(' ') +
            '</td><td>' + r[1] + '</td></tr>';
        }).join('') +
        '</tbody></table></div>';
      help.addEventListener('click', function(e) { if (e.target === help) closeLayer(); });
      deck.appendChild(help);
    }
    help.hidden = false;
    help.querySelector('.mdsvr-deck-help').focus({ preventScroll: true });
    setLayer(help, function(e) {
      if (e.key === 'Escape' || e.key === '?') { closeLayer(); e.preventDefault(); }
    });
  }

  // Toast
  var toast = null, toastTimer = null;
  function showToast(msg) {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'mdsvr-deck-popover mdsvr-deck-toast';
      toast.setAttribute('role', 'status');
      deck.appendChild(toast);
    }
    toast.textContent = msg;
    toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function() { toast.hidden = true; }, 1600);
  }
  function copyLink() {
    var url = location.href.split(/[?#]/)[0] + '#' + deck.id + '-' + (state.index + 1);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function() { showToast('Link copied'); }, function() { showToast(url); });
    } else {
      showToast(url);
    }
  }

  // Laser pointer
  var laser = null, laserOn = false;
  function setLaser(on, announce) {
    if (on === laserOn) return;
    laserOn = on;
    deck.classList.toggle('is-laser', on);
    if (!laser) {
      laser = document.createElement('div');
      laser.className = 'mdsvr-deck-laser';
      laser.setAttribute('aria-hidden', 'true');
      laser.hidden = true;
      deck.appendChild(laser);
    }
    if (!on) laser.hidden = true;
    if (announce) showToast(on ? 'Laser pointer on' : 'Laser pointer off');
  }
  if (viewport) {
    viewport.addEventListener('pointermove', function(e) {
      if (!laserOn || listView) return;
      laser.hidden = false;
      laser.style.transform = 'translate3d(' + e.clientX + 'px,' + e.clientY + 'px,0)';
    });
    viewport.addEventListener('pointerleave', function() { if (laser) laser.hidden = true; });
  }

  // Swipe navigation
  var touchX = null;
  if (viewport) {
    viewport.addEventListener('pointerdown', function(e) {
      touchX = e.button === 0 ? e.clientX : null;
    });
    viewport.addEventListener('pointerup', function(e) {
      if (touchX === null || listView) return;
      var dx = e.clientX - touchX;
      touchX = null;
      if (Math.abs(dx) > 50) {
        goTo(dx < 0 ? state.index + 1 : state.index - 1);
      }
    });
  }

  // Idle-hiding controls and cursor in fullscreen
  var idleTimer = null;
  deck.addEventListener('mousemove', function() {
    if (document.fullscreenElement !== deck) return;
    deck.classList.remove('is-idle');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = window.setTimeout(function() {
      if (!layer) deck.classList.add('is-idle');
    }, 3000);
  });
  document.addEventListener('fullscreenchange', function() {
    if (document.fullscreenElement !== deck) deck.classList.remove('is-idle');
    closePopoverOnViewportChange();
    rescale();
    scheduleFit();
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
  fitSlides();
  slides.forEach(checkOverflow);
}
`;
}

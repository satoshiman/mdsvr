---
title: Changelog
description: Release notes and version history for mdsvr
---

# Changelog

All notable changes to mdsvr are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [semantic versioning](https://semver.org).

## [Unreleased]

### Added

- **`auto` slide theme (new default).** Decks without an explicit theme now follow the site's effective light/dark mode: the color palette swaps between light and dark while fonts stay the same. Named themes (`academic`, `dark`, `editorial`, `corporate`, `developer`) keep fixed palettes as before. Mermaid diagrams and syntax highlighting inside an `auto` deck swap along with it. Set `slides.theme` or the `theme` fence attribute to pin a palette.
- **`media` slide layout.** A title band in the `default` slot plus a `media` slot that fills the rest of the canvas; Mermaid diagrams and images scale up to fit it instead of rendering at natural size. A new `body` slot in `image-left`/`image-right` holds the column text while `default` becomes a header band spanning the slide top.
- **`valign` and `fit` slide attributes.** `valign` (`top`/`center`/`bottom`, fence, directive or `slides.valign`) anchors underfilled slides vertically; `fit=true` shrinks the slide's text stepwise down to 60% until the body stops overflowing.
- **Speaker notes toolbar button.** Decks with notes get a notes button in the floating toolbar (and a "Show speaker notes" item in the more-options menu) that toggles the inline notes panel below the slide, same as `N`, so readers can follow the notes while reading the page without opening the presenter view.
- **Emoji shortcodes, definition lists and footnotes.** `.md` pages now render `:smile:`-style shortcodes (full emoji map, no emoticon shortcuts), `Term`/`: Definition` definition lists and `[^n]` footnotes via `markdown-it-emoji`, `markdown-it-deflist` and `markdown-it-footnote`. `.mdx` pages get matching output: `remark-gfm` already covered footnotes, and built-in remark transforms now handle shortcodes and definition lists with the same markup.
- **Update check.** On startup (dev server, `--export`, `--validate-md`, `--validate`, `--init`) mdsvr compares the running version with `mdsvr@latest` on the npm registry and prints a one-line notice when a newer release exists, e.g. `[!] mdsvr 2.11.0 is available`. The result caches for 24 hours in the user cache dir, the check never blocks startup and fails silently offline. Opt out with `--no-update-check` or `MDSVR_NO_UPDATE_CHECK=1`.

### Changed

- **`image-left` and `image-right` gained a header band.** The `default` slot now spans the slide top instead of sharing the text column, so a slide heading is no longer squeezed next to the media; put the column's text in the new `body` slot.
- **Underfilled `default` slides center vertically.** The single-column layout uses `align-content: safe center` so sparse slides read centered while overflowing ones keep top anchoring and nothing clips. A slide that opens with a `#`/`##` heading keeps that heading pinned to the top and centers only the content below.
- **Nested-block toolbars are hidden inside slides.** Code block copy/wrap/fullscreen, Mermaid view/zoom and table fullscreen toolbars no longer overlay slide content; code blocks inside slides wrap long lines instead of scrolling horizontally.
- **Column layouts center their content below the header.** `two-cols`, `three-cols`, `image-left` and `image-right` now default to `valign=center`: the header band stays on top and each column centers in the space below it. Set `valign=top` to restore top alignment.
- **Slide headings share the theme accent color.** Every heading (`h1`-`h5`) in every layout uses `--slide-accent`, not only `section` titles; `h6` stays muted.
- **`full` slides keep a thin padding.** Content on a `full` slide sits inside a `--slide-gap` inset instead of touching the slide edges.
- **Slide toolbar is chromeless.** The floating deck controls dropped their pill background, border and backdrop blur so they cover less slide content; glyphs keep a faint slide-colored halo for readability over busy slides.

### Fixed

- **Media overflows the slide canvas no longer.** A paragraph holding only an image and Mermaid diagrams flex into leftover slot space: images letterbox with `object-fit: contain` and `svg.pele` diagrams scale to fill, so a tall image on a `full` slide fits instead of scrolling.
- **Slide chrome stays readable over images.** The footer and slide number now sit on a translucent slide-colored pill with a backdrop blur, so they remain legible on `full` and `media` slides where they overlay content.
- **Presenter view slide fills the available space.** The page `.markdown-body` `max-width` was shrinking the deck to a centered column; presenter mode removes it, gives the letterbox area a neutral gray background and frames the slide with a shadow.
- **Printing a page with decks outputs only the slides, edge to edge.** Previously the whole page printed with slides styled as landscape cards; now each slide fills its own page sized to the deck ratio (named `@page` per ratio), slides print borderless and `auto` decks resolve to the light palette on paper.
- **Slide enter transitions now animate.** The incoming slide previously appeared instantly because `is-enter-from` was itself transitioned into; only the outgoing slide animated. `fade`, `slide` and `zoom` now animate both directions.
- **Deck frame renders correctly in both site modes.** The deck keeps a fixed `border` on the viewport (on the stage in fullscreen/presenter, where the viewport is a letterbox) plus the `box-shadow`, so the slide edge stays visible on dark backgrounds. Slides themselves carry no chrome, so no card edges sweep across the frame mid-transition; no `border-radius` anywhere in deck mode, so nothing bleeds past the corner clip. List view, presenter previews and print output keep per-slide card styling.
- **Presenter view follows the site theme.** The letterbox backdrop used to stay light gray in dark mode; it now uses a dark surface color under `data-theme="dark"`.
- **Syntax highlighting inside slides follows the slide theme.** hljs colors were bound to the site's light/dark mode, so enabling site dark mode left dark-palette tokens illegible on light-themed slides. Slides now resolve the light code palette for light themes and the dark palette for `dark`/`developer` regardless of site mode.
- **Presenter and overview slide previews render with correct padding.** Cloned slides live outside `.mdsvr-presentation` so structural `--slide-*` tokens were undefined and `padding` collapsed to 0; previews now restate the tokens and look like real slides.

## [2.10.0] - 2026-12-13

### Added

- **Markdown Slides.** A new ` ```slide ` fenced block embeds an interactive presentation inside any `.md` or `.mdx` page. Slides are separated by `---` lines; `<!-- slide ... -->` directives set per-slide `layout`, `transition`, `split` and `numbers`; `<!-- slot name -->` markers fill named regions; `<!-- notes -->` adds speaker notes. Ten layouts (`cover`, `section`, `center`, `two-cols`, `three-cols`, `image-left`, `image-right`, `quote`, `full`, `default`), four transitions (`none`, `fade`, `slide`, `zoom`) and five themes (`academic`, `dark`, `editorial`, `corporate`, `developer`) ship built-in. Decks render on a fixed 1280x720 (or 1024x768 at `4:3`) canvas scaled to fit, navigate by arrows/keys/swipe, support fullscreen, deep links (`#<deck-id>-<n>`), a no-JS list view and one-slide-per-landscape-page printing.
- **Presenter view and speaker notes.** `S` opens the page at `?presenter=<deck-id>`: site chrome is hidden and a presenter bar shows the next slide, current notes, a clock, an elapsed timer and the counter, synchronized both ways over `BroadcastChannel`. `N` toggles an inline notes panel (the fallback when popups or `BroadcastChannel` are unavailable). The `slides.notes` policy controls where notes land: `auto` keeps them in dynamic serve but strips them from static export, `llms-full.txt` and the search index; `include` keeps them everywhere; `strip` always drops them.
- **`slides` settings group.** Site defaults for `enabled`, `theme`, `ratio`, `layout`, `transition` and `notes` in `_mdsvr/settings.json`. Per-value precedence: slide directive > fence attribute > settings > default.
- **`Slides` MDX component.** The ` ```slide ` fence compiles to `<Slides>` in `.mdx` files and renders identically to `.md`; slide slots accept Markdown only (no JSX). Disable via `"mdx.components": { "Slides": false }` to render slide fences as code blocks.
- **`invalid-slides` validator checks.** `--validate-md` runs every slide fence through the shared parser: invalid attribute values and ids, nested fences that close the slide fence early (errors), plus unknown attributes, setext-looking separators, empty slides, misplaced directives and slot problems (warnings). `--autofix` inserts the blank line before a setext-looking `---` and lengthens a slide fence closed early when the real close line is unambiguous.
- **Validator warnings.** `ValidationError` now carries `severity` — warnings are printed marked as such but no longer fail `--validate-md` (exit code still follows errors only).

### Changed

- **Slide headings stay out of the page TOC.** Headings rendered inside a deck carry `data-slide-heading` and are skipped by `extractToc`; their text is indexed as page content, and speaker notes never reach the search index.
- **Validator output separates warnings from errors.** `--validate-md` prints warnings with a `⚠` summary line while errors keep failing validation; the docs exit-codes table now states warnings do not change the exit code.
- **First export after upgrade may re-render all pages.** The generated `settings.json` fingerprint now includes the `slides` key, so sites without an existing `settings.json` render every page once on the next export.

## [2.9.1] - 2026-12-09

### Added

- **`navigation.breadcrumbLabels` setting.** Breadcrumbs now label folder crumbs with the title inferred from each folder's `README`/`index` file (the same title the sidebar shows) instead of humanizing the path segment, so `02-folder-name` no longer renders as `02 folder name`. Set `"raw"` to display literal path segment names; the JSON-LD `BreadcrumbList` uses the same labels.

### Changed

- **Directory file table moved above the page content.** On README/index pages the file table now renders between the page title and the Markdown body instead of being appended at the bottom; pages without an `<h1>` show it at the top.
- **Directory listings restyled as a collapsible card.** The table loses its `Name`/`Size` header row and the `../` parent row; a card header now carries a back-to-parent button (disabled at the docs root), an entry count, and a collapse toggle whose state persists across pages. `.md`/`.mdx` files and folders display their inferred title (frontmatter, first h1, or index title, matching the sidebar) with the raw filename shown as muted secondary text.
- **Table of contents keeps inline formatting.** TOC labels previously rendered as plain text; headings containing `code`, KaTeX, bold or highlights now show the same markup in the right sidebar as in the page body.

### Fixed

- **Duplicate breadcrumb level on folder index pages.** The index-file segment (`README.md`/`index.md`) counted as its own crumb, so a folder index rendered `Home / Guides / Guides`. Breadcrumbs now normalize to the canonical directory URL first, yielding `Home / Guides`.
- **Empty file table below README-only folders.** A folder containing only its `README`/`index` file rendered a directory table with just `../` and an "Empty directory" row. The embedded listing is now skipped when there is nothing besides the index file to list (`dirListing: true` frontmatter still forces it).
- **Inline markdown and math not rendered inside `==highlights==`.** `==text==` emitted its inner content verbatim, so `**bold**`, `` `code` `` and `$...$` inside a highlight displayed as raw source. The inner text now runs through the inline renderer on both `.md` and `.mdx` pages, and inline code inside a highlight drops its own background so the mark stays continuous (#72).
- **Inline markdown and LaTeX not rendered inside `<summary>` titles.** In `.md` pages, `<details>` blocks arrive as raw HTML, so `code`, `**bold**` and `$...$` inside `<summary>` displayed literally. Summary titles now run through the inline renderer, matching `.mdx` output (#70, #65).
- **Math inside `{{cN::...}}` cloze answers not recognized.** A `}` inside the answer (e.g. `$R_{starve}$`) ended the cloze match early and leaked raw source. Cloze scanning is now brace-aware on both `.md` and `.mdx` pages (#67).
- **Pages deeper than `sidebar.depth` lost prev/next navigation.** The navigation tree stopped recursing at `navigation.sidebar.depth`, so pages below the displayed depth never entered the flattened prev/next list. The full tree is now built; `sidebar.depth` only limits what the sidebar renders (#68).
- **Accordion `<summary>` titles too heavy.** Titles rendered at weight 600, and an authored `**`/`<strong>` inside them resolved `bolder` to 900 on some engines. Accordion and `<details>` titles now render at normal weight and bold markers inside them no longer add weight (#66). The disclosure `▼` glyph is replaced by a chevron icon that rotates 90° when open.

## [2.9.0] - 2026-12-02

### Added

- **Learning content blocks.** New fenced blocks for study-oriented docs, available in `.md` and `.mdx` pages: ` ```flashcard ` renders a `[{front, back}]` JSON array as a single centered flip card — click or Enter/Space 3D-flips it, neighbouring cards peek at both edges as prev/next controls, and touch devices swipe through the deck with elastic drag and directional enter/exit animation; ` ```timeline ` renders `[{time, title, description}]` as a vertical timeline; ` ```tabs ` renders `[{label, content}]` as switchable panels whose content is full markdown; and ` ```cloze ` renders text carrying `{{cN::answer}}` deletion markers inside a bordered block with a Reveal all / Hide all toggle. Blocks with malformed JSON render an inline `.content-block-error` callout instead of breaking the page, matching the broken-quiz contract.
- **Inline cloze deletions and highlights.** `{{cN::answer}}` hides an answer behind an accent-bordered ghost box that reveals on click or Enter/Space, and `==text==` renders as a `<mark>` highlight. Both work in body text, headings, tables and inside JSON block fields on `.md` and `.mdx` pages. In `.mdx` the `cN` card id is required in body text — bare `{{answer}}` collides with MDX expressions.
- **`invalid-content-block` validator errors.** `--validate-md` schema-checks ` ```flashcard `, ` ```tabs ` and ` ```timeline ` fences the same way it checks ` ```quiz `, reporting malformed JSON and schema violations with the fence's line number, and flags a ` ```cloze ` fence that contains no `{{cN::answer}}` markers.
- **New MDX components for content blocks.** `<Flashcard>`, `<Cloze>` and `<Timeline>` take the block payload via a `source` prop, and `<Tabs source>` renders the JSON tabs form. Each can be disabled via `mdx.components` in settings; a disabled component's fence falls back to a plain code block.
- **Native `<details>`/`<summary>` render as styled accordions.** Collapsible sections written as raw HTML in `.md` and `.mdx` pages now get the accordion look: bordered card, secondary-background header and a rotating arrow, instead of the browser-default disclosure triangle, so `.md` pages no longer need MDX for collapsible content (#60).
- **Agent Skills docs section and skill updates.** New `05-agent-skills` section documents the skills shipped under `skills/`: what each generates and how to install or update them. `markdown-for-mdsvr` and `mdsvr-course-generator` now emit the learning content blocks where they aid memorization, and `mdsvr-to-epub` converts them plus task lists, `<details>` sections and `<Accordion>` titles to static EPUB markup.

### Changed

- **Tab control restyled as a segmented pill track.** `.tabs` / `<Tabs>` buttons sit inside a rounded track and the active tab is a raised pill; Arrow Left/Right, Home and End move between tabs per `role=tablist`. Panel content margins are normalized so the first/last block does not add uneven padding.
- **Plain blockquotes render as a neutral note.** Blockquotes without a `[!TYPE]` marker now render as a padded box on the secondary background with a left accent bar, matching callout layout without a title or colored scheme (#61).
- **Standalone images render as centered figures.** A paragraph containing only an image (optionally inside a link) becomes a centered `<figure>`; the image `title` renders as a muted `<figcaption>` below it. Inline images inside links, tables and text runs are unaffected (#62).

### Fixed

- **Task list items render as checkboxes.** `- [x]` / `- [ ]` items in `.md` pages render as disabled GFM checkboxes instead of literal `[x]` text, matching the `.mdx` output already produced by remark-gfm (#59).

## [2.8.3] - 2026-11-30

### Fixed

- **Re-release of 2.8.2.** The 2.8.2 tarball was published with stale build output and did not contain the fixes below; install `mdsvr@2.8.3` or newer instead.

## [2.8.2] - 2026-11-30

> Superseded by 2.8.3; the published tarball contained stale build output.

### Added

- **`dirListing` settings and README/index page file tables.** Directory pages built from a `README`/`index` file now append the directory file table below the rendered content by default. `dirListing.hideWhenReadme` restores the previous document-only rendering, `dirListing.enabled` disables the table entirely, and frontmatter `dirListing: true/false` overrides per page (#56).
- **All non-blocked files are listed and downloadable.** Static export now copies every non-hidden, non-blocked file (not only `extensions.serve` types), and the dev server serves files outside the serve allowlist as `application/octet-stream` attachments (#55).

### Changed

- **Raw file links in directory listings open in a new tab.** `.html` artifacts, downloads and other non-document files render `target="_blank" rel="noopener"` so the listing page keeps its site context (#55).

### Fixed

- **Static export: `.md` files listed as folders in auto-index pages.** Auto-index listings were built from the output directory where each page had already become a `name/index.html` folder, so `.md` entries rendered with a folder icon, trailing slash and no size. Listings now read the source directory, matching dev-server behavior (#55).
- **Binary/non-markdown files missing from listings and export.** Files like `.pptx` never appeared in auto-index listings and had no download path (#55).
- **Source `index.html` overwritten by auto-index pages.** A directory containing `index.html` but no README had its index file replaced by a generated listing page during export; it now marks the directory as having an index, matching dev-server behavior.

## [2.8.1] - 2026-11-28

### Fixed

- **Quiz blocks: inline math not rendered.** `$...$` expressions inside ` ```quiz ` questions, options, explanations and self-check answers displayed as raw source. The quiz inline renderer now loads the KaTeX plugin, matching body content on both `.md` and `.mdx` pages.
- **Static export: sidebar did not highlight the current page.** Exported pages passed the slash-less URL form to the sidebar, so only the parent folder was marked `active` while the current leaf item received no `active` or `has-active-child` classes.
- **Local images 404 on the dev server with relative paths.** The dev server only rebased relative links when `generate.cleanUrls` was on, so `../assets/x.png` resolved one level too deep under canonical trailing-slash page URLs. Relative links and asset paths are now rebased to canonical site-relative routes in both serve and export modes.
- **Validator rejected root-absolute asset paths.** `![img](/assets/x.png)` failed `--validate-md` with `absolute-path` even though the file exists and export already resolves it under the docs root. Root-absolute asset paths now validate against the docs root: existing targets pass, missing ones report `missing-asset`, and paths escaping the root report `outside-root`.
- **"On this page" TOC dropped headings containing inline markup.** TOC extraction required heading content with no inner tags, so headings containing math, code or emphasis were skipped — and every `.mdx` heading was missing because the autolink anchor adds a tag. The TOC also rendered empty when the page's shallowest heading was deeper than H1.
- **MDX: interactive components were dead markup.** `<Accordion>` and `<Tabs>` relied on React state, which never runs after `renderToStaticMarkup` — accordion content was never emitted and only the first tab panel existed in the HTML. Accordions now render native `<details>/<summary>`, and tabs render every panel with switching handled by a delegated click handler.
- **MDX: an unknown or failing component 500'd the page.** An unregistered JSX component threw during render, taking down the whole page (and aborting export). Pages now render an inline "MDX render error" callout instead, matching the broken-quiz contract.
- **MDX: code blocks, tables and callouts diverged from `.md`.** `.mdx` fenced blocks rendered bare `<pre><code>` without syntax highlighting or the copy/wrap/fullscreen toolbar, tables missed the scrollable wrapper, and `> [!NOTE]` callouts stayed plain blockquotes.
- **Link cards looked like ordinary links.** `<Card href>` anchors inherited the accent link color and underlined all card content on hover. Link cards now keep body text colors, never underline, and highlight the border and title on hover.
- **`<Tab>` component is now registered.** The documented `<Tab>` wrapper inside `<Tabs>` previously threw "Expected component `Tab` to be defined"; it now works as a panel marker.

## [2.8.0] - 2026-11-27

### Changed

- **Header and sidebar redesigned.** The header is now translucent with a backdrop blur and uses SVG icon buttons instead of `☰` and emoji glyphs. The site title renders as a monogram mark plus a two-tone `Name / Tagline` pair split on `|`, and search opens from a `⌘K` pill that shows the configured placeholder. The sidebar drops emoji folder icons for chevron-left disclosure rows with `aria-expanded`, animates expand and collapse, aligns nested items under a tree guide, and marks the active page with a soft accent pill while ancestor sections show accent text only. On mobile the sidebar becomes an overlay drawer with tap-outside dismissal, and all new motion honors `prefers-reduced-motion`.
- **Mermaid diagrams render server-side via Pele.** ` ```mermaid ` blocks and the MDX `<Mermaid>` component now compile to SVG at serve/export time using [Pele](https://pele.run), replacing the mermaid.js CDN bundle. Diagrams follow the site theme through CSS variables, so light/dark switching no longer requires a client re-render, and pages ship no client-side diagram library.
- **Hidden file patterns support glob-style `*`.** `files.extensions.hidden` patterns now match `*` in any position (e.g. `package*.json`), not only as a leading wildcard.

### Fixed

- **Static export missing `basePath` on content links.** Relative links and assets inside markdown pages rendered to site-relative routes like `/route/` without `generate.basePath`, breaking deployments under a subpath. Directory auto-index listings had the same gap.
- **Hidden files served from dot-directories.** The hidden-file check only inspected the basename, so files inside directories like `.github/` or `.hidden/` were still served. Every path segment is now checked, and `package*.json` is blocked by default.
- **Validator counted headings inside fenced code blocks.** A `# comment` inside a ` ```bash ` block was treated as an H1, producing false "multiple H1" and heading-hierarchy errors. The validator and the search index now skip fenced code regions.
- **OG image path collision with `basePath`-named directories.** OG helpers stripped the `basePath` prefix from a site-relative path that never contained it, so a docs directory sharing the basePath name could lose its first segment and share an OG image with another page.

## Earlier versions

See the [git history](https://github.com/satoshiman/mdsvr/commits/main) and [releases](https://github.com/satoshiman/mdsvr/releases) for changes before 2.8.0.

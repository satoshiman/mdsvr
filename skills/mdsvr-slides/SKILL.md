---
name: mdsvr-slides
description: >
  Convert an article, guide, report or any written content into a mdsvr
  ```slide presentation deck embedded in a Markdown page, or author a deck
  from scratch that strictly follows the mdsvr slide format. Use this skill
  whenever the user wants to turn written content into slides, embed a
  presentation in a docs page, or review/fix a slide block. Always trigger for:
  "chuyển bài viết thành slide", "viết slide", "làm slide", "tạo slide mdsvr",
  "convert article to slides", "make a slide deck", "embed a presentation",
  "```slide".
license: MIT
---

# mdsvr Slides

Turn written content into a ` ```slide ` fenced block that mdsvr renders as an
embedded interactive presentation, or author a deck from scratch. The deck lives
inside a normal `.md`/`.mdx` page and stays readable as plain Markdown.

## Core principles

1. **Format compliance first.** Every deck must pass `mdsvr --validate-md` with
   zero slide errors. Read `references/format-reference.md` before writing.
2. **Slides show, notes tell.** Compress prose into short phrases on the slide;
   move explanations, caveats and asides into `<!-- notes -->` speaker notes.
3. **One idea per slide.** The canvas is fixed (1280x720 or 1024x768). Split a
   dense slide into two instead of shrinking or scrolling.
4. **Layout follows content.** Pick the layout for the content type (table
   below). Never dump everything into `default`.
5. **A deck is a narrative, not a copy.** Converting an article means building a
   story arc, not chopping the text into chunks.

## Reference files (read when needed)

| File | Read when |
| ---- | --------- |
| `references/format-reference.md` | Before writing ANY deck. Full syntax contract: fence attributes, directives, slots, notes, nested fences, validator rules |
| `references/deck-patterns.md` | Step 2 and Step 3. Deck archetypes for article conversion, density budget, style rules, good/bad examples |

If the environment also has the `markdown-for-mdsvr` skill, its
`rules/slides.md` covers the same format contract; this skill's
`references/format-reference.md` plus `references/deck-patterns.md` are the
authoring layer on top.

## Step 0: Capture the request

Extract from the user's message what is already known:

- **Source**: path to the article file, or pasted content in the chat.
- **Output target**: a deck embedded in the existing article page, or a new
  standalone page holding the deck.
- **Deck size**: default 5-15 slides for one article; confirm if the user wants
  a different length.
- **Language**: follow the source content's language unless told otherwise.
- **Theme/footer/numbers**: ask only if the user has a preference in mind.

Default proposal when the user did not specify: a new page `NN-slides.md` next
to the article, containing frontmatter, one intro line, and the deck. Embedding
the deck inside the article page works too when the deck summarizes it. Do NOT
ask about anything already stated.

## Step 1: Read the source and the format contract

1. Read the source article fully. Note its structure: title, sections (H2s),
   the key point of each section, code blocks, diagrams, quotes.
2. Read `references/format-reference.md`. Re-check the nested-fence rule if the
   deck will contain code blocks.

## Step 2: Plan the deck outline

Produce a slide-by-slide outline before writing:

| # | Layout | Title | Purpose | Notes carry |
|---|--------|-------|---------|-------------|
| 1 | cover | Article title | Hook, subtitle | Opening remarks |
| 2 | default | The problem | Why this matters | Context from intro |
| ... | ... | ... | ... | ... |

Rules for the outline:

- One slide per distinct idea, usually one per article section.
- `cover` first; `section` dividers every 5+ slides in long decks; end with a
  `center` or `default` takeaway slide.
- Map content to layouts: text + code -> `two-cols`, diagram + explanation ->
  `image-right`, three parallel items -> `three-cols`, pull quote -> `quote`,
  big diagram -> `media` (with a title) or `full` (thin padding, near full-bleed).
- Detail that does not fit on the slide goes to speaker notes, not to a denser
  slide.

Show the outline, then continue immediately unless the user asked to review it
first. See `references/deck-patterns.md` for archetypes.

## Step 3: Write the deck

Apply the compact format contract below plus the style rules in
`references/deck-patterns.md`. Write final content only.

### Format contract (compact)

- Deck = ` ```slide ` fence; slides separated by lines containing only `---`.
- Always a **blank line before `---`** (a separator touching text looks like a
  setext heading; validator warning).
- Fence attributes: `id="slug"` (`^[a-z0-9-]+$`, needed for `#id-N` deep links),
  `title`, `footer`, `theme` (`auto`, `academic`, `dark`, `editorial`,
  `corporate`, `developer`), `ratio` (`16:9`, `4:3`), `layout`, `transition`
  (`none`, `fade`, `slide`, `zoom`), `numbers` (`true`/`false`), `valign`
  (`top`/`center`/`bottom`), `fit` (`true`/`false`).
- `<!-- slide layout=X transition=Y split=Z numbers=B valign=V fit=F -->`
  overrides one slide and MUST be its first non-empty line. `theme`/`ratio`
  here are ignored.
- `<!-- slot name -->` splits regions; content before the first marker is the
  `default` slot. Valid slots: `two-cols` -> `left`, `right` (`split` = `1:1`,
  `2:1`, `1:2`); `three-cols` -> `left`, `middle`, `right`; `image-left` /
  `image-right` -> `body`, `media` (`default` is the header band on top);
  `media` -> `media`; other layouts use only `default`.
- `<!-- notes -->` starts speaker notes; everything after it belongs to notes.
- Code inside a slide: use `~~~` for the inner block, or make the slide fence
  longer (` ```` ````). A bare ` ``` ` close line ends the deck early.

### Content rules of thumb

- Bullet lines: max ~6-8 per slide, each under ~12 words.
- Code blocks: max ~15 lines; prefer `two-cols` with explanation in `left`.
- Tables: max ~5 columns and ~6 rows; wider material belongs in the article.
- Titles are assertions, not labels ("X cuts latency in half", not "Latency").
- Write speaker notes for every content slide; press `S` for presenter view.

## Step 4: Validate and deliver

1. Run the validator over the docs folder: `mdsvr <docs-dir> --validate-md` (in
   the mdsvr repo: `npm run start -- <docs-dir> --validate-md`). Errors must be
   zero; warnings should be zero or justified.
2. If available, serve the folder and check the deck renders, transitions work
   and no slide overflows the canvas.
3. Reply with: file path(s) written, slide count, deck id (deep-link base),
   validation result, and how to serve (`npx mdsvr <docs-dir>`).

## Quick reference: most common mistakes

```
BAD:  text line directly above ---          GOOD: blank line before ---
BAD:  ```js inside ```slide fence           GOOD: ~~~js, or ```` outer fence
BAD:  <!-- slide theme=dark -->             GOOD: theme=dark on the fence line
BAD:  paragraph pasted into a slide         GOOD: phrases on slide + notes
BAD:  long list crammed in one slide        GOOD: split into two slides
BAD:  <!-- slide ... --> mid-slide          GOOD: directive on first line only
```

## When NOT to use a deck

Slides are a presentation surface, not a reference format. Keep the source as a
docs page when the content is: API/reference tables, wide data tables, long code
listings, or text the reader must study line by line. In those cases the right
output is a docs page, optionally with a short summary deck at the top.

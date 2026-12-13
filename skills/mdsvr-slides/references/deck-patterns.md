# Deck Patterns: Article to Slides

How to turn written content into a deck that fits mdsvr's fixed canvas and
reads like a presentation, not a chopped-up article.

## 1. The conversion mindset

An article persuades with paragraphs; a deck persuades with a sequence of
claims. Conversion is a **rewrite for a different medium**, not a split.

- Extract the narrative: problem -> insight -> supporting points -> conclusion.
- Each slide makes ONE claim. Its title states the claim as an assertion.
- Bullets carry the evidence. Everything that needs full sentences moves to
  `<!-- notes -->`.
- Sections of the article become slides; sub-sections usually become bullets
  or get cut.

## 2. Density budget (fixed canvas)

Slides lay out on a 1280x720 canvas (`4:3` gives 1024x768). Overflow scrolls
and marks `data-overflow`; treat it as a bug.

| Element | Budget per slide |
| ------- | ---------------- |
| Bullet lines | 6-8 max, each under ~12 words |
| Paragraph text | ~40 words max before it must move to notes |
| Code block | ~15 lines, prefer `two-cols` with explanation beside it |
| Table | ~5 columns, ~6 rows; wider tables stay in the article |
| Mermaid | 1 diagram; ~8-10 nodes before it needs `media` or `full` layout |
| Heading | 3-7 words; assertion form |

When a slide exceeds budget: split it in two, move detail to notes, or drop
it back to the article. Never shrink the message to fit.

## 3. Deck archetypes

### 3.1 Explainer / concept article

```
cover        -> title + one-line promise
default      -> the problem / why it matters
default/x2   -> key idea, one slide each
image-right  -> how it works (text left, diagram right)
two-cols     -> example: explanation | code
center       -> the takeaway
default      -> where to read more / next steps
```

### 3.2 Tutorial / how-to article

```
cover        -> what we will build + outcome
default      -> prerequisites (short list)
section      -> "Step by step" (only in long decks)
two-cols xN  -> one slide per step: instruction left | code right
image-right  -> architecture/result diagram
default      -> common pitfalls (from the article's troubleshooting)
center       -> recap: the 3 things to remember
```

### 3.3 Release notes / changelog

```
cover        -> version + headline feature
three-cols   -> top 3 highlights, one per column
default xN   -> per feature: what + why
two-cols     -> migration: before | after
default      -> links: changelog, docs, upgrade command
```

### 3.4 Comparison / decision article

```
cover        -> the question being decided
default      -> evaluation criteria (3-5 bullets)
two-cols xN  -> option A | option B per criterion
full         -> decision matrix table (only if it fits the budget)
center       -> the recommendation + when it does not apply
```

### 3.5 Report / findings

```
cover        -> report title + date
default      -> summary: 3 numbers that matter
image-right  -> chart/diagram + reading
default xN   -> finding, evidence, implication (repeat)
center       -> recommendation
default      -> appendix pointer to the full article
```

## 4. Style rules

**Slide titles**: assertions beat labels.

```
BAD:  ## Performance
GOOD: ## Caching cut p95 latency by 40%
```

**Bullets**: fragments, not sentences. Parallel grammar across a list.

```
BAD:  - The system works by first reading the configuration file and then
        it applies all of the settings that were found there.
GOOD: - Reads config once, applies on boot
```

**Speaker notes** carry the prose the slide dropped. Write them for every
content slide: they power `S` (presenter view) and `N` (notes panel).

```markdown
- Reads config once, applies on boot

<!-- notes -->

The loader is intentionally single-pass: it reads mdsvr.json at startup,
validates it, and never re-reads. Mention the hot-reload roadmap item here.
```

**Numbers and transitions**: `numbers=true` for decks the audience navigates
during Q&A (go-to via `G` or clicking the number). `transition=fade` for formal
decks, `slide` (default) for general use, `zoom` sparingly for emphasis,
`none` for rapid step-through demos.

**Theme**: leave `theme` unset (or `auto`) unless the user asked; `auto`
follows the site's light/dark mode. Pick `academic` for formal/print,
`developer` or `dark` for tech talks, `editorial` for warm/prose decks,
`corporate` for business decks.

## 5. Good vs bad

### 5.1 Pasted paragraph

BAD:
````markdown
```slide
## Caching

Caching improves performance by storing previously computed results so
that subsequent requests can be served faster without recomputing them.
There are many caching strategies including LRU, LFU, and TTL-based
eviction, and choosing between them depends on the workload...
```
````

GOOD:
````markdown
```slide
## Caching: reuse results, skip recompute

- Hit: serve stored result
- Miss: compute once, store, serve
- Strategy = workload: LRU, LFU, TTL

<!-- notes -->

Walk through a hit/miss example. Mention that the article's eviction
strategy section has the full comparison table.
```
````

### 5.2 Setext-looking separator

BAD:
```markdown
Some text on the last line
---
```

GOOD:
```markdown
Some text on the last line

---
```

### 5.3 Nested fence closes the deck early

BAD:
````markdown
```slide
## Code

```js
const x = 1;
```

## This became page text, not a slide
```
````

GOOD (longer outer fence or `~~~` inside):
`````markdown
````slide
## Code

```js
const x = 1;
```

## Still a slide
````
`````

### 5.4 Deck-level attributes in a slide directive

BAD:
```markdown
<!-- slide layout=cover theme=dark ratio=4:3 -->
```

GOOD:
````markdown
```slide theme=dark ratio=4:3
<!-- slide layout=cover -->
```
````

### 5.5 Everything in `default`

BAD: text paragraph under a heading, a code block below it, all in one column.

GOOD: `two-cols` with `<!-- slot left -->` for the explanation and
`<!-- slot right -->` for the code; or `image-right` for text + diagram.

### 5.6 Misplaced directive and slot errors

BAD:
```markdown
## Title

Some content first

<!-- slide layout=two-cols -->
```

GOOD: the directive is the first non-empty line of the slide, before the
heading. Slot markers go before notes; a `<!-- slot -->` after `<!-- notes -->`
is swallowed by the notes.

## 6. Delivery checklist

- [ ] Blank line before every `---`
- [ ] Directive on first line of the slide it configures
- [ ] No bare ` ``` ` inside a ` ```slide ` fence (use `~~~` or longer outer)
- [ ] No `theme`/`ratio` in directives
- [ ] `id` set, lowercase kebab, for deep links
- [ ] Every slide within the density budget
- [ ] Speaker notes on content slides
- [ ] `mdsvr <dir> --validate-md` -> 0 errors, 0 unexplained warnings
- [ ] Slide count justified: roughly 1 per article section, 5-15 total

# ` ```slide ` Format Reference

Complete syntax contract for mdsvr slide decks (since v2.10.0). Everything here
is validated by `mdsvr --validate-md`; the renderer and the validator share one
parser, so anything that passes this file renders correctly.

A deck works identically in `.md` and `.mdx` files. In `.mdx`, slot content is
Markdown only: JSX inside a ` ```slide ` fence is not evaluated.

## 1. Anatomy

````markdown
```slide id="intro" title="Onboarding" footer="Acme Corp" theme=academic ratio=16:9 transition=slide numbers=true
<!-- slide layout=cover -->

# Deck Title

Subtitle or tagline

---

## Slide title

- Point one
- Point two

<!-- notes -->

Speaker notes: rendered for the presenter only.
```
````

- Slides are separated by lines containing only `---` (surrounding whitespace
  allowed).
- Always leave a **blank line before each `---`**. A separator directly after a
  text line looks like a setext H2 and gets a validator warning. `--autofix`
  inserts the blank line for you.
- Leading/trailing `---` separators and empty slides are dropped (warning).
- `---` inside a nested code fence does NOT split slides.

## 2. Fence attributes

Attributes go on the fence info string as `name=value`. Quote values containing
spaces (`title="My Deck"`). Bare values are fine (`theme=dark`).

| Attribute    | Values                                                          | Default                    |
| ------------ | --------------------------------------------------------------- | -------------------------- |
| `id`         | `^[a-z0-9-]+$`, deep-link anchor + presenter channel            | `slides-N`                 |
| `title`      | Accessible deck name                                            | First H1, else "Presentation" |
| `footer`     | Text pinned bottom-left on every slide                          | None                       |
| `theme`      | `auto`, `academic`, `dark`, `editorial`, `corporate`, `developer` | Site setting          |
| `ratio`      | `16:9` (1280x720), `4:3` (1024x768)                             | Site setting               |
| `layout`     | Any layout name; becomes the deck default                       | Site setting               |
| `transition` | `none`, `fade`, `slide`, `zoom`                                 | Site setting               |
| `numbers`    | `true`, `false`, per-slide number badge                         | `false`                    |
| `valign`     | `top`, `center`, `bottom`, vertical anchor for underfilled slides | Per layout               |
| `fit`        | `true`, `false`, shrink slide text until content fits           | `false`                    |

Give every deck a meaningful `id`: slides are deep-linkable as `#<id>-<n>`
(`#intro-3` opens slide 3), and the id keys the presenter-view sync channel.

## 3. Slide directives

`<!-- slide ... -->` on the **first non-empty line** of a slide overrides deck
defaults for that slide only:

```markdown
<!-- slide layout=two-cols split=2:1 transition=fade numbers=false -->
```

- Allowed keys: `layout`, `transition`, `split`, `numbers`, `valign`, `fit`.
- `theme` and `ratio` in a directive are ignored (warning). They are deck-level;
  set them on the fence line.
- A directive anywhere else in the slide is an ordinary HTML comment and does
  nothing (warning).

## 4. Slots

`<!-- slot name -->` markers split a slide's content into named regions.
Content before the first marker lands in `default`.

| Layout        | Slots                                | `split` support        |
| ------------- | ------------------------------------ | ---------------------- |
| `default`     | `default`                            | -                      |
| `cover`       | `default`                            | -                      |
| `section`     | `default`                            | -                      |
| `center`      | `default`                            | -                      |
| `two-cols`    | `default`, `left`, `right`           | `1:1`, `2:1`, `1:2`    |
| `three-cols`  | `default`, `left`, `middle`, `right` | -                      |
| `image-left`  | `default`, `body`, `media`           | -                      |
| `image-right` | `default`, `body`, `media`           | -                      |
| `media`       | `default`, `media`                   | -                      |
| `quote`       | `default`                            | -                      |
| `full`        | `default`                            | -                      |

- Unknown slot name: content merges into `default` (warning).
- Duplicated slot: contents merge in order (warning).
- `split` outside `two-cols`: ignored (warning).
- In `image-left`/`image-right`, `default` is a header band spanning the slide
  top: put the heading there and the column's text in `body`. In `media`,
  `default` is the title band and `media` fills the rest of the slide.

## 5. Speaker notes

`<!-- notes -->` opens the notes region; everything after it to the end of the
slide is notes, written in Markdown.

- Dynamic serving: notes ship in the HTML (`S` = presenter view, `N` or the toolbar notes
  button = inline notes panel below the slide).
- Static export: default `slides.notes: "auto"` strips notes from exported
  HTML, `llms-full.txt` and the search index. `"include"` keeps them
  everywhere, `"strip"` always drops them.
- Notes are not secret: they stay in the Markdown source and are in the page
  HTML when served dynamically.
- A `<!-- slot -->` marker after `<!-- notes -->` becomes part of the notes
  (warning).

## 6. Layouts and when to use them

| Layout        | Renders as                    | Use for                                        |
| ------------- | ----------------------------- | ---------------------------------------------- |
| `cover`       | Centered, enlarged title      | First slide only                               |
| `section`     | Centered, large heading       | Chapter break in decks of ~8+ slides           |
| `default`     | Single column                 | Standard bullet/text slide                     |
| `center`      | Vertically centered           | Single statement, key takeaway, closing        |
| `two-cols`    | Two columns                   | Text + code, text + list, comparison pairs     |
| `three-cols`  | Three columns                 | Three parallel items, options, short steps     |
| `image-left`  | Header + media left, text right | Diagram/image + explanation                  |
| `image-right` | Header + text left, media right | Explanation + diagram/image                  |
| `media`       | Title band, media fills rest  | Mermaid diagram or image as the slide's focus  |
| `quote`       | Styled blockquote             | Pull quote, citation, key line                 |
| `full`        | Thin padding, near full-bleed | Big Mermaid diagram, wide table, hero image    |

## 7. What works inside slides

Each slot renders like a normal page fragment: headings, lists, links, bold /
italic, `==highlight==`, images, tables, blockquotes, callouts, task lists,
code with syntax highlighting, Mermaid diagrams, and LaTeX math (`$...$`,
`$$...$$`, `~~~math`). Nested toolbars (code copy, Mermaid zoom, table
fullscreen) are hidden inside slides so they never cover content; code blocks
wrap long lines.

Not available inside slides: JSX (`.mdx` slots are Markdown only), slide fences
nested inside slides, per-slide `class`/`style` attributes, custom URLs or
backgrounds.

## 8. Nested code fences (the #1 pitfall)

A slide fence closes on a **bare** fence line, so a ` ```js ` block inside a
` ```slide ` fence ends the deck early. Fix either way:

`````markdown
````slide
## Code slide

```js
console.log("safe: outer fence is longer");
```
````
`````

or keep the outer fence at three ticks and use `~~~` inside:

````markdown
```slide
## Code slide

~~~js
console.log("safe: tilde fence inside");
~~~
```
````

The validator detects an early-closed fence and `--autofix` lengthens it when
the real close line is unambiguous.

## 9. Validation contract

`mdsvr <dir> --validate-md` reports slide issues as `invalid-slides`:

| Severity | Rule |
| -------- | ---- |
| Error    | Nested fence never closes (slide fence closed early) |
| Error    | Invalid value for `theme`, `ratio`, `layout`, `transition`, `split`, `numbers`, `valign`, `fit` |
| Error    | Invalid `id` (must match `^[a-z0-9-]+$`) |
| Warning  | Unparseable or unknown attribute |
| Warning  | `theme`/`ratio` inside a slide directive |
| Warning  | `---` directly after a text line (setext lookalike) |
| Warning  | Empty slide between separators |
| Warning  | Slide directive not on the first line |
| Warning  | Slot marker after `<!-- notes -->` |
| Warning  | Unknown or duplicated slot; `split` outside `two-cols` |

Only errors fail the run. `--autofix` safely repairs two cases: inserts the
missing blank line before a setext-looking separator, and lengthens an
early-closed slide fence.

## 10. Canvas, overflow and rendering

- Slides lay out on a fixed canvas (1280x720 for `16:9`, 1024x768 for `4:3`)
  and scale uniformly to fit; text shrinks on narrow screens.
- Overflow is never silently clipped: the slide scrolls and is marked
  `data-overflow` in dynamic mode. Treat overflow as an authoring bug: split
  the slide, or set `fit` to shrink text stepwise down to 60% until it fits.
- `valign` anchors underfilled slides vertically (`top`/`center`/`bottom`).
  Defaults: `center` for `default`, `cover`, `section`, `center`, `quote`,
  `two-cols`, `three-cols`, `image-left` and `image-right`; `top` for `media`
  and `full`. A `default` slide that opens with a `#`/`##` heading and the
  header band of column layouts stay pinned to the top; only the content below
  is centered, and each column centers on its own (set `valign=top` when column
  starts must line up). Overflowing content keeps start anchoring, so `valign`
  only matters when a slide has room to spare.
- Every slide heading (`h1`-`h5`) uses the theme accent color; `h6` is muted.
- Media fit: a paragraph holding only an image, or a Mermaid diagram, flexes
  into leftover slot space and letterboxes inside it (`object-fit: contain`).
  Wide diagrams scale up instead of hugging the top; tall images in `full` or
  `media` shrink to fit instead of scrolling.
- `auto` theme follows the site's effective light/dark mode (palette only,
  fonts stay sans). Named themes keep a fixed palette independent of site mode.
- Mermaid and syntax highlighting follow the slide theme, not the site theme:
  light slides use the light code palette, `dark`/`developer` the dark one,
  `auto` swaps with the site.
- Headings inside slides get prefixed anchor ids and are excluded from the page
  TOC.
- Keyboard: arrows/Space navigate, `G` go-to, `O` overview grid, `F`
  fullscreen, `L` laser pointer, `S` presenter view, `N` notes panel, `?`
  cheat sheet. Swipe works on touch.

## 11. Site-wide defaults

`_mdsvr/settings.json` can set deck defaults:

```json
{
  "slides": {
    "enabled": true,
    "theme": "auto",
    "ratio": "16:9",
    "layout": "default",
    "transition": "slide",
    "fit": false,
    "notes": "auto"
  }
}
```

Precedence per value: slide directive > fence attribute > `slides` setting >
built-in default. `"enabled": false` renders ` ```slide ` fences as normal code
blocks.

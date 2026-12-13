---
title: Slides
description: Embed interactive presentations in any page with the ```slide content block
---

# Markdown Slides

mdsvr renders ` ```slide ` fenced blocks as interactive presentations embedded in the page. Slides are separated by `---` lines; layouts, transitions and speaker notes are declared with HTML comments, so the same source stays readable as plain Markdown on GitHub.

## Live Demo

Everything below is a real deck — use the arrow buttons, arrow keys, or swipe to navigate. Press `F` for fullscreen, `N` to toggle the notes panel, `S` to open the presenter view.

```slide id="demo" title="Demo Deck" footer="mdsvr slides" numbers=true
<!-- slide layout=cover -->

# Markdown Slides

Presentations inside your docs

---

# Features

- Ten layouts, five themes
- Keyboard, swipe and fullscreen
- Speaker notes and presenter view

<!-- notes -->

Mention that slides work in both .md and .mdx, and that this very page
is a normal docs page.

---

<!-- slide layout=two-cols split=2:1 -->

## Two columns

<!-- slot left -->

The `default` slot holds content above the first `slot` marker.

<!-- slot right -->

~~~js
deck.goTo(2);
~~~

---

<!-- slide layout=center -->

> Decks scale to fit — content is laid out on a fixed 1280x720 canvas.

<!-- notes -->

End the demo here.
```

## Quick Example

A deck is a ` ```slide ` fence whose slides are separated by `---` lines:

````markdown
```slide theme=dark
# Hello

First slide.

---

## Second slide

- Bullets
- Code, images, Mermaid, math all work

<!-- notes -->

Only the presenter sees this.
```
````

Keep a blank line before each `---`. A separator that directly follows a text line looks like a setext heading and gets a validator warning.

## Fence Attributes

Attributes go on the fence info string as `name=value` (quote values containing spaces):

````markdown
```slide id="intro" title="Onboarding" footer="Acme Corp" theme=editorial ratio=4:3 layout=cover transition=fade numbers=true
````

| Attribute    | Values                                                            | Default          |
| ------------ | ----------------------------------------------------------------- | ---------------- |
| `id`         | `a-z0-9-` — deep-link anchor, presenter channel                   | `slides-N`       |
| `title`      | Accessible deck name                                              | First H1 or "Presentation" |
| `footer`     | Text pinned at the bottom-left of every slide                     | None             |
| `theme`      | `academic`, `dark`, `editorial`, `corporate`, `developer`         | Site setting     |
| `ratio`      | `16:9` (1280x720), `4:3` (1024x768)                               | Site setting     |
| `layout`     | Default layout for all slides                                     | Site setting     |
| `transition` | `none`, `fade`, `slide`, `zoom`                                   | Site setting     |
| `numbers`    | `true`, `false` — per-slide number badge                          | `false`          |

## Slide Directives

A `<!-- slide ... -->` comment on the **first line** of a slide overrides the deck defaults for that slide. Only `layout`, `transition`, `split` and `numbers` are allowed — `theme` and `ratio` are deck-level and are ignored with a warning.

````markdown
<!-- slide layout=two-cols split=2:1 transition=none -->
````

A directive anywhere else in a slide is an ordinary HTML comment — the validator warns it does nothing.

## Slots

`<!-- slot name -->` markers split a slide's content into named regions. Content before the first marker lands in the `default` slot.

| Layout        | Slots                        | Notes                              |
| ------------- | ---------------------------- | ---------------------------------- |
| `default`     | `default`                    | Single column                      |
| `cover`       | `default`                    | Centered, large title              |
| `section`     | `default`                    | Centered, accent heading           |
| `center`      | `default`                    | Vertically centered                |
| `two-cols`    | `default`, `left`, `right`   | `split`: `1:1`, `2:1`, `1:2`       |
| `three-cols`  | `default`, `left`, `middle`, `right` |                            |
| `image-left`  | `default`, `media`           | Media slot on the left             |
| `image-right` | `default`, `media`           | Media slot on the right            |
| `quote`       | `default`                    | Styled blockquote                  |
| `full`        | `default`                    | No padding, edge-to-edge           |

An unknown or duplicated slot merges into `default` with a warning. `split` only applies to `two-cols`.

## Speaker Notes

Everything after `<!-- notes -->` to the end of the slide becomes speaker notes:

- **Dynamic serving**: notes are emitted in the HTML (`S` opens the presenter view, `N` toggles an inline notes panel).
- **Static export**: the default `slides.notes: "auto"` policy strips notes from exported HTML, `llms-full.txt` and the search index. Set `"include"` to keep them everywhere, `"strip"` to always drop them.

Notes are not a secret channel — `auto` only removes them from static artifacts, they remain in the Markdown source.

## Navigation

| Key                        | Action                              |
| -------------------------- | ----------------------------------- |
| `→` `↓` `Space` `PageDown` | Next slide                          |
| `←` `↑` `Shift+Space` `PageUp` | Previous slide                  |
| `Home` / `End`             | First / last slide                  |
| `F`                        | Toggle fullscreen                   |
| `S`                        | Open presenter view (needs notes)   |
| `N`                        | Toggle inline notes panel           |
| `Escape`                   | Exit fullscreen                     |

Swiping left/right also navigates. The toolbar offers previous/next buttons, a slide counter, a progress bar, **list view** (all slides stacked, the no-JS fallback), presenter view and fullscreen.

### Deep Links

Slides are addressable as `#<deck-id>-<n>` — for example `#intro-3` opens slide 3 of deck `intro`. Navigating updates the hash with `replaceState`, so copied links point at the current slide.

### Presenter View

`S` opens the same page in a new window at `?presenter=<deck-id>`: the site chrome is hidden, and a presenter bar shows the next slide, speaker notes, a clock, an elapsed timer and the counter. Both windows stay in sync through a `BroadcastChannel` — navigate in either one. When popups are blocked or `BroadcastChannel` is unavailable, mdsvr falls back to the inline notes panel (`N`).

### Print and No-JS

Without JavaScript the deck renders as a stacked list of slides with CSS numbering. Printing (or PDF export) puts each slide on its own landscape page; controls and notes are excluded.

### Reduced Motion

`prefers-reduced-motion` disables transition animations automatically.

## Themes

Five built-in themes — `academic` (light, serif headings), `dark`, `editorial` (warm paper), `corporate` (blue accent), `developer` (dark, monospace). Slide colors come from `--slide-*` CSS variables and are independent of the site's light/dark mode; Mermaid diagrams inside a deck follow the slide theme.

## Nested Code Fences

A slide fence closes on a bare fence line, so ```` ```js ```` blocks inside a slide would close a ```` ```slide ```` fence early. Use a longer outer fence (` ```` ` or more) or `~~~` for the slide block:

`````markdown
````slide
```js
const x = 1;
```
````
`````

The validator detects an early-closed slide fence and suggests this fix.

## Validation

`--validate-md` checks every ` ```slide ` fence with the same parser the renderer uses:

| Severity | Rule                                                             |
| -------- | ---------------------------------------------------------------- |
| Error    | Nested fence never closes (slide fence closed early)             |
| Error    | Invalid attribute value (`theme`, `ratio`, `layout`, `transition`, `split`, `numbers`) |
| Error    | Invalid `id` (must match `^[a-z0-9-]+$`)                         |
| Warning  | Unparseable or unknown attribute                                  |
| Warning  | `theme`/`ratio` in a slide directive                              |
| Warning  | `---` directly after a text line (setext lookalike)               |
| Warning  | Empty slide between separators                                   |
| Warning  | Slide directive not on the first line                             |
| Warning  | Slot marker after `<!-- notes -->`                                |
| Warning  | Unknown or duplicated slot, `split` outside `two-cols`            |

Only errors fail `--validate-md`; warnings are reported but keep exit code 0. `mdsvr --validate-md --autofix` safely fixes two cases: inserts the blank line before a setext-looking separator, and lengthens the slide fence past the nested one when the real close line is unambiguous.

## In MDX

The same ` ```slide ` fence works in `.mdx` files — it compiles to the built-in `<Slides>` component. Slots render Markdown only; JSX inside a slide fence is not evaluated. Disable it per-site:

```json
{
  "mdx": {
    "components": { "Slides": false }
  }
}
```

The fence then renders as a normal code block.

## Configuration

Site-wide defaults live in `_mdsvr/settings.json`:

```json
{
  "slides": {
    "enabled": true,
    "theme": "academic",
    "ratio": "16:9",
    "layout": "default",
    "transition": "slide",
    "notes": "auto"
  }
}
```

Per-value precedence: slide directive → fence attribute → `slides` setting → built-in default. See [Slides settings](../02-settings/#slides).

## Notes & Limitations

- Slides are laid out on a fixed canvas and scaled down — text can get small on narrow screens. The **list view** button stacks every slide with the same scaled canvas; it is also the no-JS fallback.
- A deck inside an interactive component (quiz, tabs) still works, but the component's keyboard handling takes precedence while focused.
- Speaker notes are stripped from `llms-full.txt` and the search index regardless of policy.

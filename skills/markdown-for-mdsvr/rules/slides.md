# Slides

Since 2.10.0, ` ```slide ` fenced blocks embed an interactive presentation in a
page. Works in `.md` and `.mdx` with identical syntax; in `.mdx` slot content is
Markdown only (no JSX).

## Structure

Slides are separated by `---` lines. Always leave a **blank line before each
`---`** — a separator directly after a text line looks like a setext heading
and triggers a validator warning.

````markdown
```slide id="intro" title="Intro" footer="Acme" theme=academic ratio=16:9 numbers=true
<!-- slide layout=cover -->

# Deck Title

Subtitle line

---

## Agenda

- Point one
- Point two

<!-- notes -->

Speaker notes: only presenters see this.
```
````

## Fence attributes

`id` (`^[a-z0-9-]+$`), `title`, `footer`, `theme` (`academic`, `dark`,
`editorial`, `corporate`, `developer`), `ratio` (`16:9`, `4:3`), `layout`,
`transition` (`none`, `fade`, `slide`, `zoom`), `numbers` (`true`/`false`).
Quote values containing spaces: `title="My Deck"`.

## Directives, slots, notes

- `<!-- slide layout=X transition=Y split=Z numbers=B -->` on the **first line**
  of a slide overrides that slide. `theme`/`ratio` here are ignored (warning).
- `<!-- slot name -->` splits content into regions; content before the first
  marker goes to `default`. Valid slots per layout: `two-cols` -> `default`,
  `left`, `right` (with `split` = `1:1`/`2:1`/`1:2`); `three-cols` -> `default`,
  `left`, `middle`, `right`; `image-left`/`image-right` -> `default`, `media`;
  all other layouts use only `default`.
- `<!-- notes -->` — everything after it (to end of slide) is speaker notes.
  `auto` policy (default) strips notes from static export, `llms-full.txt` and
  the search index.

## Layouts

`default`, `cover` (centered big title), `section` (accent heading), `center`,
`two-cols`, `three-cols`, `image-left`, `image-right`, `quote`, `full`
(no padding).

## Nested code fences — IMPORTANT

A slide fence closes on a **bare** fence line. ```` ```lang ```` blocks inside
a slide are fine to open, but their bare ```` ``` ```` close ends the slide
fence early. Use a longer outer fence or `~~~` inside the slide:

`````markdown
````slide
## Code slide

```js
console.log("safe inside a 4-tick slide fence");
```
````
`````

## Validation

`--validate-md` reports `invalid-slides`: errors for bad values/ids and
early-closed fences; warnings for unknown attributes, setext-looking `---`,
empty slides, misplaced directives, unknown/duplicate slots and `split`
outside `two-cols`. `--autofix` inserts the missing blank line and lengthens
early-closed fences.

# Learning Content Blocks

Since 2.9.0, mdsvr renders study-oriented fenced blocks and inline marks. All of
them work in `.md` and `.mdx` files with the same syntax. JSON fences are
schema-checked by `--validate-md`, so a malformed block fails validation before
publish; at render time a malformed block becomes an inline error callout instead
of breaking the page.

## ```flashcard — flip-card deck

Contains a JSON array of `{front, back}` cards. Renders a single centered card
(credit-card ratio); clicking the card 3D-flips it, the slivers of neighbouring
cards on either side act as prev/next buttons, and touch devices can swipe
through the deck.

````markdown
```flashcard
[
  {"front": "What is a closure?", "back": "A function that captures variables from its defining scope."},
  {"front": "What is hoisting?", "back": "Declarations are moved to the top of their scope before execution."}
]
```
````

- `front` and `back` are required strings; inline markdown works inside them
  (`` `code` ``, `**bold**`, `*italic*`, links, `{{cN::}}`, `==mark==`).
- Array must be non-empty. Two+ cards is the sweet spot; a one-card deck shows
  no prev/next controls.

## {{cN::answer}} — inline cloze deletion

Hides an answer behind a bordered ghost box that reveals on click or
Enter/Space (Anki-style).

```markdown
The capital of France is {{c1::Paris}} and the capital of Japan is {{c2::Tokyo}}.
```

- `cN` is the card id (`c1`, `c2`, ...). Reuse an id to link markers.
- `.md` also accepts `{{answer}}` without an id. In `.mdx` **the `cN` id is
  required** — bare `{{answer}}` collides with MDX expression syntax.

## ```cloze — cloze paragraph block

Wraps a markdown passage that contains `{{cN::answer}}` markers in a bordered
block with a "Reveal all / Hide all" toggle.

````markdown
```cloze
The capital of France is {{c1::Paris}}. The capital of Japan is {{c2::Tokyo}}.
```
````

## ==text== — highlight

Renders as a `<mark>` highlight (lime, dark-mode aware). Works inline anywhere,
including inside JSON block fields.

```markdown
The ==DOM== is a tree of nodes.
```

## ```timeline — vertical timeline

Contains a JSON array of `{time, title, description}` entries rendered as a
vertical timeline. `description` is optional; `title` and `description` accept
inline markdown.

````markdown
```timeline
[
  {"time": "1995", "title": "JavaScript is born", "description": "Created at Netscape in 10 days."},
  {"time": "2009", "title": "Node.js", "description": "JS moves to the server."}
]
```
````

## ```tabs — tabbed panels

Contains a JSON array of `{label, content}` tabs. `content` is full markdown —
lists, code fences, callouts all render inside the panel.

````markdown
```tabs
[
  {"label": "npm", "content": "```bash\nnpm install mdsvr\n```"},
  {"label": "npx", "content": "Run `npx mdsvr ./docs` without installing."}
]
```
````

## Task lists

GFM task lists render as disabled checkboxes in `.md` (post-processed) and
`.mdx` (via remark-gfm):

```markdown
- [x] Completed task
- [ ] Incomplete task
```

## Authoring rules

1. **JSON fences are strict JSON** — double-quoted keys, no comments, no
   trailing commas. Write multi-line markdown inside `content`/`back`/`description`
   with `\n` escapes.
2. **Inline markdown works** in every text field; raw HTML is stripped.
3. **Match the block to the goal** — flashcard for front/back drilling, cloze
   for fill-in-the-blank reading, timeline for chronology, tabs for variants of
   the same instructions. Do not use tabs as a generic section container.
4. **Answers live in the page source.** Like ` ```quiz `, these are self-study
   aids (honor system), not secure assessment.
5. **Search:** fenced-block JSON is stripped from the search index — card
   fronts/answers are not searchable.

## Common mistakes

| ❌ Wrong | ✅ Correct | Why |
| -------- | ----------- | --- |
| `{{Paris}}` in `.mdx` | `{{c1::Paris}}` | bare `{{...}}` is an MDX expression and fails to compile |
| `==text ==` (space before closer) | `==text==` | markers are literal character pairs |
| ` ```tabs ` with a JSON object | JSON array | the payload is always an array |
| `"description"` required everywhere | omit it when empty | optional field on timeline items |
| ` ```cloze ` without `{{cN::}}` inside | put markers in the text | the block only styles the passage; markers do the hiding |

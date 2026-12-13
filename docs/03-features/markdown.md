---
title: Markdown Formats
description: Test all supported Markdown formats
---

# Markdown Formats

This page demonstrates all supported Markdown formats.

## Headings

# Heading 1

## Heading 2

### Heading 3

#### Heading 4

##### Heading 5

###### Heading 6

## Text Formatting

**Bold text** using `**text**`

_Italic text_ using `*text*`

**_Bold and italic_** using `***text***`

~~Strikethrough~~ using `~~text~~`

`Inline code` using backticks

## Links

[External link](https://example.com)

[Link with title](https://example.com "Example Site")

[Relative link](../02-settings/)

## Images

![Alt text](https://media3.giphy.com/media/v1.Y2lkPTc5MGI3NjExbWZkcHFvMDc3YnVjZ3g2cjllMWFiZnZpODYzMjFraXNlZWJneHQxbSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/kd9BlRovbPOykLBMqX/giphy.gif)

## Lists

### Unordered Lists

- Item 1
- Item 2
  - Nested item 2.1
  - Nested item 2.2
- Item 3

### Ordered Lists

1. First item
2. Second item
   1. Nested item 2.1
   2. Nested item 2.2
3. Third item

### Task Lists

- [x] Completed task
- [ ] Incomplete task
- [ ] Another incomplete task

## Code Blocks

### JavaScript

```javascript
function greet(name) {
  console.log(`Hello, ${name}!`);
}
greet("World");
```

### Python

```python
def greet(name):
    print(f"Hello, {name}!")

greet("World")
```

### Shell

```bash
npm install
npm run dev
```

### Without syntax highlighting

```
Plain code block
without language
```

## Blockquotes

> This is a blockquote.
>
> It can span multiple lines.
>
> > Nested blockquote
>
> Back to first level

## Horizontal Rules

---

---

---

## Tables

| Name | Age | Occupation |
| ---- | --- | ---------- |
| John | 30  | Engineer   |
| Jane | 25  | Designer   |
| Bob  | 35  | Manager    |

### Table with alignment

| Left | Center | Right |
| :--- | :----: | ----: |
| L1   |   C1   |    R1 |
| L2   |   C2   |    R2 |

## HTML

You can use <strong>inline HTML</strong> within Markdown.

<div style="background: #f0f0f0; padding: 10px;">
  This is a div with inline styles.
</div>

## Collapsible Sections

Use native `<details>` / `<summary>` for collapsible content. It renders with the same accordion style as the MDX `<Accordion>` component, no MDX required:

```markdown
<details>
<summary>Click to expand</summary>

Content inside renders as **Markdown**.

- Lists work
- `Inline code` too

</details>
```

renders as:

<details>
<summary>Click to expand</summary>

Content inside renders as **Markdown**.

- Lists work
- `Inline code` too

</details>

Add the `open` attribute (`<details open>`) to start expanded:

<details open>
<summary>Expanded by default</summary>

Code blocks work too:

```js
console.log("inside a details block");
```

</details>

`<details>` blocks can also be nested:

<details>
<summary>Outer section</summary>

Outer content.

<details>
<summary>Inner section</summary>

Inner content.

</details>

</details>

## Escaping Characters

Use backslash to escape special characters: \*not italic\*, \`not code\`

## Line Breaks

Line break with two spaces at the end.  
New line starts here.

Or use double line break for new paragraph.

## Emojis

:smile: :heart: :star: (if GFM is enabled)

## Automatic Links

<https://example.com>

<user@example.com>

## Definition Lists (if supported)

Term 1
: Definition 1

Term 2
: Definition 2a
: Definition 2b

## Footnotes (if supported)

This is a reference[^1].

[^1]: This is the footnote content.

## Callouts

mdsvr supports two callout syntaxes:

### GitHub-style Callouts

Use `[!TYPE]` in blockquotes:

example:

```markdown
> [!NOTE]
> This is a note callout.

> [!TIP]
> This is a tip callout.

> [!WARNING]
> This is a warning callout.

> [!CAUTION]
> This is a caution callout.

> [!IMPORTANT]
> This is an important callout.

> [!SUCCESS]
> This is a success callout.
```

renders as:

> [!NOTE]
> This is a note callout.

> [!TIP]
> This is a tip callout.

> [!WARNING]
> This is a warning callout.

> [!CAUTION]
> This is a caution callout.

> [!IMPORTANT]
> This is an important callout.

> [!SUCCESS]
> This is a success callout.

### Triple-colon Callouts

Use `:::type content :::` syntax:

example:

```markdown
:::note This is a note callout using triple-colon syntax. :::

:::tip This is a tip callout using triple-colon syntax. :::

:::warning This is a warning callout using triple-colon syntax. :::

:::danger This is a danger callout using triple-colon syntax. :::

:::info This is an info callout using triple-colon syntax. :::

:::success This is a success callout using triple-colon syntax. :::
```

renders as:

:::note This is a note callout using triple-colon syntax. :::

:::tip This is a tip callout using triple-colon syntax. :::

:::warning This is a warning callout using triple-colon syntax. :::

:::danger This is a danger callout using triple-colon syntax. :::

:::info This is an info callout using triple-colon syntax. :::

:::success This is a success callout using triple-colon syntax. :::

### Supported Types

- `note` / `NOTE` → Info (ℹ️)
- `tip` / `TIP` → Tip (💡)
- `warning` / `WARNING` → Warning (⚠️)
- `caution` / `CAUTION` → Danger (🚫)
- `important` / `IMPORTANT` → Info (ℹ️)
- `info` / `INFO` → Info (ℹ️)
- `danger` / `DANGER` → Danger (🚫)
- `success` / `SUCCESS` → Success (✅)

## Mermaid Diagrams

mdsvr supports Mermaid diagrams via the `mermaid` code block:

### Database Schema Diagram

```mermaid
erDiagram
    USER {
        int id PK
        string email
        string username
        datetime created_at
    }
    POST {
        int id PK
        string title
        text content
        int author_id FK
        datetime published_at
    }
    COMMENT {
        int id PK
        text body
        int post_id FK
        int author_id FK
        datetime created_at
    }
    TAG {
        int id PK
        string name
        string slug
    }
    POST_TAG {
        int post_id FK
        int tag_id FK
    }

    USER ||--o{ POST : writes
    USER ||--o{ COMMENT : writes
    POST ||--o{ COMMENT : has
    POST ||--o{ POST_TAG : tagged
    TAG ||--o{ POST_TAG : assigned

```

## Learning Content Blocks

mdsvr ships a set of learning-oriented blocks shared by `.md` and `.mdx` pages: flashcard decks, cloze deletions, highlights, timelines and JSON tabs. `--validate-md` checks every JSON fence and reports `invalid-content-block` errors with the fence's line number; invalid blocks render as an inline error callout instead of breaking the page.

### Flashcard Decks

A `flashcard` fence holds a JSON array of `{ "front", "back" }` cards and renders as an interactive flip deck:

````markdown
```flashcard
[
  { "front": "What is a closure?", "back": "A function that remembers its lexical scope." },
  { "front": "What does `let` declare?", "back": "A block-scoped variable." },
  { "front": "What is hoisting?", "back": "Declarations are moved to the top of their scope." }
]
```
````

renders as:

```flashcard
[
  { "front": "What is a closure?", "back": "A function that remembers its lexical scope." },
  { "front": "What does `let` declare?", "back": "A block-scoped variable." },
  { "front": "What is hoisting?", "back": "Declarations are moved to the top of their scope." }
]
```

Click a card (or press Enter/Space) to flip it; the slivers of neighbouring cards on either side move through the deck. On touch devices, swipe horizontally to change cards.

### Cloze Deletions

Wrap an answer in `{{cN::answer}}` where `cN` is a card id (`c1`, `c2`, ...) unique per card. The answer renders as a tinted blank the width of the text; click to reveal it:

```markdown
The capital of France is {{c1::Paris}}.
HTTP caching uses the {{c2::ETag}} validator.
```

renders as:

The capital of France is {{c1::Paris}}.

HTTP caching uses the {{c2::ETag}} validator.

Group related deletions in a `cloze` fence to get a bordered block with a **Reveal all / Hide all** toggle:

````markdown
```cloze
The capital of France is {{c1::Paris}}.
The capital of Japan is {{c2::Tokyo}}.
The capital of Vietnam is {{c3::Hanoi}}.
```
````

renders as:

```cloze
The capital of France is {{c1::Paris}}.
The capital of Japan is {{c2::Tokyo}}.
The capital of Vietnam is {{c3::Hanoi}}.
```

> [!NOTE]
> Answers are plain text — do not put backticks, `**` or other markup inside `{{cN::}}`. In `.mdx` files the `cN` id is required: `{{answer}}` without an id collides with MDX expressions.

### Highlights

Wrap a phrase in `==double equals==` to highlight it:

```markdown
Remember the ==one key takeaway== of this section.
```

renders as:

Remember the ==one key takeaway== of this section.

### Timelines

A `timeline` fence holds a JSON array of `{ "time", "title", "description" }` events (`description` is optional):

````markdown
```timeline
[
  { "time": "1995", "title": "JavaScript born", "description": "Netscape introduced JavaScript." },
  { "time": "2009", "title": "Node.js released", "description": "JavaScript moves to the server." },
  { "time": "2015", "title": "ES6 lands" }
]
```
````

renders as:

```timeline
[
  { "time": "1995", "title": "JavaScript born", "description": "Netscape introduced JavaScript." },
  { "time": "2009", "title": "Node.js released", "description": "JavaScript moves to the server." },
  { "time": "2015", "title": "ES6 lands" }
]
```

### Tabs

A `tabs` fence holds a JSON array of `{ "label", "content" }` panels. Panel content is rendered as full markdown:

````markdown
```tabs
[
  { "label": "npm", "content": "Run `npm install mdsvr`." },
  { "label": "npx", "content": "Run `npx mdsvr ./docs` without installing." }
]
```
````

renders as:

```tabs
[
  { "label": "npm", "content": "Run `npm install mdsvr`." },
  { "label": "npx", "content": "Run `npx mdsvr ./docs` without installing." }
]
```

### Slides

A ` ```slide ` fence embeds a full presentation — layouts, transitions and speaker notes — inside the page. See [Markdown Slides](./slides).

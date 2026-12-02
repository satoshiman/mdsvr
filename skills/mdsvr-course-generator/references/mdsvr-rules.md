# mdsvr Rules (self-contained)

Condensed rules so this skill works even when the `markdown-for-mdsvr` skill is not
installed. If `markdown-for-mdsvr` is available, read it as well and prefer it where it
is more detailed (especially `rules/mermaid.md` for the full Mermaid reference).

## Contents

1. File naming
2. Links
3. Headings
4. Frontmatter
5. Callouts
6. Mermaid
7. Math (LaTeX)
8. Quiz blocks
9. Learning content blocks (flashcard, cloze, highlight, timeline, tabs)
10. Course folder layout
11. Final checklist

## 1. File naming

| Rule                            | Wrong                          | Correct                       |
| ------------------------------- | ------------------------------ | ----------------------------- |
| No dots in the middle of a name | `0.1.intro.md`, `config.v2.md` | `01-intro.md`, `config-v2.md` |
| kebab-case                      | `GettingStarted.md`            | `getting-started.md`          |
| Numeric prefix for ordering     | `basics.md`                    | `01-basics.md`                |
| Descriptive names               | `page1.md`                     | `installation.md`             |
| Directory index is README       | `index.md`                     | `README.md`                   |

## 2. Links

| Rule                                  | Wrong                      | Correct             |
| ------------------------------------- | -------------------------- | ------------------- |
| Relative paths only                   | `[Guide](/docs/guide)`     | `[Guide](./guide)`  |
| No `.md` extension                    | `[Setup](./setup.md)`      | `[Setup](./setup)`  |
| Link to the directory, not its README | `[Ch1](./01-intro/README)` | `[Ch1](./01-intro)` |
| Anchors must match a real heading     | `[See](#nope)`             | match exactly       |

From a lesson to a sibling lesson: `./02-next-lesson`.
From a lesson to another chapter: `../02-chapter-name/01-lesson`.

## 3. Headings

- Every page starts with exactly one H1 (after frontmatter).
- Never skip levels (H1 then H2 then H3).
- Headings are descriptive, not "Section 1".

## 4. Frontmatter (every file)

```yaml
---
title: "Page Title"
description: "One sentence describing this page."
---
```

`title` and `description` are required — mdsvr uses them for `<title>`, meta description, Open Graph/Twitter tags, and JSON-LD. Optional SEO fields mdsvr also reads: `seoTitle` (overrides `title` in SEO output), `image` + `imageAlt` (og:image, 1200x630), `author` (string or `{ name, url }`), `date`/`datePublished`, `dateModified`/`updated`/`lastmod`, and `noindex: true` (drops the page from search, sitemap, and llms.txt). Do not hand-write meta tags or JSON-LD — mdsvr generates canonical, `og:*`, `twitter:*`, sitemap.xml, and robots.txt automatically.

## 5. Callouts

GitHub-style alert blockquotes. Every line of the callout starts with `>`.

| Type             | Use for in a course                                              |
| ---------------- | ---------------------------------------------------------------- |
| `> [!NOTE]`      | Side information, Quick Review blocks, course meta (time, level) |
| `> [!TIP]`       | Tips, tricks, expert shortcuts                                   |
| `> [!IMPORTANT]` | Background, clarifications                                       |
| `> [!WARNING]`   | Common mistakes, pitfalls                                        |
| `> [!CAUTION]`   | Destructive commands, security risks                             |
| `> [!SUCCESS]`   | Expected lab output                                              |

```markdown
> [!TIP]
> Multi-line content is fine. Every line needs the `>` prefix.
```

`NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION` also render natively on GitHub.
`SUCCESS` (and `INFO`, `DANGER`) are mdsvr extensions: they render as styled callouts
in mdsvr but degrade to plain blockquotes on GitHub — still fine for course content.

mdsvr also understands inline `:::type content :::` one-liners, but do NOT use them in
generated courses — GitHub alert syntax is more portable and supports multi-paragraph
content.

## 6. Mermaid rules

Use diagrams only when they teach something better than text.

1. **Pick the best diagram type**, not always flowchart. Options: flowchart, sequenceDiagram,
   classDiagram, stateDiagram-v2, erDiagram, journey, gantt, pie, gitGraph, mindmap,
   timeline, quadrantChart, requirementDiagram, sankey-beta, xychart-beta, block-beta,
   packet-beta, architecture-beta, kanban. If several fit, briefly say why one was chosen.
2. Use the latest syntax: `flowchart` (not `graph`), `stateDiagram-v2`, `->>` / `-->>`
   in sequence diagrams.
3. Node IDs: letters, numbers, underscores only (`user_service`). Never `-` or `.`.
   Never reserved words: end, class, click, style, graph, subgraph.
4. Labels: always quoted: `A["Order Service"]`. Keep short. No Markdown, no HTML tags,
   no `( ) [ ] { } < > | " '` inside labels.
5. Line break inside a label: use the HTML break tag `<br />`, never `\n`.
6. Flowcharts: always declare direction (`flowchart TD` or `flowchart LR`).
7. Subgraphs: always with ID and quoted label: `subgraph backend["Backend"]`.
8. Sequence diagrams: declare all `participant` lines before any message.
9. ER diagrams: valid relations only, e.g. `USER ||--o{ ORDER : places`.
10. Class diagrams: use visibility and types, e.g. `+createUser()`, `-password`, `+id: string`.
11. `architecture-beta` and `block-beta`: official syntax only, do not mix flowchart syntax.
12. **No styling** (`style`, `classDef`, `class`, `linkStyle`, `themeVariables`, colors)
    unless the user explicitly asks. Diagrams must work in light and dark mode.
13. Convey meaning with emoji instead of color: ✅ ❌ ⚠️ 🔒 🔑 🚀 📦 🗄️ 🌐 👤 🤖 💾.
14. One diagram per code block, valid syntax, split only if the user asks.

## 7. Math (LaTeX)

Math renders via KaTeX from LaTeX source. Use it when formulas teach better
than text.

- Inline: `$E = mc^2$` (no spaces right inside the delimiters).
- Block: `$$...$$` on its own lines, or a ` ```math ` fenced block
  (formula only, no `$$` inside).
- Literal `$` next to math: escape as `\$` inside the formula, or wrap the
  bare `$` in `<span>$</span>` outside it — two unescaped `$` on one line
  become delimiters (`costs $5 to $10` breaks).
- Keep to the KaTeX subset: `\frac`, `\sqrt`, `\sum`, `\int`, `\begin{pmatrix}`,
  `\begin{aligned}`, Greek letters. Avoid text-mode accents.

## 8. Quiz blocks

Quizzes are ` ```quiz ` fenced blocks containing JSON — interactive and
client-graded, in `.md` and `.mdx` alike. Follow the template in
`lesson-templates.md` §6 exactly.

- `mode`: `"exam"` (one Check button) or `"practice"` (per-question check).
- Types: `single` (`answer: <0-based index>`), `multiple` (`answer: [i, j]`),
  `true-false` (`answer: true|false`), `self-check` (`answer: "<model answer>"`).
- `options` needs ≥ 2 entries; every `answer` index must be in range.
- `explanation` is optional but strongly recommended — it teaches.
- Strict JSON only: double quotes, no comments, no trailing commas.

## 9. Learning content blocks

Since 2.9.0, mdsvr renders study-oriented fences and inline marks. All work in
`.md` and `.mdx` with the same syntax; `--validate-md` schema-checks every JSON
fence. These are a natural fit for courses — use them where they serve memory,
not as decoration.

### ```flashcard — flip-card deck

JSON array of `{front, back}` cards. Renders one centered card; click or
Enter/Space 3D-flips it, neighbouring cards peek at both edges as prev/next
controls, touch devices swipe through the deck.

````markdown
```flashcard
[
  {"front": "What is a closure?", "back": "A function that captures variables from its defining scope."},
  {"front": "What is hoisting?", "back": "Declarations are moved to the top of their scope before execution."}
]
```
````

Good for: term/definition drilling, end-of-lesson review decks. `front`/`back`
accept inline markdown. Non-empty array required; 2+ cards to show navigation.

### {{cN::answer}} — inline cloze deletion

Hides an answer behind an accent-bordered ghost box that reveals on click or
Enter/Space (Anki-style). `cN` is the card id (`c1`, `c2`, ...).

```markdown
The capital of France is {{c1::Paris}} and Japan's is {{c2::Tokyo}}.
```

In `.mdx` the `cN` id is required — bare `{{answer}}` collides with MDX
expressions. Keep generated courses in `.md` anyway.

### ```cloze — cloze passage block

Wraps a markdown passage containing `{{cN::answer}}` markers in a bordered
block with a Reveal all / Hide all toggle.

````markdown
```cloze
HTTP caching uses the {{c1::ETag}} validator; the client revalidates with
{{c2::If-None-Match}}.
```
````

### ==text== — highlight

Renders as a `<mark>` highlight, inline anywhere including JSON block fields.
Use sparingly — for the one thing the learner must not miss.

### ```timeline — vertical timeline

JSON array of `{time, title, description}` (`description` optional, inline
markdown allowed). For chronologies: history of a technology, release
timelines, phased rollouts.

### ```tabs — tabbed panels

JSON array of `{label, content}`; `content` is full markdown (lists, code
fences, callouts all work inside). For variants of the same instructions —
npm/npx, macOS/Linux, beginner/advanced.

### Authoring rules

1. JSON fences are strict JSON — double-quoted keys, no comments, no trailing
   commas; multi-line strings inside `content`/`back`/`description` use `\n`.
2. Inline markdown works in every text field; raw HTML is stripped.
3. Match the block to the learning goal — flashcard for front/back drilling,
   cloze for fill-in-the-blank reading, timeline for chronology, tabs for
   variants. Do not use tabs as a generic section container.
4. Answers live in the page source — self-study aids, not secure assessment.
5. Fenced-block JSON is stripped from the search index, so card answers are
   not searchable; put key terms in body text too if they should be findable.

## 10. Course folder layout

```
<course-slug>/
├── README.md                      Course homepage: goal, audience, time table, how to study
├── 00-prerequisites.md            Only if needed
├── 01-<chapter>/
│   ├── README.md                  Chapter overview, lesson list, time estimate
│   ├── 01-<lesson>.md
│   ├── 02-<lesson>.md
│   ├── 98-quiz.md                 If the learner wants chapter quizzes
│   └── 99-cheatsheet.md           Chapter cheatsheet
├── 02-<chapter>/ ...
├── 90-capstone.md                 Only if the learner wants a capstone project
└── 99-cheatsheet.md              Final course cheatsheet
```

Adapt freely. Rules from sections 1 to 5 always apply.

## 11. Final checklist

- [ ] Root `README.md` exists; every folder has a `README.md` listing its pages
- [ ] No dots in file names; kebab-case; numeric prefixes
- [ ] All links relative, no `.md`, directory links without `README`
- [ ] Every file has frontmatter and one H1; no skipped heading levels
- [ ] Callouts use `> [!TYPE]` with `>` on every line; only supported types
- [ ] Mermaid: IDs safe, labels quoted, directions declared, no styling
- [ ] Math uses `$...$` / `$$...$$` / ` ```math ` correctly; stray `$` escaped
- [ ] Quizzes use ` ```quiz ` JSON blocks; answer indices in range, valid types
- [ ] Learning blocks use strict JSON; `{{cN::}}` markers carry a `cN` id
- [ ] Code blocks have a language tag; lab steps are numbered

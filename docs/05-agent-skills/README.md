---
title: Agent Skills
description: Installable agent skills that generate mdsvr-compatible documentation, courses, and EPUB ebooks
---

# Agent Skills

The mdsvr repository ships four [agent skills](https://agentskills.io) under `skills/`. An agent skill is a `SKILL.md` file plus supporting references that teaches a coding agent (Devin, Claude Code, Cursor, Windsurf, ...) how to produce output that follows mdsvr conventions exactly — file naming, link format, frontmatter, callouts, and fenced blocks.

| Skill | What it generates | Trigger phrases |
| ----- | ----------------- | --------------- |
| [`markdown-for-mdsvr`](https://github.com/satoshiman/mdsvr/tree/main/skills/markdown-for-mdsvr) | A complete, valid multi-file docs site (`.md` set) | "generate documentation", "create doc site", "write guides", "create wiki" |
| [`mdsvr-course-generator`](https://github.com/satoshiman/mdsvr/tree/main/skills/mdsvr-course-generator) | A personalized hands-on course with lessons, labs, quizzes, cheatsheets | "create a course", "learning path", "syllabus", "tạo khóa học", "lộ trình học" |
| [`mdsvr-slides`](https://github.com/satoshiman/mdsvr/tree/main/skills/mdsvr-slides) | A ` ```slide ` presentation deck converted from an article or written from scratch | "convert article to slides", "make a slide deck", "chuyển bài viết thành slide", "viết slide" |
| [`mdsvr-to-epub`](https://github.com/satoshiman/mdsvr/tree/main/skills/mdsvr-to-epub) | A single EPUB 3 ebook from an mdsvr docs folder | "convert the docs to epub", "export this doc site as an ebook" |

## Installing a skill

The skills live in the mdsvr repository under `skills/` — they are not on a registry. The easiest install is to let your agent do it.

### Let the agent install them

Paste this prompt to your agent and it will fetch and install the skills itself:

```text
Install the mdsvr agent skills from https://github.com/satoshiman/mdsvr.
Clone or sparse-checkout the repo's `skills/` directory, then copy
`markdown-for-mdsvr`, `mdsvr-course-generator`, `mdsvr-slides`, and
`mdsvr-to-epub` into the skills directory for your agent. Each folder must keep its SKILL.md
and all `rules/`/`references/` files intact. If the install scope
(project vs global) is not obvious, ask me before installing. Verify the
skills are discoverable afterwards.
```

### Or copy manually

Clone the repo once, then copy each skill into your agent's skill directory:

```bash
git clone --depth 1 https://github.com/satoshiman/mdsvr.git
cd mdsvr

# Devin — project-level or global
cp -r skills/markdown-for-mdsvr ./.devin/skills/
cp -r skills/markdown-for-mdsvr ~/.config/devin/skills/

# Claude Code
cp -r skills/markdown-for-mdsvr ./.claude/skills/

# Generic agents directory
cp -r skills/markdown-for-mdsvr ~/.agents/skills/
```

Each skill is self-contained — `SKILL.md` is the entry point and its `rules/` or `references/` files are read on demand. No build step, no dependencies to install (`mdsvr-to-epub` only needs `pip install markdown pillow` for its Python converter).

> [!TIP]
> To update later, ask the agent "update the mdsvr skills from the repo" — or repeat the manual copy.

## markdown-for-mdsvr

Generates a full documentation site: homepage `README.md`, section indexes, content pages — all following mdsvr rules for file naming (`01-` numeric prefixes, kebab-case), links (relative, extensionless), frontmatter (`title` + `description` on every page), and callouts (`> [!TYPE]`).

**What it covers:**

- Page and folder structure planning before writing
- Mermaid diagrams (full v11 syntax reference in `rules/mermaid.md`)
- ` ```quiz ` interactive quizzes (`rules/quiz.md`)
- ` ```slide ` embedded presentations (`rules/slides.md`)
- LaTeX math via `$...$` / `$$...$$` / ` ```math ` (`rules/math.md`)
- Learning content blocks — ` ```flashcard `, ` ```cloze `, ` ```timeline `, ` ```tabs `, `{{cN::answer}}`, `==highlights==`, task lists (`rules/learning-content-blocks.md`)

**Example prompt:**

```text
Generate mdsvr documentation for a REST client library called fetchwrap —
getting started, configuration, API reference, and a troubleshooting page.
```

The agent plans the file tree, writes every `.md` file, then hands back the folder (or a zip). Serve the result directly:

```bash
npx mdsvr ./fetchwrap-docs
```

## mdsvr-course-generator

Generates a study course as an mdsvr doc set. Unlike the docs skill, it does not write anything immediately — it runs a **staged learner survey** first (theory/practice ratio, existing knowledge, depth per area, practice style, quiz preference), confirms a brief with you, designs a syllabus, and only then writes lessons.

**Every lesson contains:** learning objectives, theory, worked examples, a hands-on lab, exercises with solutions, an Expert Corner (tips, common mistakes, rules of thumb), an optional quiz, and a summary. Chapters end with a cheatsheet; the course ends with a final cheatsheet.

**Example prompt:**

```text
tạo khóa học Docker từ cơ bản đến nâng cao
```

The agent will ask a few short survey rounds before generating — answer them, confirm the brief, and it writes `./<course-slug>/` ready to serve.

## mdsvr-slides

Converts written content (a blog post, guide, report, lesson, release notes) into a ` ```slide ` presentation deck embedded in a Markdown page, or authors a deck from scratch. The agent reads the source, proposes a slide-by-slide outline (layout per slide, what moves to speaker notes), writes the deck, then validates it with `--validate-md`.

**What it covers:**

- The full ` ```slide ` contract in `references/format-reference.md`: fence attributes, slide directives, slots, speaker notes, the nested-fence and setext-separator pitfalls
- Article-to-deck archetypes (explainer, tutorial, release notes, comparison, report) and a density budget for the fixed 1280x720 canvas in `references/deck-patterns.md`
- Good/bad examples: pasted paragraphs vs bullets + notes, misplaced directives, `theme` inside a directive, everything-in-`default` layout

**Example prompt:**

```text
chuyển docs/03-features/slides.md thành một deck slide 8 trang
```

## mdsvr-to-epub

Converts an mdsvr docs folder into a single valid EPUB 3 ebook — cover, table of contents in sidebar order, embedded images. It understands mdsvr conventions: `README.md` directory indexes, `01-` ordering, extensionless internal links, `_mdsvr/settings.json` metadata, `.mdx` components, ` ```mermaid ` (rendered to PNG), LaTeX math, ` ```quiz ` (converted to static Q&A), and ` ```slide ` decks (each slide becomes a static section; speaker notes are dropped).

**Run directly:**

```bash
python3 skills/mdsvr-to-epub/mdsvr_to_epub.py \
  --input docs \
  --output epub/my-docs.epub \
  --title "My Documentation" \
  --author "Your Name" --language en
```

Or let the agent run it — ask "convert this doc site to an epub" and it resolves the skill folder path itself.

> [!TIP]
> The skills compose: generate docs or a course with the first two, turn key pages into decks with `mdsvr-slides`, serve it with `npx mdsvr`, then package it for e-readers with `mdsvr-to-epub`.

# Invalid Slides

Deck with several validation problems: unknown attribute, a `---` that
looks like a setext underline, an invalid theme value, and a slide fence
closed early by a nested code fence.

```slide bogus=1 theme=neon
Slide one text
---
# Second
```

```slide
```mermaid
graph TD
```
Orphaned slide content after the early close
```

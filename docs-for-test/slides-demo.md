# Slides Demo

One deck per layout and transition, notes included, plus a second deck to
verify two decks coexist on one page.

```slide id="layouts" title="Layout Tour" footer="mdsvr slides demo" numbers=true theme=academic
<!-- slide layout=cover -->

# Layout Tour

All eleven layouts in one deck

<!-- notes -->

Welcome slide: cover layout centers content and enlarges the first heading.

---

<!-- slide layout=section transition=fade -->

## Sections

Break up long decks with a section slide

---

<!-- slide layout=default transition=zoom -->

## Default layout

Regular content: **bold**, lists, links.

- One
- Two

<!-- notes -->

Default slide with zoom transition.

---

<!-- slide layout=center transition=none -->

Centered slide, no transition

---

<!-- slide layout=two-cols split=2:1 -->

## Two columns

<!-- slot left -->

Wide left column (2:1 split) with a list:

- Alpha
- Beta

<!-- slot right -->

~~~js
const deck = document.querySelector('.mdsvr-presentation');
~~~

<!-- notes -->

two-cols with split=2:1 and a nested code fence (~~~ inside the slide).

---

<!-- slide layout=three-cols -->

## Three columns

<!-- slot left -->

Left

<!-- slot middle -->

Middle

<!-- slot right -->

Right

---

<!-- slide layout=image-left -->

## Image left

Header spans the slide; body is the column beside the media.

<!-- slot body -->

- Body column left of nothing
- Media sits on the left

<!-- slot media -->

~~~mermaid
flowchart LR
  A --> B
~~~

---

<!-- slide layout=image-right -->

## Image right

Header spans the slide; body is the column beside the media.

<!-- slot body -->

- Body column on the left
- Media sits on the right

<!-- slot media -->

~~~mermaid
flowchart LR
  B --> C
~~~

---

<!-- slide layout=media -->

## Media layout

Title band on top, diagram fills the rest.

<!-- slot media -->

~~~mermaid
flowchart LR
  A[Title] --> B[Media fills]
  B --> C[Letterboxed]
~~~

---

<!-- slide layout=quote -->

> The best docs are the ones people actually read.
>
> — Everyone

---

<!-- slide layout=full -->

~~~mermaid
flowchart LR
  A[Markdown] --> B[mdsvr]
  B --> C[Slides]
~~~

---

## Math and code

Inline math $e^{i\pi} + 1 = 0$ and a block:

$$
\int_0^1 x^2\,dx = \frac{1}{3}
$$
```

## Second deck

A second deck on the same page (unique auto ids, own theme and ratio):

```slide theme=dark ratio=4:3 transition=fade
# Dark deck

4:3 aspect, fade transitions.

---

## Slide two

- Works independently of the first deck

<!-- notes -->

Notes in the second deck.
```

Text after decks.

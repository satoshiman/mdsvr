---
title: Slides
description: Embed interactive presentations in any page with the ```slide content block
---

# Markdown Slides

mdsvr renders ` ```slide ` fenced blocks as interactive presentations embedded in the page. Slides are separated by `---` lines; layouts, transitions and speaker notes are declared with HTML comments, so the same source stays readable as plain Markdown on GitHub.

## Live Demo

Everything below is a real deck — use the arrow buttons, arrow keys, or swipe to navigate. Press `F` for fullscreen, `N` to toggle the notes panel, `S` to open the presenter view.

```slide id="demo" title="Demo Deck" numbers=true
<!-- slide layout=cover -->

# Markdown Slides

Presentations inside your docs

---

# Features

- Eleven layouts, six themes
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

<!-- slide layout=media -->

# Diagrams

Diagrams inside a deck follow the slide theme.

<!-- slot media -->

~~~mermaid
graph LR
  A[Write .md] --> B[mdsvr serve]
  B --> C[Slide deck]
  C --> D[Present]
~~~

<!-- notes -->

Mermaid toolbars are hidden on slides so the diagram owns the space.

---

<!-- slide layout=center -->

> Decks scale to fit — content is laid out on a fixed 1280x720 canvas.

<!-- notes -->

End the demo here.
```

## Full Feature Showcase

The deck below condenses (and translates into English) an external Vietnamese article ([Tối ưu hóa (Optimization) cho AI](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/09-optimization/)) into a single presentation that exercises **all eleven layouts** (`cover`, `section`, `default`, `center`, `two-cols` with all three `split` values, `three-cols`, `image-left`, `image-right`, `media`, `quote`, `full`) and every element that renders inside slides: inline and display math, images in `media` and column slots, a table, a `> [!WARNING]` callout, a task list, syntax-highlighted code (`~~~` inner fences), a Mermaid diagram, `==highlights==`, links and speaker notes.

```slide id="optimization" title="Optimization for AI" theme=auto ratio=16:9 transition=slide numbers=true
<!-- slide layout=cover -->

# Optimization

We have the gradient. How do we reach the bottom of the loss?

<!-- notes -->

Opening: backprop answers "how much does each parameter contribute to the error". This deck answers the next question: how to use the gradient to reach the bottom quickly, without diverging, and stop at a solution that generalizes well.

---

## Backprop computes $g$, the optimizer decides the step

- Problem: $\theta^* = \arg\min_\theta L(\theta)$, with $d$ up to billions of dimensions
- `loss.backward()` → $g = \nabla_\theta L$; `optimizer.step()` → update $\theta$
- Backprop is always the same; optimizers differ in ==how they turn $g$ into a step==

$$\theta_{t+1} = \theta_t - \eta\,\nabla L(\theta_t)$$

Full article: [Optimization for AI](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/09-optimization/)

<!-- notes -->

Stress the two separate halves of a training step: computing the gradient (backprop) and updating the parameters (optimizer). SGD, Momentum, Adam and AdamW differ only in the second half.

---

<!-- slide layout=image-right -->

## $-\nabla L$: steepest only locally
<!-- slot body -->

- First-order Taylor: a step $\Delta$ against $\nabla L$ decreases the loss the most
- Two starting points $0.3$ apart end in **two different minima**
- GD heads for the minimum of ==the basin containing the starting point==

> [!WARNING]
> "Locally" matters: the locally steepest direction does not point straight at the minimum.

<!-- slot media -->

![Two-basin loss surface](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_gd_two_basins_3d.png)

<!-- notes -->

Two-layer figure: the surface $L(\theta)$ on top, the parameter plane with contour lines and the $-\nabla L$ field below. The figure-eight contour through the saddle point splits the plane into two basins.

---

<!-- slide layout=image-left -->

## Curvature bounds the safe $\eta$
<!-- slot body -->

- $\eta < 1/\lambda$: converges monotonically but slowly
- $1/\lambda < \eta < 2/\lambda$: oscillates across the minimum, still converges
- $\eta > 2/\lambda$: ==diverges, loss blows up to `nan`==
- Best lr along $g$: $\eta^* = \lVert g\rVert^2 / g^\top H g$

<!-- slot media -->

![Four learning rate regimes](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_learning_rate_regimes.png)

<!-- notes -->

With $L = \frac{\lambda}{2}\theta^2$, after $t$ steps $\theta_t = (1-\eta\lambda)^t\theta_0$: the whole behavior lives in the factor $1-\eta\lambda$. $\eta = 1/\lambda$ reaches the minimum in exactly one step.

---

<!-- slide layout=section -->

## Geometry of the loss surface

Hessian, saddle points, convexity, sharpness

---

<!-- slide layout=three-cols -->

## The Hessian classifies critical points

<!-- slot left -->

**Minimum**

All $\lambda_i > 0$: curves up in every direction, a bowl

<!-- slot middle -->

**Maximum**

All $\lambda_i < 0$: curves down in every direction, an upside-down bowl

<!-- slot right -->

**Saddle point**

Mixed signs of $\lambda_i$: directions with $\lambda_i < 0$ are escape routes

<!-- notes -->

Classic example: $L(x,y) = x^2 - y^2$ at the origin has $H = \mathrm{diag}(2, -2)$. Along the $x$ axis it is a minimum, along the $y$ axis a maximum.

---

<!-- slide layout=image-right -->

## In high dimensions, saddle points dominate
<!-- slot body -->

- A random critical point is a minimum with probability $\sim 2^{-d}$
- Local minima cluster around the loss of the global minimum
- The real problem: ==slowing down near saddles and plateaus==, $g \approx 0$

<!-- slot media -->

![Three kinds of critical points](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_critical_points_3d.png)

<!-- notes -->

2D intuition warns about "getting stuck in a bad minimum"; in a space with millions of dimensions, most critical points are saddles with many escape directions. GD with random initialization almost never converges to a strict saddle, but it can slow down.

---

<!-- slide layout=image-left -->

## Convex: every local minimum is global
<!-- slot body -->

- No chord lies below the graph $\iff H \succeq 0$ everywhere
- Linear regression, logistic regression, SVM: convex
- Neural networks are ==non-convex==: permuting 2 hidden neurons gives the same function

<!-- slot media -->

![Convex and non-convex functions](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_convex_vs_nonconvex.png)

<!-- notes -->

For a convex function, GD with a suitable lr is guaranteed to reach the minimum, and there are no saddle points. Permutation symmetry is a neat reason why neural networks are non-convex: the midpoint of two equivalent solutions makes two neurons identical, which is usually much worse.

---

<!-- slide layout=image-right -->

## Flat minima tolerate distribution shift
<!-- slot body -->

- Sharp: large $\lambda_{\max}$; flat: small $\lambda_{\max}$
- Test loss ≈ slightly shifted train loss: a sharp minimum climbs the wall, a flat one stays put
- Very large batches tend to land in sharp minima (Keskar 2017)
- A large lr implicitly pushes toward flat regions ("edge of stability")

<!-- slot media -->

![Sharp and flat minima](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_sharp_vs_flat_minima.png)

<!-- notes -->

Caveat: "flat generalizes better" is a heuristic, not a theorem (Dinh 2017: reparameterization can make a minimum arbitrarily sharp without changing the function). The idea gave rise to SAM: optimize the worst-case loss in a small neighborhood.

---

<!-- slide layout=section -->

## From SGD to AdamW

Momentum, RMSProp, bias correction, weight decay

---

<!-- slide layout=image-left -->

## Momentum: a heavy ball rolling along the valley
<!-- slot body -->

- $v_t = \beta v_{t-1} + g_t$, then $\theta \leftarrow \theta - \eta v_t$
- Consistent directions are amplified $\times \frac{1}{1-\beta}$ ($\approx 10$ for $\beta = 0.9$)
- Oscillating directions ==cancel out== → no more zig-zag
- Steps needed: $\kappa \to \sqrt{\kappa}$; for $\kappa = 10^4$: $34\,500 \to 345$

<!-- slot media -->

![GD and momentum trajectories](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_sgd_vs_momentum_trajectory.png)

<!-- notes -->

$v_t$ is an exponentially decaying weighted sum of past gradients. Nesterov evaluates the gradient at the look-ahead position, which is slightly more stable. The $\sqrt{\kappa}$ rate is optimal by Nesterov's lower bound.

---

<!-- slide layout=two-cols split=2:1 -->

## Adam = momentum + RMSProp + bias correction

<!-- slot left -->

~~~math
\begin{aligned}
m_t &= \beta_1 m_{t-1} + (1-\beta_1)\,g_t, &
v_t &= \beta_2 v_{t-1} + (1-\beta_2)\,g_t^2 \\[4pt]
\theta_{t+1} &= \theta_t - \eta\,\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}
\end{aligned}
~~~

$\hat m_t = m_t / (1-\beta_1^t)$ corrects the zero-initialization bias

<!-- slot right -->

- Step size bounded by about $\eta$: $\lvert \hat m/\sqrt{\hat v} \rvert \lesssim 1$
- Invariant to loss scale
- Noisy directions are damped; LLMs often use $\beta_2 = 0.95$
- State of 4 copies of $\theta$ ≈ ==16 bytes/parameter==

<!-- notes -->

Without bias correction the first step is large rather than small ($\approx 3.16\,\mathrm{sign}(g)$), because $v$ is pulled toward 0 harder than $m$. Adam acts as a diagonal preconditioner: it equalizes curvature when the valley is axis-aligned.

---

<!-- slide layout=image-right -->

## AdamW: weight decay takes its own path
<!-- slot body -->

- Adam + L2: $\lambda\theta$ goes into the gradient → divided by $\sqrt{\hat v}$ → ==uneven decay==
- AdamW: adds $\eta\lambda\theta$ directly in the update → uniform across parameters
- No decay on biases and norm parameters; the default for Transformers, LLMs, ViT

<!-- slot media -->

![Adam + L2 versus AdamW](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_adam_l2_vs_adamw.png)

<!-- notes -->

Loshchilov and Hutter 2019. The two hyperparameters $\eta$ and $\lambda$ are less coupled, so tuning is easier. PyTorch multiplies decay by the current lr, so decay shrinks along with the schedule. Typical $\lambda$: 0.01 to 0.1.

---

<!-- slide layout=image-left -->

## Warm up for a few hundred steps, land softly with cosine
<!-- slot body -->

- Early training: large $\lambda_{\max}$ + unreliable $\hat v$ → small lr
- Late training: a small lr shrinks the ==noise ball== $V \approx \eta\sigma^2 / 2\lambda$
- Cosine annealing: the default for Transformers, ViT, LLMs
- WSD: hold $\eta_{\max}$ for ~80%, decay fast in the last 20%

<!-- slot media -->

![Learning rate schedules](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_lr_schedules.png)

<!-- notes -->

Three reasons for warmup: the initial curvature is very large ($\eta_{\max} > 2/\lambda_{\max}$ diverges immediately), Adam's estimate of $v$ is not yet reliable, and large batches need a large peak lr. Post-LN Transformers practically require warmup.

---

<!-- slide layout=two-cols split=1:1 -->

## L1 gives sparse solutions, L2 shrinks evenly

<!-- slot left -->

- The diamond has corners on the axes → the ellipse touches a corner → $w_j = 0$
- L1 pulls with a constant $\lambda\,\mathrm{sign}(w)$; L2 pulls proportionally with $\lambda w$
- Prior: L1 ⇔ Laplace, L2 ⇔ Gaussian
- L2 bonus: $+\lambda I$ on the Hessian → ==lowers the condition number $\kappa$==

<!-- slot right -->

![Geometry of L1 and L2](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_l1_vs_l2_geometry.png)

<!-- notes -->

$\lvert w \rvert$ is not differentiable at 0, so plain GD with L1 oscillates around 0; the standard approach is proximal gradient (ISTA) with soft-thresholding. The more data you have, the more the likelihood dominates the prior.

---

<!-- slide layout=image-right -->

## Clip by norm: keep the direction, shorten the step
<!-- slot body -->

- Clipping by value clamps each component → ==changes the direction== of the gradient
- Clipping by norm scales the whole vector → keeps the direction
- `clip_grad_norm_` uses the global norm; Transformers often use `max_norm=1.0`
- Call it after `backward()`, before `optimizer.step()`

<!-- slot media -->

![Clipping by value and by norm](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_gradient_clipping.png)

<!-- notes -->

Loss surfaces of RNNs and large Transformers have "cliffs": narrow regions where the gradient is hundreds of times larger. One huge $-\eta g$ step destroys what has been learned. With AMP, remember to `unscale_` before clipping.

---

<!-- slide layout=media -->

## A modern training step: 4 beats

<!-- slot media -->

~~~mermaid
graph LR
  A["1 · loss.backward()<br/>compute g"] --> B["2 · clip_grad_norm_<br/>bound the step"]
  B --> C["3 · optimizer.step()<br/>m, v, decay, θ"]
  C --> D["4 · scheduler.step()<br/>next lr"]
~~~

<!-- notes -->

Order matters: clip after the gradient exists and before AdamW updates; the scheduler runs last to prepare the lr for the next step.

---

<!-- slide layout=two-cols split=1:2 -->

## Standard setup for Transformers

<!-- slot left -->

- [x] AdamW with `betas=(0.9, 0.95)`
- [x] Decay matrices and embeddings; skip biases and norms
- [x] Warmup ~2k steps → cosine down to 10% of peak
- [x] `clip_grad_norm_` with `max_norm=1.0`

<!-- slot right -->

~~~python
decay, no_decay = [], []
for _, p in model.named_parameters():
    (decay if p.ndim >= 2 else no_decay).append(p)

optimizer = torch.optim.AdamW(
    [{"params": decay, "weight_decay": 0.1},
     {"params": no_decay, "weight_decay": 0.0}],
    lr=3e-4, betas=(0.9, 0.95), eps=1e-8)

for step, (x, y) in enumerate(loader):
    optimizer.zero_grad(set_to_none=True)
    loss_fn(model(x), y).backward()
    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    optimizer.step(); scheduler.step()
~~~

<!-- notes -->

The `p.ndim >= 2` convention separates biases and LayerNorm (1-dimensional) from weight decay. The scheduler is a linear warmup followed by cosine annealing down to `min_ratio = 0.1`.

---

## Quick diagnosis from the loss curve

| Symptom | Common cause | Fix |
| ------- | ------------ | --- |
| `nan`, `inf` right away | $\eta > 2/\lambda_{\max}$ | Lower lr, lengthen warmup |
| Spike mid-training | Gradient burst | Enable clipping, try $\beta_2 = 0.95$ |
| Loss decreases very slowly | Small lr or large $\kappa$ | Raise lr, normalize inputs |
| Low train, high test | Overfitting | More weight decay, early stopping |
| Oscillation late in training | lr not decayed | Cosine or step decay |

<!-- notes -->

Quick reference table from section 10 of the original article. A train loss that plateaus at a high level usually means being stuck on a plateau or saddle, or an lr that is too small: raise lr, use momentum or Adam, check the initialization.

---

<!-- slide layout=quote -->

> How long each step is: **learning rate**; carrying speed from previous steps: **momentum**; shorter steps on rough terrain: **Adam**; a pull back toward the origin: **weight decay**.

<!-- notes -->

This is the "blindfolded hike down a mountain" metaphor from the start of the article: every optimizer is just a strategy for using the slope under your feet.

---

<!-- slide layout=full -->

![Visual summary](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_summary_infographic_vi.png)

---

<!-- slide layout=center -->

## Three numbers to remember

$\eta < 2/\lambda_{\max}$ · $\kappa \to \sqrt{\kappa}$ · $16$ bytes/parameter

[Read the full article](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/09-optimization/)

<!-- notes -->

The safe lr is bounded by the largest curvature; momentum brings the step count from κ down to √κ; AdamW keeps 4 tensors the size of θ, about 16 bytes per parameter in FP32, not counting activations.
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

```
````

| Attribute    | Values                                                            | Default                    |
| ------------ | ----------------------------------------------------------------- | -------------------------- |
| `id`         | `a-z0-9-` — deep-link anchor, presenter channel                   | `slides-N`                 |
| `title`      | Accessible deck name                                              | First H1 or "Presentation" |
| `footer`     | Text pinned at the bottom-left of every slide                     | None                       |
| `theme`      | `auto`, `academic`, `dark`, `editorial`, `corporate`, `developer` | Site setting               |
| `ratio`      | `16:9` (1280x720), `4:3` (1024x768)                               | Site setting               |
| `layout`     | Default layout for all slides                                     | Site setting               |
| `transition` | `none`, `fade`, `slide`, `zoom`                                   | Site setting               |
| `numbers`    | `true`, `false` — per-slide number badge                          | `false`                    |
| `valign`     | `top`, `center`, `bottom` — anchor for underfilled slides         | Per layout                 |
| `fit`        | `true`, `false` — shrink text until content fits                  | `false`                    |

## Slide Directives

A `<!-- slide ... -->` comment on the **first line** of a slide overrides the deck defaults for that slide. Only `layout`, `transition`, `split`, `numbers`, `valign` and `fit` are allowed — `theme` and `ratio` are deck-level and are ignored with a warning.

```markdown
<!-- slide layout=two-cols split=2:1 transition=none -->
```

A directive anywhere else in a slide is an ordinary HTML comment — the validator warns it does nothing.

## Slots

`<!-- slot name -->` markers split a slide's content into named regions. Content before the first marker lands in the `default` slot.

| Layout        | Slots                                | Notes                         |
| ------------- | ------------------------------------ | ----------------------------- |
| `default`     | `default`                            | Single column                 |
| `cover`       | `default`                            | Centered, large title         |
| `section`     | `default`                            | Centered, large heading       |
| `center`      | `default`                            | Vertically centered           |
| `two-cols`    | `default`, `left`, `right`           | `split`: `1:1`, `2:1`, `1:2`  |
| `three-cols`  | `default`, `left`, `middle`, `right` |                               |
| `image-left`  | `default`, `body`, `media`           | Media left, `body` right      |
| `image-right` | `default`, `body`, `media`           | `body` left, media right      |
| `media`       | `default`, `media`                   | Title band + media fills rest |
| `quote`       | `default`                            | Styled blockquote             |
| `full`        | `default`                            | Thin padding, near full-bleed |

An unknown or duplicated slot merges into `default` with a warning. `split` only applies to `two-cols`. In `image-left`/`image-right`, `default` is a header band spanning the slide top — put the column's text in `body`.

### Canvas fitting

Slides are laid out on a fixed canvas, so two helpers keep content balanced:

- **`valign`** anchors underfilled slides vertically. `center` is the default for `default`, `cover`, `section`, `center`, `quote`, `two-cols`, `three-cols`, `image-left` and `image-right` (the opening heading of a `default` slide and the header band of column layouts stay at the top; only the content below is centered); `media` and `full` default to `top`. Overflowing content always stays anchored to the start (`safe` alignment) so nothing clips.
- **Media fit**: a paragraph holding only an image, or a Mermaid diagram, flexes into leftover slot space and letterboxes inside it — a wide `graph LR` diagram scales up instead of hugging the top, and a tall image in `full` or `media` shrinks to fit instead of scrolling.
- **`fit=true`** (deck or slide) shrinks the slide's text stepwise (down to 60%) until the body stops overflowing.

## Speaker Notes

Everything after `<!-- notes -->` to the end of the slide becomes speaker notes:

- **Dynamic serving**: notes are emitted in the HTML (`S` opens the presenter view, `N` or the toolbar notes button toggles an inline notes panel below the slide).
- **Static export**: the default `slides.notes: "auto"` policy strips notes from exported HTML, `llms-full.txt` and the search index. Set `"include"` to keep them everywhere, `"strip"` to always drop them.

Notes are not a secret channel — `auto` only removes them from static artifacts, they remain in the Markdown source.

## Navigation

| Key                            | Action                            |
| ------------------------------ | --------------------------------- |
| `→` `↓` `Space` `PageDown`     | Next slide                        |
| `←` `↑` `Shift+Space` `PageUp` | Previous slide                    |
| `Home` / `End`                 | First / last slide                |
| `G`                            | Go to slide (number or title)     |
| `O`                            | Slide overview grid               |
| `F`                            | Toggle fullscreen                 |
| `L`                            | Toggle laser pointer              |
| `S`                            | Open presenter view (needs notes) |
| `N`                            | Toggle inline notes panel         |
| `?`                            | Show the shortcuts cheat sheet    |
| `Escape`                       | Close panel / exit fullscreen     |

Swiping left/right also navigates. A floating toolbar (previous/next, counter, overview, **list view** — all slides stacked, also the no-JS fallback —, **speaker notes** — toggles the inline notes panel under the slide, same as `N` —, presenter view, fullscreen, more options; the notes and presenter buttons appear only when the deck has notes) sits at the slide's bottom-left corner and appears while the pointer hovers near the bottom edge. Clicking a slide's number opens **Go to slide**; right-clicking a slide opens a context menu with the same actions (`Shift` + right-click opens the browser menu). Clicking a slide in list view returns to slide mode at that slide.

### Transitions

Navigating animates inside the deck's fixed frame; only the slide content moves. Four effects: `fade` crossfades, `slide` shifts horizontally (reversed when navigating backward), `zoom` scales the incoming slide up while the outgoing one grows, and `none` switches instantly. Set the effect per deck with the `transition` fence attribute, per slide with a `<!-- slide transition=... -->` directive, or site-wide via `slides.transition`.

### Deep Links

Slides are addressable as `#<deck-id>-<n>` — for example `#intro-3` opens slide 3 of deck `intro`. Navigating updates the hash with `replaceState`, so copied links point at the current slide.

### Presenter View

`S` opens the same page in a new window at `?presenter=<deck-id>`: the site chrome is hidden, and a presenter bar shows the next slide, speaker notes, a clock, an elapsed timer and the counter. Both windows stay in sync through a `BroadcastChannel` — navigate in either one. When popups are blocked or `BroadcastChannel` is unavailable, mdsvr falls back to the inline notes panel (`N`).

### Print and No-JS

Without JavaScript the deck renders as a stacked list of slides with CSS numbering. Printing (or PDF export) outputs only the decks on the page: each slide lands on its own page sized to the deck's ratio (16:9 or 4:3), borderless and edge to edge. `auto` decks print with the light palette even in dark mode. Controls, notes and all non-deck content are excluded.

### Reduced Motion

`prefers-reduced-motion` disables transition animations automatically.

## Themes

Six built-in themes — `auto` (default, follows the site's effective light/dark mode: swaps its color palette between light and dark, fonts stay the same), `academic` (light, serif headings), `dark`, `editorial` (warm paper), `corporate` (blue accent), `developer` (dark, monospace). Slide headings use the theme accent color (`--slide-accent`). Slide colors come from `--slide-*` CSS variables; the named palettes are independent of the site's light/dark mode. Mermaid diagrams and syntax highlighting inside a deck follow the slide theme too (light slides always use the light code palette, `dark`/`developer` slides the dark one, `auto` swaps with the site theme).

## Nested Code Fences

A slide fence closes on a bare fence line, so ` ```js ` blocks inside a slide would close a ` ```slide ` fence early. Use a longer outer fence (` ```` ` or more) or `~~~` for the slide block:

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

| Severity | Rule                                                                                   |
| -------- | -------------------------------------------------------------------------------------- |
| Error    | Nested fence never closes (slide fence closed early)                                   |
| Error    | Invalid attribute value (`theme`, `ratio`, `layout`, `transition`, `split`, `numbers`) |
| Error    | Invalid `id` (must match `^[a-z0-9-]+$`)                                               |
| Warning  | Unparseable or unknown attribute                                                       |
| Warning  | `theme`/`ratio` in a slide directive                                                   |
| Warning  | `---` directly after a text line (setext lookalike)                                    |
| Warning  | Empty slide between separators                                                         |
| Warning  | Slide directive not on the first line                                                  |
| Warning  | Slot marker after `<!-- notes -->`                                                     |
| Warning  | Unknown or duplicated slot, `split` outside `two-cols`                                 |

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
    "theme": "auto",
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
- Floating toolbars on nested blocks (code copy/wrap/fullscreen, Mermaid view/zoom, table fullscreen) are hidden inside slides so they never cover content; code blocks wrap long lines instead of scrolling.
- Speaker notes are stripped from `llms-full.txt` and the search index regardless of policy.

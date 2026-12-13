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

The deck below condenses an external Vietnamese article ([Tối ưu hóa (Optimization) cho AI](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/09-optimization/)) into a single presentation that exercises **all eleven layouts** (`cover`, `section`, `default`, `center`, `two-cols` with all three `split` values, `three-cols`, `image-left`, `image-right`, `media`, `quote`, `full`) and every element that renders inside slides: inline and display math, images in `media` and column slots, a table, a `> [!WARNING]` callout, a task list, syntax-highlighted code (`~~~` inner fences), a Mermaid diagram, `==highlights==`, links and speaker notes. Per-slide directives override the deck's `transition` and `numbers` defaults.

```slide id="optimization" title="Tối ưu hóa (Optimization) cho AI" theme=auto ratio=16:9 transition=slide numbers=true
<!-- slide layout=cover numbers=false -->

# Tối ưu hóa (Optimization)

Có gradient rồi, đi thế nào tới đáy hàm mất mát?

<!-- notes -->

Mở đầu: backprop trả lời "mỗi tham số góp lỗi bao nhiêu", trang này trả lời câu hỏi tiếp theo: dùng gradient thế nào để tới đáy nhanh, không phân kỳ, và dừng ở nghiệm tổng quát hóa tốt.

---

## Backprop tính $g$, optimizer quyết định bước đi

- Bài toán: $\theta^* = \arg\min_\theta L(\theta)$, $d$ có thể tới hàng tỷ chiều
- `loss.backward()` → $g = \nabla_\theta L$; `optimizer.step()` → cập nhật $\theta$
- Backprop luôn giống nhau; khác nhau ở ==cách biến $g$ thành bước đi==

$$\theta_{t+1} = \theta_t - \eta\,\nabla L(\theta_t)$$

Bài đầy đủ: [Tối ưu hóa cho AI](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/09-optimization/)

<!-- notes -->

Nhấn mạnh hai phần tách bạch của một bước train: tính gradient (backprop) và cập nhật tham số (optimizer). SGD, Momentum, Adam, AdamW khác nhau ở phần thứ hai.

---

<!-- slide layout=image-right -->

## $-\nabla L$: dốc nhất tại chỗ
<!-- slot body -->

- Taylor bậc nhất: $\Delta$ ngược chiều $\nabla L$ giảm nhiều nhất
- Hai điểm xuất phát cách nhau $0.3$ về **hai đáy khác nhau**
- GD đi về đáy của ==lưu vực chứa điểm xuất phát==

> [!WARNING]
> "Tại chỗ" rất quan trọng: hướng dốc nhất cục bộ không chỉ thẳng về đáy.

<!-- slot media -->

![Bề mặt mất mát hai đáy](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_gd_two_basins_3d.png)

<!-- notes -->

Hình hai tầng: bề mặt $L(\theta)$ phía trên, mặt phẳng tham số với đường đồng mức và trường $-\nabla L$ phía dưới. Đường đồng mức hình số 8 qua điểm yên ngựa chia mặt phẳng thành hai lưu vực.

---

<!-- slide layout=image-left -->

## $\eta$ an toàn bị chặn bởi độ cong
<!-- slot body -->

- $\eta < 1/\lambda$: hội tụ đơn điệu nhưng chậm
- $1/\lambda < \eta < 2/\lambda$: dao động qua đáy, vẫn hội tụ
- $\eta > 2/\lambda$: ==phân kỳ, loss bùng `nan`==
- Lr tốt nhất dọc $g$: $\eta^* = \lVert g\rVert^2 / g^\top H g$

<!-- slot media -->

![Bốn chế độ learning rate](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_learning_rate_regimes.png)

<!-- notes -->

Với $L = \frac{\lambda}{2}\theta^2$, sau $t$ bước $\theta_t = (1-\eta\lambda)^t\theta_0$: toàn bộ hành vi nằm ở hệ số $1-\eta\lambda$. $\eta = 1/\lambda$ tới đáy trong đúng một bước.

---

<!-- slide layout=section transition=fade -->

## Hình học của bề mặt mất mát

Hessian, điểm yên ngựa, tính lồi, độ sắc

---

<!-- slide layout=three-cols -->

## Hessian phân loại điểm tới hạn

<!-- slot left -->

**Cực tiểu**

Mọi $\lambda_i > 0$: mặt cong lên mọi hướng, hình cái bát

<!-- slot middle -->

**Cực đại**

Mọi $\lambda_i < 0$: mặt cong xuống mọi hướng, bát úp

<!-- slot right -->

**Điểm yên ngựa**

Trộn dấu $\lambda_i$: hướng $\lambda_i < 0$ là đường thoát

<!-- notes -->

Ví dụ kinh điển: $L(x,y) = x^2 - y^2$ tại gốc có $H = \mathrm{diag}(2, -2)$. Theo trục $x$ là đáy, theo trục $y$ là đỉnh.

---

<!-- slide layout=image-right -->

## Nhiều chiều: điểm yên ngựa áp đảo
<!-- slot body -->

- Điểm tới hạn ngẫu nhiên là cực tiểu với xác suất $\sim 2^{-d}$
- Cực tiểu địa phương tụ quanh loss của cực tiểu toàn cục
- Vấn đề thật: ==bị chậm quanh yên ngựa và plateau==, $g \approx 0$

<!-- slot media -->

![Ba loại điểm tới hạn](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_critical_points_3d.png)

<!-- notes -->

Trực giác 2D hay dọa "kẹt ở cực tiểu xấu"; trong không gian hàng triệu chiều, phần lớn điểm tới hạn là yên ngựa có nhiều hướng thoát. GD với khởi tạo ngẫu nhiên hầu như không hội tụ về yên ngựa chặt, nhưng có thể chậm.

---

<!-- slide layout=image-left -->

## Lồi: mọi cực tiểu địa phương là toàn cục
<!-- slot body -->

- Dây cung không nằm dưới đồ thị $\iff H \succeq 0$ mọi nơi
- Hồi quy tuyến tính, logistic, SVM: lồi
- Mạng neural ==không lồi==: hoán vị 2 neuron ẩn cho cùng hàm

<!-- slot media -->

![Hàm lồi và không lồi](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_convex_vs_nonconvex.png)

<!-- notes -->

Với hàm lồi, GD với lr phù hợp chắc chắn tới đáy và không có điểm yên ngựa. Đối xứng hoán vị là một lý do gọn vì sao mạng neural không lồi: trung điểm của hai nghiệm tương đương làm hai neuron giống hệt nhau, thường tệ hơn hẳn.

---

<!-- slide layout=image-right -->

## Đáy phẳng chịu được lệch phân phối
<!-- slot body -->

- Sắc: $\lambda_{\max}$ lớn; phẳng: $\lambda_{\max}$ nhỏ
- Loss test ≈ loss train dịch nhẹ: đáy sắc leo vách, đáy phẳng đứng yên
- Batch rất lớn hay rơi vào cực tiểu sắc (Keskar 2017)
- Lr lớn ngầm ép tìm vùng phẳng ("edge of stability")

<!-- slot media -->

![Cực tiểu sắc và phẳng](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_sharp_vs_flat_minima.png)

<!-- notes -->

Caveat: "phẳng thì tổng quát hóa tốt" là heuristic, không phải định lý (Dinh 2017: đổi tham số hóa có thể làm cực tiểu sắc tùy ý mà hàm không đổi). Ý tưởng này sinh ra SAM: tối ưu loss xấu nhất trong một lân cận nhỏ.

---

<!-- slide layout=section transition=fade -->

## Từ SGD tới AdamW

Momentum, RMSProp, bias correction, weight decay

---

<!-- slide layout=image-left -->

## Momentum: quả bóng nặng lăn dọc đáy
<!-- slot body -->

- $v_t = \beta v_{t-1} + g_t$, rồi $\theta \leftarrow \theta - \eta v_t$
- Hướng ổn định khuếch đại $\times \frac{1}{1-\beta}$ ($\approx 10$ với $\beta = 0.9$)
- Hướng dao động ==tự triệt tiêu== → hết zig-zag
- Số bước cần: $\kappa \to \sqrt{\kappa}$; với $\kappa = 10^4$: $34\,500 \to 345$

<!-- slot media -->

![Quỹ đạo GD và momentum](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_sgd_vs_momentum_trajectory.png)

<!-- notes -->

$v_t$ là tổng có trọng số giảm dần theo hàm mũ của gradient quá khứ. Nesterov tính gradient tại vị trí sắp tới, ổn định hơn một chút. Kết quả $\sqrt{\kappa}$ là tối ưu theo cận dưới của Nesterov.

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

$\hat m_t = m_t / (1-\beta_1^t)$ sửa độ lệch khởi tạo $0$

<!-- slot right -->

- Bước đi chặn cỡ $\eta$: $\lvert \hat m/\sqrt{\hat v} \rvert \lesssim 1$
- Bất biến thang đo loss
- Hướng nhiễu lớn bị hãm; LLM hay dùng $\beta_2 = 0.95$
- Trạng thái 4 bộ $\theta$ ≈ ==16 byte/tham số==

<!-- notes -->

Không sửa bias thì bước đầu lớn chứ không nhỏ ($\approx 3.16\,\mathrm{sign}(g)$), vì $v$ bị kéo về 0 mạnh hơn $m$. Adam như preconditioner đường chéo: cân bằng độ cong khi thung lũng dọc trục tọa độ.

---

<!-- slide layout=image-right -->

## AdamW: weight decay đi đường riêng
<!-- slot body -->

- Adam + L2: $\lambda\theta$ vào gradient → bị chia $\sqrt{\hat v}$ → ==decay không đều==
- AdamW: cộng thẳng $\eta\lambda\theta$ ở bước cập nhật → đều mọi tham số
- Không decay bias và tham số norm; mặc định cho Transformer, LLM, ViT

<!-- slot media -->

![Adam + L2 và AdamW](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_adam_l2_vs_adamw.png)

<!-- notes -->

Loshchilov và Hutter 2019. Hai siêu tham số $\eta$ và $\lambda$ ít phụ thuộc nhau hơn nên tune dễ hơn. PyTorch nhân decay với lr hiện tại, nên decay giảm cùng schedule. $\lambda$ hay gặp: 0.01 đến 0.1.

---

<!-- slide layout=image-left -->

## Warmup vài trăm bước, cosine hạ cánh êm
<!-- slot body -->

- Đầu train: $\lambda_{\max}$ lớn + $\hat v$ chưa đáng tin → lr nhỏ
- Cuối train: lr nhỏ co ==quả bóng nhiễu== $V \approx \eta\sigma^2 / 2\lambda$
- Cosine annealing: mặc định cho Transformer, ViT, LLM
- WSD: giữ $\eta_{\max}$ ~80%, decay nhanh 20% cuối

<!-- slot media -->

![Các learning rate schedule](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_lr_schedules.png)

<!-- notes -->

Ba lý do warmup: độ cong ban đầu rất lớn ($\eta_{\max} > 2/\lambda_{\max}$ phân kỳ ngay), ước lượng $v$ của Adam chưa đáng tin, và batch lớn cần lr đỉnh lớn. Transformer Post-LN gần như bắt buộc warmup.

---

<!-- slide layout=two-cols split=1:1 -->

## L1 ra nghiệm thưa, L2 co đều

<!-- slot left -->

- Hình thoi có đỉnh trên trục → elip chạm góc → $w_j = 0$
- L1 kéo cố định $\lambda\,\mathrm{sign}(w)$; L2 kéo tỉ lệ $\lambda w$
- Prior: L1 ⇔ Laplace, L2 ⇔ Gaussian
- Bonus L2: $+\lambda I$ vào Hessian → ==giảm số điều kiện $\kappa$==

<!-- slot right -->

![Hình học của L1 và L2](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_l1_vs_l2_geometry.png)

<!-- notes -->

$\lvert w \rvert$ không khả vi tại 0 nên GD thuần với L1 dao động quanh 0; cách chuẩn là proximal gradient (ISTA) với soft-thresholding. Dữ liệu càng nhiều thì likelihood càng áp đảo prior.

---

<!-- slide layout=image-right -->

## Clip theo norm: giữ hướng, rút ngắn bước
<!-- slot body -->

- Clip theo giá trị kẹp từng phần → ==đổi hướng== gradient
- Clip theo norm co cả vector cùng tỉ lệ → giữ nguyên hướng
- `clip_grad_norm_` theo global norm; Transformer hay dùng `max_norm=1.0`
- Đặt sau `backward()`, trước `optimizer.step()`

<!-- slot media -->

![Clip theo giá trị và theo norm](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_gradient_clipping.png)

<!-- notes -->

Bề mặt loss của RNN và Transformer lớn có "vách đá": vùng hẹp mà gradient lớn gấp hàng trăm lần. Một bước $-\eta g$ khổng lồ phá hủy những gì đã học. Với AMP nhớ `unscale_` trước khi clip.

---

<!-- slide layout=media -->

## Một vòng train hiện đại: 4 nhịp

<!-- slot media -->

~~~mermaid
graph LR
  A["1 · loss.backward()<br/>tính g"] --> B["2 · clip_grad_norm_<br/>chặn bước"]
  B --> C["3 · optimizer.step()<br/>m, v, decay, θ"]
  C --> D["4 · scheduler.step()<br/>lr bước sau"]
~~~

<!-- notes -->

Thứ tự quan trọng: clip sau khi có gradient, trước khi AdamW cập nhật; scheduler chạy cuối để chuẩn bị lr cho bước kế tiếp.

---

<!-- slide layout=two-cols split=1:2 -->

## Cấu hình chuẩn cho Transformer

<!-- slot left -->

- [x] AdamW với `betas=(0.9, 0.95)`
- [x] Decay ma trận, embedding; bỏ bias và norm
- [x] Warmup ~2k bước → cosine về 10% đỉnh
- [x] `clip_grad_norm_` với `max_norm=1.0`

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

Quy ước `p.ndim >= 2` tách bias và LayerNorm (1 chiều) khỏi weight decay. Scheduler là warmup tuyến tính rồi cosine annealing về `min_ratio = 0.1`.

---

## Chẩn đoán nhanh trên đường loss

| Triệu chứng | Nguyên nhân hay gặp | Hướng xử lý |
| ----------- | ------------------- | ----------- |
| `nan`, `inf` ngay đầu | $\eta > 2/\lambda_{\max}$ | Giảm lr, kéo dài warmup |
| Spike giữa chừng | Gradient đột biến | Bật clipping, thử $\beta_2 = 0.95$ |
| Loss giảm rất chậm | lr nhỏ hoặc $\kappa$ lớn | Tăng lr, chuẩn hóa đầu vào |
| Train thấp, test cao | Overfitting | Tăng weight decay, dừng sớm |
| Dao động cuối train | lr không decay | Cosine hoặc step decay |

<!-- notes -->

Bảng tra nhanh từ mục 10 của bài gốc. Loss train đi ngang ở mức cao thường là kẹt plateau/yên ngựa hoặc lr quá nhỏ: tăng lr, dùng momentum/Adam, kiểm tra khởi tạo.

---

<!-- slide layout=quote transition=fade -->

> Bước dài hay ngắn là **learning rate**; lấy đà từ các bước trước là **momentum**; bước ngắn lại chỗ địa hình gồ ghề là **Adam**; kéo về gốc tọa độ là **weight decay**.

<!-- notes -->

Đây là phép ẩn dụ "bịt mắt đi bộ trên sườn núi" ở đầu bài: mọi optimizer chỉ là một chiến lược dùng độ dốc dưới chân.

---

<!-- slide layout=full transition=zoom -->

![Tóm tắt trực quan](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/assets/opt_summary_infographic_vi.png)

---

<!-- slide layout=center transition=none numbers=false -->

## Ba con số cần nhớ

$\eta < 2/\lambda_{\max}$ · $\kappa \to \sqrt{\kappa}$ · $16$ byte/tham số

[Đọc bài đầy đủ](https://vuong-docs.web.app/03-ai-ml/01-math-for-ai-faq/09-optimization/)

<!-- notes -->

Lr an toàn bị chặn bởi độ cong lớn nhất; momentum đưa số bước từ κ xuống √κ; AdamW tốn 4 bộ tensor kích thước θ, khoảng 16 byte mỗi tham số ở FP32, chưa tính activations.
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
| `section`     | `default`                            | Centered, accent heading      |
| `center`      | `default`                            | Vertically centered           |
| `two-cols`    | `default`, `left`, `right`           | `split`: `1:1`, `2:1`, `1:2`  |
| `three-cols`  | `default`, `left`, `middle`, `right` |                               |
| `image-left`  | `default`, `body`, `media`           | Media left, `body` right      |
| `image-right` | `default`, `body`, `media`           | `body` left, media right      |
| `media`       | `default`, `media`                   | Title band + media fills rest |
| `quote`       | `default`                            | Styled blockquote             |
| `full`        | `default`                            | No padding, edge-to-edge      |

An unknown or duplicated slot merges into `default` with a warning. `split` only applies to `two-cols`. In `image-left`/`image-right`, `default` is a header band spanning the slide top — put the column's text in `body`.

### Canvas fitting

Slides are laid out on a fixed canvas, so two helpers keep content balanced:

- **`valign`** anchors underfilled slides vertically. `center` is the default for `default`, `cover`, `section`, `center` and `quote`; `two-cols`, `three-cols`, the image layouts, `media` and `full` default to `top` so columns start on the same line. Overflowing content always stays anchored to the start (`safe` alignment) so nothing clips.
- **Media fit**: a paragraph holding only an image, or a Mermaid diagram, flexes into leftover slot space and letterboxes inside it — a wide `graph LR` diagram scales up instead of hugging the top, and a tall image in `full` or `media` shrinks to fit instead of scrolling.
- **`fit=true`** (deck or slide) shrinks the slide's text stepwise (down to 60%) until the body stops overflowing.

## Speaker Notes

Everything after `<!-- notes -->` to the end of the slide becomes speaker notes:

- **Dynamic serving**: notes are emitted in the HTML (`S` opens the presenter view, `N` toggles an inline notes panel).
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

Swiping left/right also navigates. A floating toolbar (previous/next, counter, overview, **list view** — all slides stacked, also the no-JS fallback —, presenter view, fullscreen, more options) sits at the slide's bottom-left corner and appears while the pointer hovers near the bottom edge. Clicking a slide's number opens **Go to slide**; right-clicking a slide opens a context menu with the same actions (`Shift` + right-click opens the browser menu). Clicking a slide in list view returns to slide mode at that slide.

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

Six built-in themes — `auto` (default, follows the site's effective light/dark mode: swaps its color palette between light and dark, fonts stay the same), `academic` (light, serif headings), `dark`, `editorial` (warm paper), `corporate` (blue accent), `developer` (dark, monospace). Slide colors come from `--slide-*` CSS variables; the named palettes are independent of the site's light/dark mode. Mermaid diagrams and syntax highlighting inside a deck follow the slide theme too (light slides always use the light code palette, `dark`/`developer` slides the dark one, `auto` swaps with the site theme).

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

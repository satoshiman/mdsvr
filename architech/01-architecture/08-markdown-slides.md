---
title: "Markdown Slides"
description: "Đặc tả đề xuất cho tính năng nhúng presentation vào tài liệu Markdown/MDX: cú pháp, layout, transition, speaker notes, theme và tác động kiến trúc."
---

# Markdown Slides

- **Trạng thái:** Proposed (chưa phải contract triển khai), quyết định ghi tại [ADR-0010](../02-adr/0010-markdown-slides.md)
- **Phạm vi:** Renderer Markdown/MDX, template client script, settings, validator, search index, static export
- **Định hướng:** Viết một lần bằng Markdown, đọc như tài liệu hoặc trình chiếu như slide.

Markdown Slides cho phép nhúng một presentation vào trang tài liệu bằng fenced block `slide`. Presentation là một content block giống `quiz`, `tabs` hay `mermaid`: được render phía server, dùng lại pipeline Markdown hiện có và chỉ cần một client script nhỏ cho điều hướng.

## Mục tiêu kiến trúc

1. Markdown là nguồn nội dung duy nhất; không có định dạng file slide riêng.
2. Presentation là component nhúng trong trang, không phải route hay loại tài liệu mới.
3. Tái sử dụng markdown-it, MDX pipeline, highlight, math, Mermaid và content blocks hiện có.
4. Render phía server, hoạt động như nhau ở dynamic server và static export ([ADR-0003](../02-adr/0003-server-side-rendering.md), [ADR-0007](../02-adr/0007-unify-page-rendering-pipeline.md)).
5. Progressive enhancement: không có JavaScript thì slide vẫn đọc được dưới dạng danh sách.
6. Theme, layout và transition là ba trục độc lập.
7. Cú pháp mở rộng bằng HTML comment để source vẫn sạch khi xem trên GitHub ([ADR-0009](../02-adr/0009-github-compatible-source-format.md)).

## Phạm vi

Mức ưu tiên dùng MoSCoW: **Must** bắt buộc cho bản phát hành đầu, **Should** nên có nếu không làm chậm release, **Could** làm khi còn thời gian.

| Nhóm | Tính năng | Ưu tiên |
| --- | --- | --- |
| Cú pháp | Fence `slide`, separator `---`, attribute trên fence | Must |
| Cú pháp | Slide directive `<!-- slide ... -->` để override theo từng slide | Must |
| Layout | Layout mặc định cấp presentation, override cấp slide | Must |
| Layout | 10 layout tích hợp và slot `<!-- slot ... -->` | Must |
| Transition | Transition mặc định cấp presentation, override cấp slide | Must |
| Transition | Tôn trọng `prefers-reduced-motion` | Must |
| Speaker notes | Marker `<!-- notes -->`, presenter view, inline notes panel | Must |
| Speaker notes | Policy `auto`/`include`/`strip` trong settings | Must |
| Theme | 5 theme tích hợp dùng semantic tokens | Must |
| UI | Nút điều hướng, bàn phím, counter, fullscreen, responsive | Must |
| UI | Fallback không JS và chế độ xem danh sách (list view) | Must |
| UI | Deep link tới slide qua URL hash | Should |
| UI | Progress bar, footer chạy (`footer`), số trang trên slide | Should |
| Tích hợp | Settings `slides` cấp site, validator rules, search index | Must |
| Tích hợp | MDX parity | Must |
| Xuất bản | Print stylesheet (in/lưu PDF từ trình duyệt, mỗi slide một trang) | Should |
| Tương tác | Swipe trên thiết bị cảm ứng | Should |
| Tương tác | Overview grid (phím `O`) | Could |

### Ngoài phạm vi

- Theme riêng cho từng slide (theme vẫn ở cấp presentation).
- Background ảnh/màu riêng từng slide.
- Fragment (hiện dần nội dung trong một slide).
- Vertical/nested slides, `slide` lồng `slide`.
- Custom layout, custom theme hoặc plugin từ npm.
- Export PDF/PPTX bằng CLI, trình chỉnh sửa trực quan.
- Đồng bộ trình chiếu giữa nhiều thiết bị qua mạng.

## Cú pháp

### Cấu trúc cơ bản

`slide` fence tạo một presentation. `---` trên một dòng riêng tách các slide.

`````md
# Bài viết thông thường

Đoạn này render như Markdown bình thường.

````slide theme="academic" ratio="16:9" transition="slide"
# Giới thiệu

Chào mừng đến với bài trình bày.

---

# Quy trình huấn luyện

```mermaid
flowchart LR
    A["Input"] --> B["Model"] --> C["Loss"]
```
````
`````

> [!IMPORTANT]
> Theo CommonMark, fence đóng là dòng có cùng ký tự và **ít nhất cùng độ dài** với fence mở. Nếu presentation chứa code block hoặc Mermaid, fence `slide` phải dài hơn fence bên trong (ví dụ ` ```` ` hoặc `~~~`). Dùng ` ``` ` cho cả hai sẽ đóng presentation sớm. Validator phải phát hiện trường hợp này.

### Quy tắc tách slide

- Separator là dòng chỉ gồm `---` (cho phép khoảng trắng hai bên), ở cấp block của nội dung presentation.
- Không tách `---` nằm trong fenced code block lồng bên trong; dùng lại logic của `src/markdown-fences.ts`.
- Separator đứng ngay sau một dòng văn bản (ví dụ `Tiêu đề` rồi `---`) là setext heading trong Markdown thường. Trong `slide` nó vẫn là separator; validator cảnh báo và khuyến nghị để dòng trống trước và sau separator.
- Separator ở đầu hoặc cuối presentation được bỏ qua. Slide rỗng bị loại và validator cảnh báo.
- Không tự động chia slide theo heading hay độ dài nội dung.
- Slide không bắt buộc có heading.

### Grammar attribute

Fence attribute và slide directive dùng chung một grammar để chỉ cần một parser:

```text
attributes := (name "=" value)*
name       := [a-z][a-z0-9-]*
value      := '"' [^"]* '"' | [A-Za-z0-9:._-]+
```

Trong markdown-it, attribute nằm ở phần còn lại của `token.info` sau tên ngôn ngữ; trong MDX, chúng nằm ở `node.meta` của mdast `code` node.

### Attribute cấp presentation

| Attribute | Giá trị | Mặc định | Mô tả |
| --- | --- | --- | --- |
| `theme` | `academic`, `dark`, `editorial`, `corporate`, `developer` | `academic` | Theme cho toàn presentation |
| `ratio` | `16:9`, `4:3` | `16:9` | Tỷ lệ khung hình |
| `layout` | Tên layout tích hợp | `default` | Layout mặc định cho mọi slide |
| `transition` | `none`, `fade`, `slide`, `zoom` | `slide` | Transition mặc định |
| `id` | Slug `[a-z0-9-]+` | `slides-N` | ID ổn định cho deep link |
| `title` | Chuỗi | Heading đầu tiên | Nhãn accessible và tiêu đề presenter view |
| `footer` | Chuỗi | Không có | Dòng chữ chạy ở chân mọi slide |
| `numbers` | `true`, `false` | `false` | Hiện số trang trong khung slide |

Giá trị mặc định có thể bị ghi đè ở cấp site bằng settings (xem [Settings](#settings)).

### Slide directive

Dòng không trống đầu tiên của một slide có thể là directive để override cấu hình cho riêng slide đó:

```md
<!-- slide layout="two-cols" transition="zoom" -->
# So sánh hai phương án
```

| Attribute | Override được | Ghi chú |
| --- | --- | --- |
| `layout` | Có | Tên layout tích hợp |
| `transition` | Có | Transition khi **đi vào** slide này |
| `split` | Có | Chỉ áp dụng cho `two-cols` |
| `numbers` | Có | Ẩn số trang ở slide bìa chẳng hạn |
| `theme`, `ratio` | Không | Giữ ở cấp presentation |

Directive ở vị trí khác trong slide được xem là HTML comment thường và validator cảnh báo.

### Thứ tự ưu tiên cấu hình

```mermaid
flowchart LR
    directive["Slide directive"] --> fence["Fence attribute"]
    fence --> settings["settings.json slides"]
    settings --> builtin["Default tích hợp"]
```

Giá trị đầu tiên hợp lệ từ trái sang phải được dùng. Giá trị không hợp lệ bị bỏ qua (rơi xuống cấp kế tiếp), không làm hỏng presentation; validator báo lỗi chi tiết.

## Layout system

### Mô hình

- **Theme:** màu, font, typography, trang trí.
- **Layout:** cách bố trí các vùng nội dung (slot) trong khung slide.
- **Content:** Markdown của slide.

Mỗi layout khai báo danh sách slot. Nội dung trước marker slot đầu tiên thuộc slot `default`. Marker slot chia phần còn lại:

```md
<!-- slide layout="two-cols" -->
# Monolith hay Microservices?

<!-- slot left -->
- Triển khai đơn giản
- Một codebase

<!-- slot right -->
- Scale độc lập
- Vận hành phức tạp hơn
```

Quy tắc slot:

- Marker là dòng HTML comment `<!-- slot <name> -->` ở cấp block, ngoài code fence.
- Slot không có trong layout: nội dung được nối vào `default`, validator cảnh báo.
- Slot khai báo hai lần: nội dung được nối theo thứ tự xuất hiện, validator cảnh báo.
- Slot bị bỏ trống: vùng đó render rỗng, không lỗi.
- Mỗi slot được render bằng renderer Markdown như một fragment độc lập.

### Layout tích hợp

| Layout | Slot | Bố cục | Trường hợp dùng |
| --- | --- | --- | --- |
| `default` | `default` | Nội dung chảy từ trên xuống | Phần lớn slide |
| `cover` | `default` | Căn giữa, heading đầu tiên cỡ tiêu đề lớn | Slide mở đầu |
| `section` | `default` | Heading lớn căn giữa, nền nhấn | Mở đầu một phần |
| `center` | `default` | Căn giữa theo cả hai trục | Một ý, một hình, một công thức |
| `two-cols` | `default`, `left`, `right` | `default` là header full-width, bên dưới chia 2 cột | So sánh, text và code |
| `three-cols` | `default`, `left`, `middle`, `right` | `default` là header, bên dưới chia 3 cột | Ba lựa chọn, ba bước |
| `image-left` | `default`, `media` | `media` chiếm nửa trái, `default` nửa phải | Hình minh họa kèm giải thích |
| `image-right` | `default`, `media` | `media` nửa phải, `default` nửa trái | Như trên, đảo vị trí |
| `quote` | `default` | Blockquote cỡ lớn, phần attribution nhỏ | Trích dẫn |
| `full` | `default` | Không padding, nội dung chiếm toàn khung | Diagram lớn, code dài, ảnh tràn |

Ghi chú:

- `two-cols` nhận `split="1:1"` (mặc định), `"2:1"` hoặc `"1:2"`.
- Slot `media` chứa Markdown bất kỳ (ảnh, Mermaid, code), không dùng attribute URL. Nhờ vậy ảnh vẫn đi qua link transform của static export và chính sách URL hiện tại.
- "Header" trong layout nhiều cột chính là slot `default`, nên không cần layout `header` riêng.
- Không suy luận layout từ nội dung.

### Khung slide cố định

Slide được dàn trang trên một canvas logic cố định rồi scale đồng đều bằng CSS `transform`:

| Ratio | Canvas logic |
| --- | --- |
| `16:9` | 1280 × 720 |
| `4:3` | 1024 × 768 |

Cách này giữ bố cục layout nhất quán ở mọi kích thước màn hình, kể cả fullscreen và presenter view. Cột không bị stack lại trên màn hình hẹp; người đọc trên mobile có thể chuyển sang list view.

### Overflow

Không được âm thầm cắt nội dung. Khi nội dung vượt khung:

1. Slide content cho phép cuộn dọc bên trong khung.
2. Slide được đánh dấu `data-overflow` và hiện chỉ báo nhỏ ở chế độ dynamic server để tác giả nhận biết.
3. Không tự động thu nhỏ font trong bản đầu tiên.

## Transition

Transition khai báo một lần ở fence áp dụng cho toàn presentation; slide directive có thể override cho riêng slide.

| Tên | Hiệu ứng | Thuộc tính animate |
| --- | --- | --- |
| `none` | Chuyển ngay | Không có |
| `fade` | Mờ dần vào | `opacity` |
| `slide` | Trượt ngang, đảo hướng khi lùi | `transform: translateX` |
| `zoom` | Phóng nhẹ từ 0.92 kèm mờ dần | `transform: scale`, `opacity` |

Quy tắc:

- Transition của slide **đích** quyết định hiệu ứng, cả khi tiến và lùi.
- Chỉ animate `transform` và `opacity` để chạy trên compositor; không animate layout property.
- Thời lượng lấy từ token `--slide-transition-duration` (mặc định `300ms`) và easing `--slide-transition-easing`; theme có thể chỉnh.
- `prefers-reduced-motion: reduce` buộc mọi transition thành `none`.
- Nhảy xa (`Home`, `End`, deep link) chỉ chạy một transition từ slide hiện tại tới đích.
- Bấm liên tục khi transition đang chạy: hoàn tất ngay transition hiện tại rồi chuyển tiếp, không xếp hàng animation.

## Speaker notes

### Cú pháp

Marker `<!-- notes -->` mở phần ghi chú. Mọi nội dung sau marker tới hết slide là notes, viết bằng Markdown:

```md
# Kết quả quý 3

- Doanh thu tăng 18%

<!-- notes -->
Nhấn mạnh **nguyên nhân** là kênh đối tác.
Dự kiến 2 phút cho slide này.
```

Quy tắc:

- Notes phải là phần cuối của slide; marker slot xuất hiện sau `<!-- notes -->` bị xem là một phần của notes và validator cảnh báo.
- Notes không xuất hiện trên khung slide, trong page TOC, list view hay bản in.
- Notes được render qua cùng Markdown renderer (hỗ trợ bold, list, code, math).

### Presenter view

- Mở bằng phím `S` hoặc nút Presenter trên thanh điều khiển.
- Mở cửa sổ mới cùng URL trang với query `?presenter=<deck-id>`. Router đã bỏ query string khi resolve file, nên không cần route mới và cách này chạy cả trên static hosting.
- Hiển thị: slide hiện tại, slide kế tiếp, notes, số thứ tự, đồng hồ, bộ đếm thời gian (start, pause, reset).
- Hai cửa sổ đồng bộ hai chiều qua `BroadcastChannel`, kênh đặt tên theo pathname và deck id. Điều hướng ở cửa sổ nào cũng cập nhật cửa sổ còn lại.
- Popup bị chặn hoặc trình duyệt không hỗ trợ `BroadcastChannel`: dùng inline notes panel.

### Inline notes panel

Phím `N` bật/tắt panel hiển thị notes của slide hiện tại ngay dưới khung slide (ngoài canvas). Hữu ích khi trình chiếu bằng một màn hình hoặc khi ôn bài.

### Policy và quyền riêng tư

Notes nằm trong HTML gửi tới trình duyệt nên **không phải nội dung bí mật**. Settings `slides.notes` kiểm soát việc này:

| Giá trị | Hành vi |
| --- | --- |
| `auto` | Mặc định. Dynamic serve giữ notes; static export loại notes |
| `include` | Luôn render notes vào HTML (ẩn), kể cả static export |
| `strip` | Luôn loại notes khỏi output; phím `S`/`N` bị vô hiệu |

Lý do chọn `auto`: dynamic serve thường là môi trường tác giả tập dượt hoặc trình chiếu, còn static export thường được deploy công khai. Muốn dùng presenter view trên site đã deploy thì đặt `include`.

Tài liệu người dùng phải nêu rõ điều này. Search index luôn loại notes ở mọi policy.

## Theme system

Theme định nghĩa ngôn ngữ thiết kế, không quyết định cấu trúc nội dung hay layout. Theme chịu trách nhiệm về bảng màu, font, typography, khoảng cách, nền, viền, bo góc, đổ bóng, giao diện code block và thời lượng transition.

### Theme tích hợp

| Theme | Định hướng | Trường hợp dùng |
| --- | --- | --- |
| `academic` | Sáng, tối giản, dễ đọc | Bài giảng, toán học, nghiên cứu |
| `dark` | Nền tối, tương phản cao | AI, kỹ thuật, technical talk |
| `editorial` | Tập trung typography | Storytelling, giáo dục |
| `corporate` | Chuyên nghiệp, nhất quán | Báo cáo, kinh doanh |
| `developer` | Tập trung code, monospace | Programming, tutorial |

Theme của presentation độc lập với light/dark mode của site (`appearance.defaultTheme`). Mermaid trong slide đọc biến `--pele-*`, nên mỗi theme slide phải map các biến này để diagram khớp màu.

### Semantic tokens

| Nhóm | Token |
| --- | --- |
| Màu | `--slide-bg`, `--slide-fg`, `--slide-muted`, `--slide-accent` |
| Bề mặt | `--slide-surface`, `--slide-border` |
| Typography | `--slide-font-heading`, `--slide-font-body`, `--slide-font-code` |
| Cỡ chữ | `--slide-title-size`, `--slide-heading-size`, `--slide-body-size` |
| Khoảng cách | `--slide-padding`, `--slide-gap`, `--slide-content-width` |
| Trang trí | `--slide-radius`, `--slide-shadow` |
| Code | `--slide-code-bg`, `--slide-code-fg` |
| Chuyển động | `--slide-transition-duration`, `--slide-transition-easing` |

Theme được áp dụng bằng class `mdsvr-slide-theme-<name>`. Token thiếu dùng giá trị mặc định của renderer; theme không tồn tại rơi về `academic`. Mọi CSS nằm dưới namespace `.mdsvr-presentation` để không ảnh hưởng trang bên ngoài.

## Nội dung được hỗ trợ trong slide

Mỗi slot là một Markdown fragment dùng chung khả năng render với trang thường: heading, văn bản, list, link, ảnh, table, blockquote, code có highlight, Mermaid, math, callout, `==highlight==`, cloze inline và HTML theo [policy nội dung tin cậy](../02-adr/0008-trusted-content-policy.md).

Content block tương tác (`quiz`, `tabs`, `flashcard`, `timeline`, `cloze`) được phép. Deck không xử lý phím điều hướng khi focus nằm trong các component này.

## Presentation UI

### Thanh điều khiển

- Nút slide trước/sau, counter dạng `2 / 8`, progress bar.
- Nút fullscreen, nút Presenter (ẩn khi notes bị loại khỏi output), nút chuyển list view.
- Thanh điều khiển nằm ngoài canvas hoặc tự ẩn khi fullscreen, không che nội dung.

### Bàn phím

Deck chỉ nhận phím khi focus nằm trong presentation hoặc khi đang fullscreen. Không xử lý phím khi focus ở `input`, `textarea`, `[contenteditable]` hoặc component tương tác lồng bên trong.

| Phím | Hành vi |
| --- | --- |
| `ArrowRight`, `ArrowDown`, `Space`, `PageDown` | Slide tiếp theo |
| `ArrowLeft`, `ArrowUp`, `Shift+Space`, `PageUp` | Slide trước |
| `Home`, `End` | Slide đầu, slide cuối |
| `F` | Bật/tắt fullscreen |
| `Escape` | Thoát fullscreen |
| `S` | Mở presenter view |
| `N` | Bật/tắt inline notes panel |
| `O` | Overview grid (Could) |

`Escape` hiện đang được lắng nghe ở cấp `document` cho fullscreen của Mermaid và code block. Handler của deck phải kiểm tra container fullscreen nào đang active để không đóng nhầm.

### Hành vi điều hướng

- Không vượt quá slide đầu/cuối.
- Thoát fullscreen giữ nguyên slide hiện tại.
- Nhiều presentation trong một trang có state độc lập.
- Deep link `#<deck-id>-<n>` mở đúng slide khi tải trang; khi điều hướng, hash được cập nhật bằng `history.replaceState` để không làm phình history.

### List view và fallback không JS

HTML server render chứa mọi slide theo thứ tự. Khi chưa có JavaScript, slide hiển thị xếp chồng như một danh sách có đánh số. Client script chuyển sang chế độ deck. Người dùng có thể quay lại list view bằng nút trên thanh điều khiển. Print stylesheet dùng cùng cấu trúc: mỗi slide một trang ngang, ẩn điều khiển và notes.

### Accessibility

- Container: `role="region"`, `aria-roledescription="carousel"`, `aria-label` theo `title`.
- Mỗi slide: `role="group"`, `aria-roledescription="slide"`, `aria-label="3 / 8"`; slide không active có `inert` và `aria-hidden`.
- Counter dùng `aria-live="polite"`.
- Nút có nhãn accessible; theme tích hợp đạt tương phản WCAG AA.

## Tích hợp với hệ thống hiện có

### Luồng xử lý

```mermaid
flowchart TD
    source["Markdown hoặc MDX"] --> detect{"Fence slide?"}
    detect -->|Không| normal["Pipeline hiện tại"]
    detect -->|Có| attrs["Parse attribute"]
    attrs --> split["Tách slide theo ---"]
    split --> directive["Đọc slide directive"]
    directive --> slots["Tách slot và notes"]
    slots --> render["Render từng fragment bằng renderer hiện có"]
    render --> resolve["Resolve theme, layout, transition"]
    resolve --> html["HTML presentation SSR"]
    html --> client["Client script: deck, transition, presenter"]
```

### Tác động module

| Module | Thay đổi |
| --- | --- |
| `src/renderer/slides.ts` (mới) | Parse attribute, tách slide, directive, slot, notes; trả model độc lập pipeline |
| `src/renderer/markdown.ts` | Nhánh `lang === "slide"` trong `highlight`, giống `quiz`/`tabs` |
| `src/renderer/mdx.ts` | Remark transform map `code` node `slide` thành component, gating qua `mdx.components` |
| `src/renderer/toc.ts` | Bỏ heading bên trong presentation khỏi page TOC |
| `src/template/index.ts` | CSS và client script, chỉ chèn khi trang có presentation |
| `src/settings/schema.ts` | `SlidesSchema` mới |
| `src/validator/index.ts` | Rule cho `slide` fence (xem bên dưới) |
| `src/generators/search-index.ts` | Index text của slide, loại notes |
| `src/link-transform.ts` | Không đổi; ảnh trong slot đi qua transform sẵn có |

### Heading ID

Slide được render tách khỏi phần còn lại của trang, nên heading trong slide có thể trùng `id` với heading ngoài presentation. Renderer phải gắn prefix `<deck-id>-<n>-` cho heading id trong slide và không đưa chúng vào TOC.

### Settings

`SlidesSchema` được validate bằng Zod và có default đầy đủ ([ADR-0002](../02-adr/0002-optional-zod-validated-settings.md)):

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

Khi `enabled` là `false`, fence `slide` render như code block thường. Thay đổi settings này phải được phản ánh trong settings hash của export state.

### Validator

`--validate-md` bổ sung các rule:

| Rule | Mức |
| --- | --- |
| Fence `slide` bị đóng sớm bởi fence lồng cùng độ dài | Error |
| `theme`, `ratio`, `layout`, `transition`, `split` không hợp lệ | Error |
| Attribute không xác định | Warning |
| Slot không thuộc layout, slot trùng | Warning |
| Directive không ở dòng đầu slide | Warning |
| Nội dung sau `<!-- notes -->` chứa marker slot | Warning |
| Slide rỗng | Warning |
| Separator ngay sau dòng văn bản (nhập nhằng setext) | Warning |

Autofix chỉ xử lý trường hợp an toàn: thêm dòng trống quanh separator và tăng độ dài fence `slide`.

## An toàn và tương thích

- Tài liệu không có fence `slide` render không đổi.
- Code fence thông thường không bị nhận nhầm là presentation.
- Attribute là enum whitelist hoặc slug; không có attribute `style`, `class` hay URL tự do.
- Không thực thi JavaScript từ nội dung slide; HTML giữ nguyên policy hiện tại.
- Presentation lỗi render thành `.content-block-error` như content block khác, không làm hỏng trang.
- Client script và CSS chỉ tải khi trang có presentation.
- Trên GitHub, fence `slide` hiện như code block; directive, slot và notes là HTML comment nên không gây nhiễu khi render Markdown thường.

## Tiêu chí nghiệm thu

### Parser và cú pháp

- [ ] Nhận diện fence `slide` ở cả `.md` và `.mdx`.
- [ ] Tách slide đúng, không tách `---` trong code fence lồng.
- [ ] Đọc attribute, directive, slot, notes theo grammar chung.
- [ ] Thứ tự ưu tiên directive, fence, settings, default đúng; giá trị lỗi rơi xuống cấp kế tiếp.
- [ ] Nhiều presentation trong một trang có id và state độc lập.

### Layout

- [ ] 10 layout tích hợp render đúng slot.
- [ ] Layout override theo từng slide.
- [ ] `split` của `two-cols` hoạt động.
- [ ] Canvas giữ tỷ lệ khi resize và fullscreen.
- [ ] Overflow cuộn được, không mất nội dung.

### Transition

- [ ] 4 transition hoạt động; mặc định cấp presentation, override cấp slide.
- [ ] `slide` đảo hướng khi lùi.
- [ ] `prefers-reduced-motion` tắt transition.
- [ ] Bấm liên tục không xếp hàng animation.

### Speaker notes

- [ ] Notes không xuất hiện trên slide, TOC, search index, list view, bản in.
- [ ] Presenter view đồng bộ hai chiều, có slide kế tiếp và timer.
- [ ] Fallback inline panel khi popup bị chặn.
- [ ] `notes: "auto"` giữ notes ở dynamic serve, loại khỏi static export.
- [ ] `notes: "strip"` loại notes khỏi HTML output ở mọi mode.

### Theme, UI và tích hợp

- [ ] 5 theme dùng chung semantic tokens, fallback về `academic`.
- [ ] Mermaid trong slide khớp màu theme.
- [ ] Phím tắt không xung đột với input và component tương tác.
- [ ] Fallback không JS hiển thị list view.
- [ ] Output dynamic và static export giống nhau.
- [ ] Validator báo đủ các rule đã liệt kê.

## Lộ trình

| Giai đoạn | Nội dung |
| --- | --- |
| v1 | Toàn bộ mục Must và Should ở trên |
| v1.1 | Fragment, background từng slide, overview grid, tự co font khi overflow |
| Sau đó | Custom theme bằng CSS, vertical slides, export PDF bằng CLI, export PPTX |

## Quyết định đã chốt

1. Transition mặc định là `slide`.
2. Policy notes mặc định là `auto`: giữ ở dynamic serve, loại ở static export.
3. Không có attribute `class` ở bản đầu; tinh chỉnh giao diện chờ custom theme.
4. Quyết định được ghi tại [ADR-0010](../02-adr/0010-markdown-slides.md).

## Liên quan

- [Luồng HTTP và render](./03-request-rendering-flow.md)
- [Cấu hình và dữ liệu](./05-configuration-and-data.md)
- [Mô hình bảo mật](./06-security-model.md)
- [ADR-0003: Render phía server](../02-adr/0003-server-side-rendering.md)
- [ADR-0009: Source content tương thích GitHub](../02-adr/0009-github-compatible-source-format.md)
- [ADR-0010: Markdown Slides](../02-adr/0010-markdown-slides.md)

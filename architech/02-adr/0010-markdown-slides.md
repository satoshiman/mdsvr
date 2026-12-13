---
title: "ADR-0010: Markdown Slides dưới dạng content block"
description: "Đề xuất nhúng presentation vào tài liệu bằng fence slide, render phía server, với layout, transition và speaker notes khai báo bằng HTML comment."
---

# ADR-0010: Markdown Slides dưới dạng content block

- **Trạng thái:** Proposed
- **Ngày đề xuất:** 2026-12-13
- **Phạm vi:** Renderer Markdown/MDX, template client script, settings, validator, search index, static export

## Bối cảnh

Tác giả muốn trình chiếu một phần tài liệu mà không phải duy trì file slide riêng bằng công cụ khác. mdsvr đã có các content block dựa trên fence (`quiz`, `tabs`, `flashcard`, `timeline`, `cloze`, `mermaid`) được render phía server và dùng chung cho markdown-it lẫn MDX. Bản nháp spec ban đầu chỉ có cú pháp tối thiểu, chưa trả lời cách đổi layout theo từng slide, transition và speaker notes.

Chi tiết cú pháp và hành vi nằm ở [Markdown Slides](../01-architecture/08-markdown-slides.md). ADR này ghi lại các lựa chọn kiến trúc.

## Động lực

- Markdown vẫn là nguồn nội dung duy nhất.
- Output giống nhau giữa dynamic server và static export.
- Source vẫn đọc được trên GitHub ([ADR-0009](./0009-github-compatible-source-format.md)).
- Không mở thêm bề mặt XSS ngoài [policy nội dung tin cậy](./0008-trusted-content-policy.md).
- Đủ dùng cho bài giảng và technical talk mà không cần plugin.

## Các phương án

### Vị trí presentation

1. File slide riêng (ví dụ `*.slides.md`) với route riêng.
2. Frontmatter `slides: true` biến cả trang thành deck.
3. Fence `slide` nhúng trong trang, là một content block.

### Cú pháp cấu hình theo từng slide

1. YAML frontmatter đầu mỗi slide (kiểu Slidev): dễ nhầm với separator `---`.
2. Cú pháp riêng như `::left::` hoặc `:::`: hiện thành rác trên GitHub và đụng cú pháp callout `:::note`.
3. HTML comment (`<!-- slide ... -->`, `<!-- slot ... -->`, `<!-- notes -->`): vô hình khi render Markdown thường, không đụng cú pháp hiện có.

### Layout

1. Một layout chung cho mọi slide.
2. Suy luận layout từ nội dung.
3. Layout mặc định cấp presentation, override cấp slide, nội dung chia vùng bằng slot có tên.

## Quyết định

Đề xuất chọn:

1. **Fence `slide` nhúng trong trang.** Dispatch như content block khác trong `highlight` của markdown-it và remark transform của MDX. Không thêm route.
2. **HTML comment cho cấu hình theo slide**, dùng chung grammar attribute `name="value"` với dòng mở fence để chỉ cần một parser.
3. **Layout hai cấp với slot có tên.** 10 layout tích hợp: `default`, `cover`, `section`, `center`, `two-cols`, `three-cols`, `image-left`, `image-right`, `quote`, `full`. Slide dàn trên canvas logic cố định (1280 × 720 hoặc 1024 × 768) rồi scale đồng đều.
4. **Transition hai cấp**, mặc định `slide`. Chỉ animate `transform` và `opacity`; `prefers-reduced-motion` tắt mọi transition.
5. **Speaker notes sau `<!-- notes -->`**, presenter view là cùng URL với query `?presenter=<deck-id>`, đồng bộ qua `BroadcastChannel`. Policy mặc định `auto`: giữ notes ở dynamic serve, loại ở static export.
6. **Theme chỉ ở cấp presentation**, dùng semantic CSS tokens, namespace `.mdsvr-presentation`.
7. **Progressive enhancement**: HTML server render chứa mọi slide; không có JavaScript thì hiển thị dạng danh sách.
8. **Không có attribute `class`, `style` hay URL tự do** ở bản đầu. Mọi attribute là enum whitelist hoặc slug.
9. **Cấu hình site** qua `SlidesSchema` Zod với default đầy đủ; thứ tự ưu tiên: slide directive, fence attribute, settings, default tích hợp.

## Hệ quả dự kiến

### Tích cực

- Không có định dạng hay route mới; deck hưởng toàn bộ renderer, highlight, math, Mermaid và link transform hiện có.
- Source sạch trên GitHub; fence `slide` hiện như code block, comment không hiện.
- Canvas cố định giúp layout dự đoán được ở mọi màn hình và trong presenter view.
- `auto` tránh lộ notes trên site public theo mặc định mà vẫn tiện khi tập dượt local.

### Tiêu cực

- Fence `slide` chứa code block phải dài hơn fence bên trong (theo CommonMark); tác giả dễ quên, cần validator bắt lỗi.
- `---` ngay sau dòng văn bản là setext heading ở Markdown thường nhưng là separator trong `slide`.
- Heading trong slide cần prefix id và loại khỏi TOC, thêm điều kiện đặc biệt cho `toc.ts`.
- Client script mới phải chia sẻ `document` keydown với fullscreen của Mermaid và code block.
- Canvas scale đồng đều làm chữ nhỏ trên mobile; người đọc phải chuyển sang list view.
- Notes không bao giờ là bí mật khi đã nằm trong HTML; cần tài liệu hóa rõ.

## Kế hoạch thực thi

1. Viết `src/renderer/slides.ts`: parse attribute, tách slide, directive, slot, notes; unit test thuần.
2. Nối vào markdown-it và MDX; parity test hai pipeline.
3. Thêm `SlidesSchema`, settings hash và notes policy theo mode.
4. Template: CSS theme/layout/transition và client script, chỉ chèn khi trang có deck.
5. TOC, search index (loại notes), validator rules và autofix an toàn.
6. Presenter view, inline notes panel, print stylesheet.
7. Tài liệu người dùng trong `docs/` và demo trong `docs-for-test/`.

## Tiêu chí chấp nhận

ADR chuyển sang Accepted khi các tiêu chí nghiệm thu trong [Markdown Slides](../01-architecture/08-markdown-slides.md#tiêu-chí-nghiệm-thu) đạt, output dynamic và static export giống nhau (trừ notes theo policy `auto`), và `npm test` xanh.

## Liên quan

- [Markdown Slides](../01-architecture/08-markdown-slides.md)
- [ADR-0003: Render phía server](./0003-server-side-rendering.md)
- [ADR-0007: Hợp nhất page-rendering pipeline](./0007-unify-page-rendering-pipeline.md)
- [ADR-0008: Policy nội dung tin cậy](./0008-trusted-content-policy.md)
- [ADR-0009: Source content tương thích GitHub](./0009-github-compatible-source-format.md)

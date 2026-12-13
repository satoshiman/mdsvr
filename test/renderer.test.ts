import { describe, it } from "node:test";
import assert from "node:assert";
import { renderMarkdown } from "../src/renderer/markdown.js";
import { renderMdx } from "../src/renderer/mdx.js";
import { renderPage } from "../src/template/index.js";
import { SettingsSchema, type Settings } from "../src/settings/index.js";

describe("renderer", () => {
  const settings: Settings = {
    files: {
      extensions: {
        serve: [".md"],
        block: [],
        hidden: [],
      },
      indexFiles: [],
      ignorePatterns: [],
      staticFolders: [],
    },
    dirListing: {
      enabled: true,
      hideWhenReadme: false,
    },
    generate: {
      basePath: "",
      outputDir: "dist",
      cleanUrls: false,
    },
    navigation: {
      sidebar: {
        enabled: true,
        autoGenerate: true,
        showFileCount: false,
        collapsible: true,
        defaultOpen: true,
        depth: 2,
        docsOnly: false,
        orderBy: "alphabetical",
      },
      breadcrumbs: true,
      breadcrumbLabels: "title",
      prevNextLinks: true,
      tocEnabled: true,
      tocMaxDepth: 3,
      editOnGithub: {
        enabled: false,
        branch: "main",
        docsDir: "docs/",
      },
    },
    mdx: {
      enabled: false,
      components: {},
      remarkPlugins: [],
      rehypePlugins: [],
    },
    seo: {
      titleTemplate: "%s",
      noIndex: false,
      noIndexDirectoryPages: false,
      verification: {},
      generateSitemap: true,
      generateRobotsTxt: true,
      generateRssFeed: false,
      generateLlmsTxt: false,
      structuredData: true,
      twitterCard: "summary",
      og: {
        enabled: false,
        generateOnServe: false,
        template: "default",
        fontFamily: "system-ui",
        imageFormat: "png",
        colors: {
          background: "#ffffff",
          text: "#000000",
          accent: "#0969da",
        },
      },
    },
    site: {
      title: "Test",
      description: "Test",
      language: "en",
    },
    search: {
      enabled: true,
      placeholder: "Search",
      maxResults: 10,
    },
    appearance: {
      defaultTheme: "system",
      allowThemeToggle: true,
      accentColor: "#0969da",
      codeTheme: {
        light: "github",
        dark: "github-dark",
      },
      fontFamily: {},
    },
    footer: {
      text: "Test",
      links: [],
    },
    analytics: {
      customHead: [],
    },
    slides: {
      enabled: true,
      theme: "academic",
      ratio: "16:9",
      layout: "default",
      transition: "slide",
      fit: false,
      notes: "auto",
    },
  };

  it("renders basic markdown", () => {
    const md = "# Hello\n\nThis is **bold** and _italic_.";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes("<h1"));
    assert.ok(result.html.includes("Hello"));
    assert.ok(
      result.html.includes("<strong>bold</strong>") ||
        result.html.includes("<strong>"),
    );
    assert.ok(
      result.html.includes("<em>italic</em>") || result.html.includes("<em>"),
    );
  });

  it("renders code blocks", () => {
    const md = "```js\nconst x = 1;\n```";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes("<pre>"));
    assert.ok(result.html.includes("<code"));
  });

  it("renders code blocks with toolbar and raw source", () => {
    const md = "```js\nconst x = 1;\n```";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="code-block-container"'));
    assert.ok(result.html.includes('class="code-block-toolbar"'));
    assert.ok(
      result.html.includes('class="code-block-btn code-block-btn-copy"'),
    );
    assert.ok(
      result.html.includes('class="code-block-btn code-block-btn-wrap"'),
    );
    assert.ok(
      result.html.includes('class="code-block-btn code-block-btn-fullscreen"'),
    );
    // Raw source for copy lives in a data-code attribute, not a hidden <pre>
    assert.ok(result.html.includes('data-code="const x = 1;'));
    assert.ok(!result.html.includes('class="code-block-raw"'));
    // Valid HTML: no <pre><div> nesting
    assert.ok(!/<pre[^>]*>\s*<div/.test(result.html));
  });

  it("does not wrap the block markup in an extra <pre><code>", () => {
    // markdown-it's default fence/code_block rules wrap highlight() output in
    // <pre><code>. The wrapper div must be emitted verbatim — otherwise the
    // block gets double padding/background and invalid <div>-in-<pre> nesting.
    const fenced = renderMarkdown("```js\nconst x = 1;\n```", settings);
    assert.ok(!/<pre[^>]*>\s*<code[^>]*>\s*<div/.test(fenced.html));
    assert.strictEqual(
      (fenced.html.match(/<pre>/g) || []).length,
      1,
      "exactly one <pre> per fenced block",
    );

    const indented = renderMarkdown("    indented code\n", settings);
    assert.ok(!/<pre[^>]*>\s*<code[^>]*>\s*<div/.test(indented.html));
    assert.ok(indented.html.includes('class="code-block-container"'));
    assert.strictEqual(
      (indented.html.match(/<pre>/g) || []).length,
      1,
      "indented code also gets a single <pre>",
    );
  });

  it("auto-links URLs", () => {
    const md = "Visit https://example.com for more info.";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('href="https://example.com"'));
  });

  it("renders tables with a fullscreen control", () => {
    const md = "| a | b |\n|---|---|\n| 1 | 2 |";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="table-wrapper"'));
    assert.ok(result.html.includes('class="table-btn-fullscreen"'));
    assert.ok(result.html.includes('aria-label="Fullscreen table"'));
    assert.ok(result.html.includes("<table>"));
    assert.ok(result.html.includes("<tr>"));
  });

  it("extracts TOC with proper hierarchy", () => {
    const md = "# H1\n\n## H2-1\n\n### H3-1\n\n## H2-2\n\n### H3-2";
    const result = renderMarkdown(md, settings);
    assert.ok(result.toc.length === 5);
    assert.strictEqual(result.toc[0].level, 1);
    assert.strictEqual(result.toc[0].text, "H1");
    assert.strictEqual(result.toc[1].level, 2);
    assert.strictEqual(result.toc[1].text, "H2-1");
    assert.strictEqual(result.toc[2].level, 3);
    assert.strictEqual(result.toc[2].text, "H3-1");
    assert.strictEqual(result.toc[3].level, 2);
    assert.strictEqual(result.toc[3].text, "H2-2");
    assert.strictEqual(result.toc[4].level, 3);
    assert.strictEqual(result.toc[4].text, "H3-2");
  });

  it("extracts TOC entries for headings containing inline markup", () => {
    const md = "# Title $x^2$\n\n## Heading with `code`\n\n## Plain";
    const result = renderMarkdown(md, settings);
    assert.deepStrictEqual(
      result.toc.map((t) => t.text),
      ["Title x^2", "Heading with code", "Plain"],
    );
    // `html` keeps the rendered inline markup so the TOC sidebar can show
    // math/code instead of raw source.
    assert.match(result.toc[0].html!, /class="katex"/);
    assert.match(result.toc[1].html!, /<code>code<\/code>/);
    assert.strictEqual(result.toc[2].html, "Plain");
  });

  it("extracts TOC entries from MDX headings", async () => {
    const mdxSettings = SettingsSchema.parse({});
    const result = await renderMdx(
      "# One\n\n## Two $a+b$\n\n## Three",
      mdxSettings,
    );
    // MDX headings wrap text in an autolink anchor — the TOC must still
    // capture them, with math reduced to its TeX source.
    assert.deepStrictEqual(
      result.toc.map((t) => t.text),
      ["One", "Two a+b", "Three"],
    );
    // The aria-hidden autolink icon is stripped from `html`, KaTeX is kept.
    assert.match(result.toc[1].html!, /class="katex"/);
    assert.ok(!result.toc[1].html!.includes("icon-link"));
    assert.ok(!result.toc[1].html!.includes("</a>"));
  });

  it("renders MDX code blocks with highlighting and toolbar", async () => {
    const mdxSettings = SettingsSchema.parse({});
    const result = await renderMdx("```bash\nnpm install x\n```", mdxSettings);
    assert.ok(result.html.includes("code-block-wrapper"));
    assert.ok(result.html.includes("hljs"));
  });

  it("wraps MDX tables and converts GitHub callouts", async () => {
    const mdxSettings = SettingsSchema.parse({});
    const result = await renderMdx(
      "> [!NOTE]\n> hi\n\n| a | b |\n|---|---|\n| 1 | 2 |",
      mdxSettings,
    );
    assert.ok(result.html.includes("callout callout-info"));
    assert.ok(result.html.includes("table-wrapper"));
  });

  it("renders all Tabs panels and a native details Accordion", async () => {
    const mdxSettings = SettingsSchema.parse({});
    const result = await renderMdx(
      '<Tabs items={["a","b"]}>\n<Tab>\n\nfirst\n\n</Tab>\n<Tab>\n\nsecond\n\n</Tab>\n</Tabs>\n\n' +
        '<Accordion title="Q">answer</Accordion>',
      mdxSettings,
    );
    assert.strictEqual(
      (result.html.match(/data-tab-panel/g) || []).length,
      2,
      "every tab panel must exist in the static markup",
    );
    assert.ok(result.html.includes(">second<") || result.html.includes("second"));
    assert.ok(result.html.includes('<details class="accordion">'));
    assert.ok(result.html.includes("accordion-content"));
  });

  it("passes raw <details>/<summary> through and styles them like accordions", async () => {
    const source =
      "<details>\n<summary>Title</summary>\n\nBody **text**.\n\n</details>";

    const md = renderMarkdown(source, settings);
    assert.ok(md.html.includes("<details>"));
    assert.ok(md.html.includes("<summary>Title</summary>"));
    assert.ok(md.html.includes("<strong>text</strong>"));

    const mdx = await renderMdx(source, SettingsSchema.parse({}));
    assert.ok(mdx.html.includes("<details>"));
    assert.ok(mdx.html.includes("<summary>"));

    const page = renderPage({
      title: "T",
      body: md.html,
      filePath: "/t",
      settings: SettingsSchema.parse({}),
      urlPath: "/t",
    });
    assert.ok(page.includes(".markdown-body details > summary"));
    assert.ok(page.includes(".markdown-body details[open]"));
  });

  it("renders inline markdown and math inside <summary> titles", () => {
    const source =
      "<details>\n<summary>Dùng `python -m pip` với $\\gamma = 1$ và **bold**</summary>\n\nBody.\n\n</details>";
    const md = renderMarkdown(source, settings);
    assert.match(
      md.html,
      /<summary>Dùng <code>python -m pip<\/code> với <span class="katex">/,
    );
    assert.match(md.html, /<\/span> và <strong>bold<\/strong><\/summary>/);
  });

  it("keeps raw HTML inside <summary> working", () => {
    const source =
      "<details>\n<summary>Dùng <code>x</code> và <strong>b</strong></summary>\n\nBody.\n\n</details>";
    const md = renderMarkdown(source, settings);
    assert.ok(
      md.html.includes(
        "<summary>Dùng <code>x</code> và <strong>b</strong></summary>",
      ),
    );
  });

  it("renders mermaid block to SVG with toolbar and source panel", () => {
    const md = "```mermaid\nflowchart TD\n  A --> B\n```";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="mermaid-container"'));
    assert.ok(result.html.includes('class="mermaid-toolbar"'));
    assert.ok(
      result.html.includes('class="mermaid-btn mermaid-btn-fullscreen"'),
    );
    assert.ok(result.html.includes('class="mermaid-btn mermaid-btn-code"'));
    assert.ok(result.html.includes('class="mermaid-source"'));
    // Rendered at render time via Pele, no client-side mermaid.js needed
    assert.ok(result.html.includes('class="pele'));
    assert.ok(result.html.includes("<svg"));
    assert.ok(result.html.includes("A --&gt; B"));
    assert.ok(!result.html.includes("data-mermaid-src"));
  });

  it("renders a mermaid error block for invalid diagram source", () => {
    const md = "```mermaid\nflowchart\n  A -->\n```";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="mermaid-error"'));
    assert.ok(result.html.includes('class="mermaid-container"'));
  });

  it("renders inline math with $...$", () => {
    const md = "The equation $\\sqrt{3x-1}+(1+x)^2$ is inline.";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="katex"'));
    assert.ok(!result.html.includes('class="katex-display"'));
  });

  it("renders inline math with $`...`$", () => {
    const md = "The equation $`\\sqrt{3x-1}+(1+x)^2`$ is inline.";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="katex"'));
    assert.ok(!result.html.includes("<code>"));
  });

  it("renders block math with $$...$$", () => {
    const md = "$$\n\\int_0^1 x^2 dx\n$$";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="math-block"'));
    assert.ok(result.html.includes("katex-display"));
  });

  it("renders single-line block math with $$...$$", () => {
    const md = "$$E = mc^2$$";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="math-block"'));
    assert.ok(result.html.includes("katex-display"));
  });

  it("renders math fenced code blocks", () => {
    const md = "```math\n\\frac{a}{b}\n```";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="math-block"'));
    assert.ok(result.html.includes("katex-display"));
    assert.ok(!result.html.includes('class="code-block-container"'));
  });

  it("does not treat escaped \\$ as math delimiter", () => {
    const md = "Costs \\$100 and \\$200 in total.";
    const result = renderMarkdown(md, settings);
    assert.ok(!result.html.includes('class="katex"'));
    assert.ok(result.html.includes("$100"));
  });

  it("does not treat dollar amounts as math", () => {
    const md = "Price is $5 to $10 range.";
    const result = renderMarkdown(md, settings);
    assert.ok(!result.html.includes('class="katex"'));
  });

  it("does not render math inside code blocks", () => {
    const md = "```\n$x + y$\n```";
    const result = renderMarkdown(md, settings);
    assert.ok(!result.html.includes('class="katex"'));
  });

  it("renders task list checkboxes", () => {
    const md = "- [x] Completed task\n- [ ] Incomplete task";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('class="task-list-item"'));
    assert.ok(result.html.includes('type="checkbox"'));
    assert.ok(result.html.includes("checked"));
    assert.ok(!result.html.includes("[x]"));
    assert.ok(!result.html.includes("[ ]"));
  });

  it("keeps non-task list items unchanged", () => {
    const md = "- regular item\n- [link](https://example.com)";
    const result = renderMarkdown(md, settings);
    assert.ok(!result.html.includes("task-list-item"));
  });

  it("wraps a standalone image in a centered figure with caption", () => {
    const md = '![diagram](./assets/flow.png "Pipeline overview")';
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('<figure class="md-figure">'));
    assert.ok(result.html.includes("<figcaption>Pipeline overview</figcaption>"));
  });

  it("centers a standalone image without caption when no title", () => {
    const md = "![diagram](./assets/flow.png)";
    const result = renderMarkdown(md, settings);
    assert.ok(result.html.includes('<figure class="md-figure">'));
    assert.ok(!result.html.includes("<figcaption>"));
  });

  it("keeps inline images inside a paragraph", () => {
    const md = "Text before ![icon](./assets/icon.png) and after.";
    const result = renderMarkdown(md, settings);
    assert.ok(!result.html.includes("md-figure"));
  });
});

describe("markdown extras (emoji, deflist, footnotes)", () => {
  const settings = SettingsSchema.parse({});

  it("renders emoji shortcodes in .md and leaves unknown codes literal", () => {
    const result = renderMarkdown(":smile: :heart: :nosuchcode:", settings);
    assert.ok(result.html.includes("😄"));
    assert.ok(result.html.includes("❤️"));
    assert.ok(result.html.includes(":nosuchcode:"));
    assert.ok(!result.html.includes(":smile:"));
  });

  it("does not convert emoticons like :) in .md", () => {
    const result = renderMarkdown("hello :) world", settings);
    assert.ok(result.html.includes(":)"));
  });

  it("renders emoji shortcodes in .mdx", async () => {
    const result = await renderMdx(
      "Hi :smile: and :star:",
      SettingsSchema.parse({}),
    );
    assert.ok(result.html.includes("😄"));
    assert.ok(result.html.includes("⭐"));
  });

  it("renders definition lists in .md", () => {
    const result = renderMarkdown(
      "Term 1\n: Definition 1\n\nTerm 2\n: Definition 2a\n: Definition 2b",
      settings,
    );
    assert.ok(result.html.includes("<dl>"));
    assert.ok(result.html.includes("<dt>Term 1</dt>"));
    assert.ok(result.html.includes("<dd>Definition 1</dd>"));
    assert.ok(result.html.includes("<dt>Term 2</dt>"));
    assert.ok(result.html.includes("<dd>Definition 2a</dd>"));
    assert.ok(result.html.includes("<dd>Definition 2b</dd>"));
  });

  it("renders definition lists in .mdx with merged items", async () => {
    const result = await renderMdx(
      "Term 1\n: Definition 1\n\nTerm 2\n: Definition **2**",
      SettingsSchema.parse({}),
    );
    assert.strictEqual((result.html.match(/<dl>/g) || []).length, 1);
    assert.ok(result.html.includes("<dt>Term 1</dt>"));
    assert.ok(result.html.includes("<dd>Definition 1</dd>"));
    assert.ok(result.html.includes("<dt>Term 2</dt>"));
    assert.ok(result.html.includes("<dd>Definition <strong>2</strong></dd>"));
  });

  it("keeps plain colon lines in .mdx as paragraphs", async () => {
    const result = await renderMdx(
      "First line\nSecond line\n: not a list",
      SettingsSchema.parse({}),
    );
    assert.ok(!result.html.includes("<dl>"));
  });

  it("renders footnotes in .md", () => {
    const result = renderMarkdown(
      "A reference[^1].\n\n[^1]: Footnote content.",
      settings,
    );
    assert.ok(result.html.includes('class="footnote-ref"'));
    assert.ok(result.html.includes('class="footnotes"'));
    assert.ok(result.html.includes('id="fn1"'));
    assert.ok(result.html.includes("Footnote content."));
  });

  it("renders footnotes in .mdx", async () => {
    const result = await renderMdx(
      "A reference[^1].\n\n[^1]: Footnote content.",
      SettingsSchema.parse({}),
    );
    assert.ok(result.html.includes("footnotes"));
    assert.ok(result.html.includes("Footnote content."));
  });

  it("keeps the screen-reader footnotes heading out of the TOC", async () => {
    const result = await renderMdx(
      "# Title\n\nA ref[^1].\n\n[^1]: note.",
      SettingsSchema.parse({}),
    );
    assert.deepStrictEqual(
      result.toc.map((t) => t.text),
      ["Title"],
    );
  });
});

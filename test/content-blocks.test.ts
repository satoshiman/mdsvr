import { describe, it } from "node:test";
import assert from "node:assert";
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  parseContentBlock,
  renderFlashcardBlock,
  renderClozeBlock,
  renderTabsBlock,
  renderTimelineBlock,
} from "../src/renderer/content-blocks.js";
import { renderMarkdown } from "../src/renderer/markdown.js";
import { renderMdx } from "../src/renderer/mdx.js";
import { validateMarkdown } from "../src/validator/index.js";
import { SettingsSchema } from "../src/settings/index.js";

const settings = SettingsSchema.parse({});

const VALID_FLASHCARDS = JSON.stringify([
  {
    front: "What is a closure?",
    back: "A function that remembers its lexical scope.",
  },
  { front: "What is `let`?", back: "A block-scoped declaration." },
]);

const VALID_TABS = JSON.stringify([
  { label: "npm", content: "Run `npm install`." },
  { label: "yarn", content: "Run `yarn`." },
]);

const VALID_TIMELINE = JSON.stringify([
  {
    time: "1995",
    title: "JavaScript born",
    description: "Netscape introduced JavaScript.",
  },
  { time: "2009", title: "Node.js released" },
]);

describe("parseContentBlock", () => {
  it("accepts valid flashcard, tabs and timeline payloads", () => {
    assert.ok(parseContentBlock("flashcard", VALID_FLASHCARDS).data);
    assert.ok(parseContentBlock("tabs", VALID_TABS).data);
    assert.ok(parseContentBlock("timeline", VALID_TIMELINE).data);
  });

  it("reports invalid JSON", () => {
    const { error } = parseContentBlock("flashcard", "not json");
    assert.match(error ?? "", /Invalid JSON/);
  });

  it("reports schema violations", () => {
    const { error } = parseContentBlock(
      "flashcard",
      JSON.stringify([{ front: "only front" }]),
    );
    assert.match(error ?? "", /Invalid flashcard schema/);
  });

  it("rejects empty arrays", () => {
    const { error } = parseContentBlock("timeline", "[]");
    assert.ok(error);
  });
});

describe("renderFlashcardBlock", () => {
  it("renders a stage with one visible card and peek controls", () => {
    const html = renderFlashcardBlock(VALID_FLASHCARDS);
    assert.match(html, /class="flashcard-deck"/);
    assert.match(html, /class="flashcard-stage"/);
    assert.match(html, /data-card-count="2"/);
    assert.match(html, /data-card-index="0"/);
    assert.match(html, /data-card-index="1" hidden/);
    assert.match(html, /flashcard-inner/);
    assert.match(html, /flashcard-peek-prev/);
    assert.match(html, /flashcard-peek-next/);
    assert.match(html, /flashcard-count[^>]*>1 \/ 2/);
    assert.match(html, /Click to reveal/);
  });

  it("renders inline markdown in card faces", () => {
    const html = renderFlashcardBlock(VALID_FLASHCARDS);
    assert.match(html, /<code>let<\/code>/);
  });

  it("renders .content-block-error for invalid JSON without throwing", () => {
    const html = renderFlashcardBlock("{oops");
    assert.match(html, /class="content-block-error"/);
  });
});

describe("renderTabsBlock", () => {
  it("emits the same .tabs-container markup as the MDX Tabs component", () => {
    const html = renderTabsBlock(VALID_TABS);
    assert.match(html, /class="tabs-container"/);
    assert.match(html, /data-tab-index="0"/);
    assert.match(html, /data-tab-index="1"/);
    assert.match(html, /data-tab-panel="1" class="tab-content" hidden/);
    assert.match(html, /<code>npm install<\/code>/);
  });

  it("renders .content-block-error for invalid JSON", () => {
    assert.match(renderTabsBlock("nope"), /class="content-block-error"/);
  });
});

describe("renderTimelineBlock", () => {
  it("renders items with time, title and optional description", () => {
    const html = renderTimelineBlock(VALID_TIMELINE);
    assert.match(html, /class="timeline"/);
    assert.match(html, /class="timeline-time">1995/);
    assert.match(html, /timeline-title">JavaScript born/);
    assert.match(html, /timeline-description">Netscape/);
  });
});

describe("renderClozeBlock", () => {
  it("renders markers as cloze buttons inside a cloze-block", () => {
    const html = renderClozeBlock(
      "The capital of France is {{c1::Paris}}.\nThe capital of Japan is {{c2::Tokyo}}.",
    );
    assert.match(html, /class="cloze-block"/);
    assert.match(html, /<button type="button" class="cloze" data-cloze-id="c1"/);
    assert.match(html, /cloze-answer">Paris/);
    assert.match(html, /cloze-answer">Tokyo/);
    assert.match(html, /aria-label="Reveal cloze answer c1"/);
    assert.match(html, /cloze-reveal-all/);
  });
});

describe("markdown inline marks", () => {
  it("renders {{cN::answer}} as a cloze button", () => {
    const { html } = renderMarkdown(
      "The capital of France is {{c1::Paris}}.",
      settings,
    );
    assert.match(html, /<button type="button" class="cloze"/);
    assert.match(html, /data-cloze-id="c1"/);
    assert.match(html, /cloze-answer">Paris/);
  });

  it("renders id-less {{answer}} as a generic cloze", () => {
    const { html } = renderMarkdown("Answer: {{42}}.", settings);
    assert.match(html, /cloze-answer">42/);
    assert.match(html, /aria-label="Reveal cloze answer"/);
  });

  it("renders ==text== as <mark>", () => {
    const { html } = renderMarkdown("The ==key takeaway== matters.", settings);
    assert.match(html, /<mark>key takeaway<\/mark>/);
  });

  it("renders inline markdown and math inside ==mark==", () => {
    const { html } = renderMarkdown(
      "Ý nhờ ==mẫu số $p_c$ triệt tiêu== và ==**bold** `code`==.",
      settings,
    );
    assert.match(html, /<mark>mẫu số <span class="katex">/);
    assert.match(html, /triệt tiêu<\/mark>/);
    assert.match(html, /<mark><strong>bold<\/strong> <code>code<\/code><\/mark>/);
  });

  it("renders math inside a {{cN::}} cloze answer", () => {
    const { html } = renderMarkdown(
      "Thành phần {{c9::$`R_{starve}`$}} chống bỏ đói.",
      settings,
    );
    assert.match(html, /data-cloze-id="c9"/);
    assert.match(html, /cloze-answer"><span class="katex">/);
  });

  it("leaves unterminated markers literal", () => {
    const { html } = renderMarkdown("Open {{c1::Paris and ==x.", settings);
    assert.match(html, /\{\{c1::Paris/);
    assert.match(html, /==x/);
  });

  it("does not transform markers inside code", () => {
    const { html } = renderMarkdown(
      "`{{c1::Paris}}` and `==x==`\n\n```\n{{c1::Paris}} ==x==\n```",
      settings,
    );
    assert.match(html, /<code>\{\{c1::Paris\}\}<\/code>/);
    assert.match(html, /<code>==x==<\/code>/);
    // No {{}} may render as a cloze inside code.
    assert.strictEqual((html.match(/class="cloze"/g) ?? []).length, 0);
  });
});

describe("markdown fence integration", () => {
  it("renders all four fenced blocks", () => {
    const md = [
      "```flashcard",
      VALID_FLASHCARDS,
      "```",
      "",
      "```cloze",
      "Term {{c1::answer}}.",
      "```",
      "",
      "```tabs",
      VALID_TABS,
      "```",
      "",
      "```timeline",
      VALID_TIMELINE,
      "```",
    ].join("\n");
    const { html } = renderMarkdown(md, settings);
    assert.match(html, /class="flashcard-deck"/);
    assert.match(html, /class="cloze-block"/);
    assert.match(html, /class="tabs-container"/);
    assert.match(html, /class="timeline"/);
  });

  it("renders invalid JSON as .content-block-error, not a code block", () => {
    const { html } = renderMarkdown("```tabs\n{bad json\n```", settings);
    assert.match(html, /class="content-block-error"/);
    assert.doesNotMatch(html, /<pre>/);
  });
});

describe("mdx integration", () => {
  it("renders all four fenced blocks in .mdx", async () => {
    const mdx = [
      "```flashcard",
      VALID_FLASHCARDS,
      "```",
      "```cloze",
      "Term {{c1::answer}}.",
      "```",
      "```tabs",
      VALID_TABS,
      "```",
      "```timeline",
      VALID_TIMELINE,
      "```",
    ].join("\n");
    const { html } = await renderMdx(mdx, settings);
    assert.match(html, /class="flashcard-deck"/);
    assert.match(html, /class="cloze-block"/);
    assert.match(html, /class="tabs-container"/);
    assert.match(html, /class="timeline"/);
  });

  it("renders inline {{cN::answer}} and ==mark== in .mdx", async () => {
    const { html } = await renderMdx(
      "Inline {{c1::Paris}} and ==highlighted== text.",
      settings,
    );
    assert.match(html, /class="cloze"/);
    assert.match(html, /cloze-answer">Paris/);
    assert.match(html, /<mark>highlighted<\/mark>/);
  });

  it("keeps {{cN::}} inside code spans literal", async () => {
    const { html } = await renderMdx("`{{c1::Paris}}` stays code.", settings);
    assert.match(html, /<code>\{\{c1::Paris\}\}<\/code>/);
  });

  it("renders math and inline markup inside ==mark== in .mdx", async () => {
    const { html } = await renderMdx(
      "Ý nhờ ==mẫu số $p_c$ triệt tiêu== và ==**bold** `code`==.",
      settings,
    );
    assert.match(html, /<mark>mẫu số <span class="katex">/);
    assert.match(html, /triệt tiêu<\/mark>/);
    assert.match(
      html,
      /<mark><strong>bold<\/strong> <code>code<\/code><\/mark>/,
    );
  });

  it("renders math inside a {{cN::}} cloze answer in .mdx", async () => {
    const { html } = await renderMdx(
      "Thành phần {{c9::$`R_{starve}`$}} chống bỏ đói.",
      settings,
    );
    assert.match(html, /data-cloze-id="c9"/);
    assert.match(html, /cloze-answer"><span class="katex">/);
  });

  it("does not transform fences when the component is disabled", async () => {
    const gated = SettingsSchema.parse({
      mdx: { components: { Flashcard: false } },
    });
    const { html } = await renderMdx(
      "```flashcard\n" + VALID_FLASHCARDS + "\n```",
      gated,
    );
    assert.doesNotMatch(html, /flashcard-deck/);
    assert.match(html, /<pre/);
  });
});

describe("validator", () => {
  // validateMarkdown logs to stdout, which corrupts node:test IPC
  // serialization — silence it while validating.
  async function quietValidate(rootDir: string) {
    const orig = console.log;
    console.log = () => {};
    try {
      return await validateMarkdown({
        rootDir,
        checkLinks: false,
        checkStructure: false,
        checkAssets: false,
      });
    } finally {
      console.log = orig;
    }
  }

  it("reports invalid-content-block for malformed JSON fences", async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "mdsvr-cb-"));
    try {
      await fs.writeFile(
        path.join(rootDir, "page.md"),
        "# Page\n\n```timeline\n{bad\n```\n\n```tabs\n[]\n```\n",
      );
      const result = await quietValidate(rootDir);
      const errs = result.errors.filter(
        (e) => e.type === "invalid-content-block",
      );
      assert.strictEqual(errs.length, 2);
      assert.match(errs[0].message, /Invalid JSON/);
      assert.match(errs[1].message, /Invalid tabs schema/);
    } finally {
      await fs.rm(rootDir, { recursive: true, force: true });
    }
  });

  it("accepts valid content blocks", async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "mdsvr-cb-"));
    try {
      await fs.writeFile(
        path.join(rootDir, "page.md"),
        "# Page\n\n```timeline\n" + VALID_TIMELINE + "\n```\n",
      );
      const result = await quietValidate(rootDir);
      assert.ok(
        !result.errors.some((e) => e.type === "invalid-content-block"),
      );
    } finally {
      await fs.rm(rootDir, { recursive: true, force: true });
    }
  });

  it("ignores content-block examples inside longer example fences", async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "mdsvr-cb-"));
    try {
      await fs.writeFile(
        path.join(rootDir, "page.md"),
        "# Page\n\n````markdown\n```tabs\n{not json\n```\n````\n",
      );
      const result = await quietValidate(rootDir);
      assert.ok(
        !result.errors.some((e) => e.type === "invalid-content-block"),
      );
    } finally {
      await fs.rm(rootDir, { recursive: true, force: true });
    }
  });

  it("reports a cloze fence with no {{cN::}} markers", async () => {
    const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "mdsvr-cb-"));
    try {
      await fs.writeFile(
        path.join(rootDir, "page.md"),
        "# Page\n\n```cloze\nPlain paragraph without markers.\n```\n\n```cloze\nHas a {{c1::marker}}.\n```\n",
      );
      const result = await quietValidate(rootDir);
      const errs = result.errors.filter(
        (e) => e.type === "invalid-content-block",
      );
      assert.strictEqual(errs.length, 1);
      assert.match(errs[0].message, /no \{\{cN::answer\}\} deletion markers/);
      assert.strictEqual(errs[0].line, 3);
    } finally {
      await fs.rm(rootDir, { recursive: true, force: true });
    }
  });
});

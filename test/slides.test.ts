import { describe, it } from "node:test";
import assert from "node:assert";
import {
  parseAttributes,
  splitSlides,
  parseSlideBlock,
  resolveDeckConfig,
  resolveSlideConfig,
  slideDeckText,
  stripSlideNotes,
  shouldEmitNotes,
  findSlideFences,
  renderSlideBlock,
  type SlideRenderContext,
} from "../src/renderer/slides.js";
import { renderMarkdown } from "../src/renderer/markdown.js";
import { renderPage } from "../src/template/index.js";
import { getSlidesStyles } from "../src/template/slides.js";
import { SettingsSchema } from "../src/settings/index.js";

const settings = SettingsSchema.parse({});

const DECK_DEFAULTS = {
  theme: "academic" as const,
  ratio: "16:9" as const,
  layout: "default" as const,
  transition: "slide" as const,
};

function makeCtx(
  overrides: Partial<SlideRenderContext> = {},
): SlideRenderContext {
  return {
    settings,
    mode: "dynamic",
    deckIndex: 1,
    usedIds: new Set<string>(),
    renderFragment: (md) => `<p>${md.trim()}</p>`,
    ...overrides,
  };
}

describe("parseAttributes", () => {
  it("parses bare and quoted values", () => {
    const { attrs, diagnostics } = parseAttributes(
      'theme=dark title="My Deck" numbers=true',
    );
    assert.strictEqual(diagnostics.length, 0);
    assert.deepStrictEqual(attrs, {
      theme: "dark",
      title: "My Deck",
      numbers: "true",
    });
  });

  it("warns on unparseable tokens", () => {
    const { diagnostics } = parseAttributes("theme dark");
    assert.strictEqual(diagnostics.length, 1);
    assert.strictEqual(diagnostics[0].code, "invalid-attribute");
  });
});

describe("splitSlides", () => {
  it("splits on --- separators and drops empty slides", () => {
    const { parts, diagnostics } = splitSlides("A\n---\n\n---\nB\n---\n");
    assert.deepStrictEqual(
      parts.map((p) => p.text),
      ["A", "B"],
    );
    assert.ok(diagnostics.some((d) => d.code === "empty-slide"));
  });

  it("warns when a separator follows a text line (setext lookalike)", () => {
    const { diagnostics } = splitSlides("Title\n---\nB");
    assert.ok(diagnostics.some((d) => d.code === "setext-separator"));
  });

  it("ignores --- inside nested fences", () => {
    const { parts } = splitSlides("```yaml\n---\nx: 1\n---\n```\nafter");
    assert.strictEqual(parts.length, 1);
  });
});

describe("parseSlideBlock", () => {
  it("parses slides, directives, slots and notes", () => {
    const deck = parseSlideBlock(
      [
        "# Intro",
        "---",
        "<!-- slide layout=two-cols -->",
        "Header",
        "<!-- slot left -->",
        "Left col",
        "<!-- slot right -->",
        "Right col",
        "<!-- notes -->",
        "Speaker notes here",
      ].join("\n"),
      'theme=dark id="deck-1"',
    );
    assert.strictEqual(deck.fenceAttrs.theme, "dark");
    assert.strictEqual(deck.slides.length, 2);
    const s2 = deck.slides[1];
    assert.strictEqual(s2.directive.layout, "two-cols");
    assert.strictEqual(s2.notes, "Speaker notes here");
    const names = s2.slots.map((s) => s.name);
    assert.deepStrictEqual(names, ["default", "left", "right"]);
  });

  it("reports an unclosed nested fence as an error", () => {
    const deck = parseSlideBlock("```js\nx = 1\n---\nB", "");
    assert.ok(
      deck.diagnostics.some(
        (d) => d.code === "unclosed-fence" && d.severity === "error",
      ),
    );
  });

  it("warns on unknown fence attributes", () => {
    const deck = parseSlideBlock("A", "bogus=1");
    assert.ok(deck.diagnostics.some((d) => d.code === "unknown-attribute"));
  });

  it("warns on deck-only attributes in slide directives", () => {
    const deck = parseSlideBlock("<!-- slide theme=dark -->\nA", "");
    assert.ok(
      deck.diagnostics.some((d) => d.code === "deck-only-attribute"),
    );
  });

  it("warns on misplaced directives and slot-after-notes", () => {
    const deck = parseSlideBlock(
      "Text\n<!-- slide layout=center -->\n<!-- notes -->\n<!-- slot left -->\nx",
      "",
    );
    assert.ok(deck.diagnostics.some((d) => d.code === "misplaced-directive"));
    assert.ok(deck.diagnostics.some((d) => d.code === "slot-after-notes"));
  });
});

describe("resolveDeckConfig / resolveSlideConfig", () => {
  it("applies defaults and fence overrides", () => {
    const { config, diagnostics } = resolveDeckConfig(
      { theme: "dark", numbers: "true" },
      DECK_DEFAULTS,
    );
    assert.strictEqual(diagnostics.length, 0);
    assert.strictEqual(config.theme, "dark");
    assert.strictEqual(config.numbers, true);
    assert.strictEqual(config.ratio, "16:9");
  });

  it("reports invalid enum values as errors", () => {
    const { config, diagnostics } = resolveDeckConfig(
      { theme: "neon" },
      DECK_DEFAULTS,
    );
    assert.ok(diagnostics.some((d) => d.code === "invalid-value"));
    assert.strictEqual(config.theme, "academic");
  });

  it("rejects invalid ids", () => {
    const { diagnostics } = resolveDeckConfig(
      { id: "Bad_Id" },
      DECK_DEFAULTS,
    );
    assert.ok(diagnostics.some((d) => d.code === "invalid-id"));
  });

  it("merges unknown and duplicate slots into default with warnings", () => {
    const slide = parseSlideBlock(
      "<!-- slot left -->\nA\n<!-- slot left -->\nB",
      "",
    ).slides[0];
    const deck = resolveDeckConfig({}, DECK_DEFAULTS).config;
    const resolved = resolveSlideConfig(slide, deck);
    assert.ok(
      resolved.diagnostics.some((d) => d.code === "unknown-slot") &&
        resolved.diagnostics.some((d) => d.code === "duplicate-slot"),
    );
    assert.ok(resolved.slots.default.includes("A"));
    assert.ok(resolved.slots.default.includes("B"));
  });

  it("warns when split is used outside two-cols", () => {
    const slide = parseSlideBlock("<!-- slide split=2:1 -->\nA", "").slides[0];
    const deck = resolveDeckConfig({}, DECK_DEFAULTS).config;
    const resolved = resolveSlideConfig(slide, deck);
    assert.ok(resolved.diagnostics.some((d) => d.code === "misplaced-split"));
  });

  it("resolves valign per layout when unset", () => {
    const deck = resolveDeckConfig({}, DECK_DEFAULTS).config;
    const cases: [string, string][] = [
      ["", "center"], // default layout centers underfilled content
      ["layout=two-cols", "center"],
      ["layout=three-cols", "center"],
      ["layout=media", "top"],
      ["layout=image-left", "center"],
      ["layout=image-right", "center"],
      ["layout=full", "top"],
    ];
    for (const [directive, expected] of cases) {
      const slide = parseSlideBlock(
        directive ? `<!-- slide ${directive} -->\nA` : "A",
        "",
      ).slides[0];
      assert.strictEqual(resolveSlideConfig(slide, deck).valign, expected);
    }
  });

  it("lets deck attr and slide directive override valign", () => {
    const deck = resolveDeckConfig({ valign: "bottom" }, DECK_DEFAULTS).config;
    const slide = parseSlideBlock(
      "<!-- slide layout=two-cols valign=center -->\nA",
      "",
    ).slides[0];
    assert.strictEqual(resolveSlideConfig(slide, deck).valign, "center");
    const plain = parseSlideBlock(
      "<!-- slide layout=two-cols -->\nA",
      "",
    ).slides[0];
    assert.strictEqual(resolveSlideConfig(plain, deck).valign, "bottom");
  });

  it("reports invalid valign and fit values as errors", () => {
    const { diagnostics: deckDiags } = resolveDeckConfig(
      { valign: "middle", fit: "yes" },
      DECK_DEFAULTS,
    );
    assert.strictEqual(
      deckDiags.filter((d) => d.code === "invalid-value").length,
      2,
    );
    const deck = resolveDeckConfig({}, DECK_DEFAULTS).config;
    const slide = parseSlideBlock("<!-- slide valign=middle -->\nA", "").slides[0];
    assert.ok(
      resolveSlideConfig(slide, deck).diagnostics.some(
        (d) => d.code === "invalid-value",
      ),
    );
  });

  it("resolves fit from deck attr and slide directive", () => {
    const deckOff = resolveDeckConfig({}, DECK_DEFAULTS).config;
    const deckOn = resolveDeckConfig({ fit: "true" }, DECK_DEFAULTS).config;
    const plain = parseSlideBlock("A", "").slides[0];
    assert.strictEqual(resolveSlideConfig(plain, deckOff).fit, false);
    assert.strictEqual(resolveSlideConfig(plain, deckOn).fit, true);
    const off = parseSlideBlock("<!-- slide fit=false -->\nA", "").slides[0];
    assert.strictEqual(resolveSlideConfig(off, deckOn).fit, false);
  });
});

describe("findSlideFences", () => {
  it("locates slide fences and skips other languages", () => {
    const md = "```js\nconst slide = 1;\n```\n\n```slide\nA\n```";
    const ranges = findSlideFences(md);
    assert.strictEqual(ranges.length, 1);
    assert.strictEqual(ranges[0].openLine, 4);
  });

  it("handles longer outer fences around nested fences", () => {
    const md = "````slide\n```js\nx\n```\n````";
    const ranges = findSlideFences(md);
    assert.strictEqual(ranges.length, 1);
    assert.strictEqual(ranges[0].closeLine, 4);
  });
});

describe("slideDeckText / stripSlideNotes", () => {
  const body = "# Title\nContent A\n<!-- notes -->\nsecret note\n---\nB";

  it("extracts slot text without notes or comments", () => {
    const text = slideDeckText(body);
    assert.ok(text.includes("Title"));
    assert.ok(text.includes("Content A"));
    assert.ok(!text.includes("secret note"));
  });

  it("removes notes sections from the whole document", () => {
    const md = `before\n\n\`\`\`slide\n${body}\n\`\`\`\n\nafter`;
    const stripped = stripSlideNotes(md);
    assert.ok(!stripped.includes("secret note"));
    assert.ok(stripped.includes("Content A"));
    assert.ok(stripped.includes("B"));
    assert.ok(stripped.includes("before"));
    assert.ok(stripped.includes("after"));
  });
});

describe("shouldEmitNotes", () => {
  it("maps policy + mode", () => {
    assert.strictEqual(shouldEmitNotes("include", "static"), true);
    assert.strictEqual(shouldEmitNotes("strip", "dynamic"), false);
    assert.strictEqual(shouldEmitNotes("auto", "dynamic"), true);
    assert.strictEqual(shouldEmitNotes("auto", "static"), false);
  });
});

describe("renderSlideBlock", () => {
  it("returns null when slides are disabled", () => {
    const disabled = SettingsSchema.parse({ slides: { enabled: false } });
    const out = renderSlideBlock("A", "", makeCtx({ settings: disabled }));
    assert.strictEqual(out, null);
  });

  it("emits the deck markup contract", () => {
    const html = renderSlideBlock(
      "# One\n---\nTwo",
      'theme=dark title="Demo" footer="F" numbers=true',
      makeCtx(),
    )!;
    assert.ok(html.includes('class="mdsvr-presentation mdsvr-slide-theme-dark"'));
    assert.ok(html.includes('id="slides-1"'));
    assert.ok(html.includes('data-ratio="16:9"'));
    assert.ok(html.includes('aria-label="Demo"'));
    assert.ok(html.includes('class="mdsvr-slide mdsvr-layout-default"'));
    assert.ok(html.includes('id="slides-1-1"'));
    assert.ok(html.includes('id="slides-1-2"'));
    assert.ok(html.includes('class="mdsvr-slide-footer">F<'));
    assert.ok(html.includes('class="mdsvr-slide-number"'));
    assert.ok(html.includes('class="mdsvr-deck-controls"'));
    assert.ok(!html.includes("mdsvr-slide-notes"));
    assert.ok(!html.includes("mdsvr-deck-progress"));
    // Controls live inside the viewport so the toolbar hugs the slide's
    // bottom edge instead of overlapping the notes panel below.
    assert.ok(
      html.indexOf('class="mdsvr-deck-controls"') >
        html.indexOf('class="mdsvr-deck-stage"'),
    );
    assert.ok(
      html.indexOf('class="mdsvr-deck-controls"') <
        html.indexOf("</div>\n</div>"),
    );
  });

  it("emits notes template and presenter controls in dynamic mode", () => {
    const html = renderSlideBlock(
      "A\n<!-- notes -->\nremember this",
      "",
      makeCtx(),
    )!;
    assert.ok(html.includes('<template class="mdsvr-slide-notes">'));
    assert.ok(html.includes("remember this"));
    assert.ok(html.includes('data-notes="true"'));
    assert.ok(html.includes("mdsvr-deck-notes-toggle"));
    assert.ok(html.includes("mdsvr-deck-presenter"));
    assert.ok(html.includes("mdsvr-deck-notes-panel"));
  });

  it("strips notes in static mode under the auto policy", () => {
    const html = renderSlideBlock(
      "A\n<!-- notes -->\nremember this",
      "",
      makeCtx({ mode: "static" }),
    )!;
    assert.ok(!html.includes("mdsvr-slide-notes"));
    assert.ok(!html.includes("remember this"));
    assert.ok(!html.includes('data-notes="true"'));
    assert.ok(!html.includes("mdsvr-deck-notes-toggle"));
  });

  it("keeps notes in static mode under the include policy", () => {
    const incl = SettingsSchema.parse({ slides: { notes: "include" } });
    const html = renderSlideBlock(
      "A\n<!-- notes -->\nremember this",
      "",
      makeCtx({ mode: "static", settings: incl }),
    )!;
    assert.ok(html.includes("remember this"));
  });

  it("honors an explicit valid deck id and dedupes collisions", () => {
    const ctx = makeCtx();
    const first = renderSlideBlock("A", 'id="intro"', ctx)!;
    const second = renderSlideBlock("A", 'id="intro"', ctx)!;
    assert.ok(first.includes('id="intro"'));
    assert.ok(second.includes('id="intro-2"'));
  });

  it("renders slot regions for two-cols", () => {
    const html = renderSlideBlock(
      "<!-- slide layout=two-cols -->\nH\n<!-- slot left -->\nL\n<!-- slot right -->\nR",
      "",
      makeCtx(),
    )!;
    assert.ok(html.includes("mdsvr-layout-two-cols"));
    assert.ok(html.includes('class="mdsvr-slot mdsvr-slot-left"'));
    assert.ok(html.includes('class="mdsvr-slot mdsvr-slot-right"'));
    assert.ok(html.includes('data-split="1:1"'));
  });

  it("renders the media layout with a media slot", () => {
    const html = renderSlideBlock(
      "<!-- slide layout=media -->\nH\n<!-- slot media -->\nM",
      "",
      makeCtx(),
    )!;
    assert.ok(html.includes("mdsvr-layout-media"));
    assert.ok(html.includes('class="mdsvr-slot mdsvr-slot-default"'));
    assert.ok(html.includes('class="mdsvr-slot mdsvr-slot-media"'));
    assert.ok(html.includes('data-valign="top"'));
  });

  it("renders a header band and body column for image layouts", () => {
    const html = renderSlideBlock(
      "<!-- slide layout=image-right -->\nH\n<!-- slot body -->\nB\n<!-- slot media -->\nM",
      "",
      makeCtx(),
    )!;
    assert.ok(html.includes("mdsvr-layout-image-right"));
    assert.ok(html.includes('class="mdsvr-slot mdsvr-slot-default"'));
    assert.ok(html.includes('class="mdsvr-slot mdsvr-slot-body"'));
    assert.ok(html.includes('class="mdsvr-slot mdsvr-slot-media"'));
  });

  it("skips empty slots and marks slides without a default slot", () => {
    const html = renderSlideBlock(
      "<!-- slide layout=two-cols -->\n<!-- slot left -->\nL\n---\n<!-- slide layout=two-cols -->\nH\n<!-- slot left -->\nL",
      "",
      makeCtx(),
    )!;
    assert.ok(html.includes("mdsvr-layout-two-cols mdsvr-no-top"));
    assert.ok(!html.includes('class="mdsvr-slot mdsvr-slot-right"'));
    assert.strictEqual(
      (html.match(/class="mdsvr-slot mdsvr-slot-default"/g) ?? []).length,
      1,
    );
  });

  it("emits data-valign and data-fit on slide sections", () => {
    const html = renderSlideBlock(
      "Sparse\n---\n<!-- slide valign=bottom fit=true -->\nDense",
      "fit=true",
      makeCtx(),
    )!;
    assert.ok(html.includes('data-valign="center"'));
    assert.ok(html.includes('data-valign="bottom"'));
    assert.ok(html.includes('data-fit="true"'));
  });
});

describe("markdown pipeline", () => {
  it("renders a ```slide fence end-to-end", () => {
    const { html } = renderMarkdown(
      "# Page\n\n```slide\n# Deck title\n---\nSecond slide\n```\n",
      settings,
    );
    assert.ok(html.includes('class="mdsvr-presentation'));
    assert.ok(html.includes("Deck title"));
    assert.ok(html.includes("Second slide"));
  });

  it("leaves the fence alone when slides are disabled", () => {
    const disabled = SettingsSchema.parse({ slides: { enabled: false } });
    const { html } = renderMarkdown(
      "```slide\n# Deck\n```",
      disabled,
    );
    assert.ok(!html.includes("mdsvr-presentation"));
  });

  it("marks slide headings so the TOC skips them", () => {
    const { html, toc } = renderMarkdown(
      "# Page\n\n```slide\n## In-deck heading\n```",
      settings,
    );
    assert.ok(html.includes("data-slide-heading"));
    assert.ok(!toc.some((t) => t.text.includes("In-deck heading")));
  });
});

describe("template injection", () => {
  it("adds slides CSS/JS only when the body contains a deck", () => {
    const { html: body } = renderMarkdown(
      "```slide\n# A\n```",
      settings,
    );
    const page = renderPage({
      title: "T",
      body,
      filePath: "x.md",
      toc: [],
      sidebar: [],
      urlPath: "/x",
      settings,
      isStaticExport: false,
    });
    assert.ok(page.includes("mdsvr-slide-theme-academic"));
    assert.ok(page.includes("function initSlides()"));
    assert.ok(page.includes("initSlides();"));

    const { html: plain } = renderMarkdown("# Nothing here", settings);
    const plainPage = renderPage({
      title: "T",
      body: plain,
      filePath: "x.md",
      toc: [],
      sidebar: [],
      urlPath: "/x",
      settings,
      isStaticExport: false,
    });
    assert.ok(!plainPage.includes("initSlides"));
    assert.ok(!plainPage.includes("mdsvr-slide-theme"));
  });
});

describe("deck styles", () => {
  it("scales the canvas via container queries in list view", () => {
    const css = getSlidesStyles();
    assert.ok(css.includes("container-type: inline-size"));
    assert.ok(css.includes("--slide-body-size: 1.875cqw"));
    assert.ok(css.includes('--slide-body-size: 2.34375cqw'));
  });

  it("hides the floating controls in list view", () => {
    const css = getSlidesStyles();
    assert.ok(
      css.includes(
        ".mdsvr-presentation.is-list .mdsvr-deck-controls { display: none; }",
      ),
    );
  });

  it("hides the floating toolbar until the bottom edge is hovered", () => {
    const css = getSlidesStyles();
    assert.ok(css.includes(".mdsvr-presentation.is-enhanced .mdsvr-deck-controls"));
    assert.ok(css.includes("pointer-events: none;"));
    assert.ok(css.includes(".mdsvr-presentation.is-enhanced.is-chrome .mdsvr-deck-controls"));
  });

  it("hides non-target decks in presenter mode", () => {
    const css = getSlidesStyles();
    assert.ok(
      css.includes(
        "html.mdsvr-presenter-mode .mdsvr-presentation:not(.is-presenter)",
      ),
    );
  });

  it("scopes the site palette to the slide theme", () => {
    const css = getSlidesStyles();
    assert.ok(css.includes("--text: var(--slide-fg)"));
    assert.ok(css.includes("--accent: var(--slide-accent)"));
    assert.ok(css.includes("--code-bg: var(--slide-code-bg)"));
  });

  it("suppresses transitions on the enter-from state so entering slides animate", () => {
    const css = getSlidesStyles();
    assert.ok(
      css.includes(
        ".mdsvr-presentation.is-enhanced .mdsvr-slide.is-enter-from { transition: none; }",
      ),
    );
  });

  it("scopes hljs colors to the slide theme instead of the site theme", () => {
    const page = renderPage({
      title: "T",
      body: '<div class="mdsvr-presentation mdsvr-slide-theme-academic"></div>',
      filePath: "x.md",
      toc: [],
      sidebar: [],
      urlPath: "/x",
      settings,
      isStaticExport: false,
    });
    assert.ok(
      page.includes(
        ".mdsvr-presentation .mdsvr-slide .hljs-keyword, .mdsvr-presenter-bar .mdsvr-slide .hljs-keyword",
      ),
    );
    assert.ok(
      page.includes(".mdsvr-slide-theme-dark .mdsvr-slide .hljs-keyword"),
    );
    assert.ok(
      page.includes(
        ".mdsvr-slide-theme-developer .mdsvr-slide .hljs-keyword",
      ),
    );
  });
});

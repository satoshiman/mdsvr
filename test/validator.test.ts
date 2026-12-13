import { describe, it, beforeEach } from "node:test";
import assert from "node:assert";
import { promises as fs } from "node:fs";
import path from "node:path";
import { validateMarkdown } from "../src/validator/index.js";

describe("validator", () => {
  const testDir = path.join(process.cwd(), "test-fixtures-validator");

  // Cleanup before each test to ensure clean state
  beforeEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true }).catch(() => {});
  });

  it("should validate internal links", async () => {
    // Create test fixtures
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "test1.md"),
      `---
title: Test 1
---

# Test 1

[Link to test2](test2.md)
[Link to missing](missing.md)
`,
      "utf-8",
    );
    await fs.writeFile(
      path.join(testDir, "test2.md"),
      `---
title: Test 2
---

# Test 2
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: true,
      checkStructure: false,
    });

    assert.strictEqual(result.valid, false);
    assert.strictEqual(result.errors.length >= 1, true);
    const missingError = result.errors.find((e) =>
      e.message.includes("missing.md"),
    );
    assert.ok(missingError);
    assert.strictEqual(missingError.type, "broken-link");

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should detect heading hierarchy issues", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "bad-headings.md"),
      `---
title: Bad Headings
---

# H1

### H3 (skipped H2)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkStructure: true,
    });

    assert.strictEqual(result.valid, false);
    const headingError = result.errors.find(
      (e) => e.type === "heading-hierarchy",
    );
    assert.ok(headingError);
    assert.strictEqual(headingError.message.includes("H2 instead of H3"), true);

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should ignore # comments inside fenced code blocks", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "maintenance.md"),
      `# Maintenance

## Overview

### Steps

\`\`\`bash
cat docs/file.md
# daily task comment
\`\`\`

\`\`\`python
# loss sketch comment
loss = mse(q, y)
\`\`\`

### Verify nodes

~~~text
# tildes too
~~~
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkStructure: true,
    });

    assert.strictEqual(result.valid, true);
    assert.strictEqual(
      result.errors.filter((e) => e.type === "heading-hierarchy").length,
      0,
    );

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should not count fenced # lines as heading anchors", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "anchors-fence.md"),
      `# Anchors

\`\`\`bash
# fake heading
\`\`\`

[link](#fake-heading)
[real](#anchors)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: true,
      checkStructure: false,
    });

    const anchorErrors = result.errors.filter(
      (e) => e.type === "broken-anchor",
    );
    assert.strictEqual(anchorErrors.length, 1);
    assert.ok(anchorErrors[0].message.includes("fake-heading"));

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it.skip("should autofix broken links", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "source.md"),
      `---
title: Source
---

# Source

[Link to target](traget.md)
`,
      "utf-8",
    );
    await fs.writeFile(
      path.join(testDir, "target.md"),
      `---
title: Target
---

# Target
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: true,
      checkLinks: true,
      checkStructure: false,
    });

    assert.strictEqual(result.fixed, 1);

    // Verify the fix
    const fixedContent = await fs.readFile(
      path.join(testDir, "source.md"),
      "utf-8",
    );
    assert.ok(fixedContent.includes("target.md"));
    assert.ok(!fixedContent.includes("traget.md"));

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should pass validation for valid markdown", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "valid.md"),
      `---
title: Valid
description: A valid markdown file
---

# Valid Heading

This is a valid markdown file with proper structure.

## Sub Heading

Proper heading hierarchy.

[Internal Link](valid)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: true,
      checkStructure: true,
    });

    assert.strictEqual(result.valid, true);
    assert.strictEqual(result.errors.length, 0);

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should skip external links", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "external.md"),
      `---
title: External Links
---

# External Links

[Google](https://google.com)
[GitHub](https://github.com)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: true,
      checkStructure: false,
    });

    assert.strictEqual(result.valid, true);
    assert.strictEqual(result.errors.length, 0);

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should detect broken anchors with diacritics in .md files", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "anchors.md"),
      `---
title: Anchors
---

# Anchors

## link sai rồi

[wrong](#link-sai-rồi)
[correct](#link-sai-roi)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: true,
      checkStructure: false,
    });

    assert.strictEqual(result.valid, false);
    const anchorErrors = result.errors.filter(
      (e) => e.type === "broken-anchor",
    );
    assert.strictEqual(anchorErrors.length, 1);
    assert.ok(anchorErrors[0].message.includes("link-sai-rồi"));

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should detect percent-encoded broken anchors in .md files", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "encoded.md"),
      `---
title: Encoded
---

# Encoded

## link sai rồi

[wrong](#link-sai-r%E1%BB%93i)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: true,
      checkStructure: false,
    });

    assert.strictEqual(result.valid, false);
    const anchorErrors = result.errors.filter(
      (e) => e.type === "broken-anchor",
    );
    assert.strictEqual(anchorErrors.length, 1);

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should use github-slugger ids for .mdx files", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "anchors.mdx"),
      `---
title: Anchors MDX
---

# Anchors MDX

## link sai rồi

[correct](#link-sai-rồi)
[wrong](#link-sai-roi)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: true,
      checkStructure: false,
    });

    // MDX headings keep diacritics (rehype-slug) — the raw anchor must
    // match the rendered id, so only #link-sai-roi is broken here.
    const anchorErrors = result.errors.filter(
      (e) => e.type === "broken-anchor",
    );
    assert.strictEqual(anchorErrors.length, 1);
    assert.ok(anchorErrors[0].message.includes("link-sai-roi"));

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should flag invalid quiz blocks", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "quiz-page.md"),
      `---
title: Quiz Page
---

# Quiz Page

\`\`\`quiz
{"questions": [{"type": "single", "question": "q", "options": ["a"], "answer": 0}]}
\`\`\`
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkStructure: false,
    });

    const quizErrors = result.errors.filter((e) => e.type === "invalid-quiz");
    assert.strictEqual(quizErrors.length, 1);
    assert.strictEqual(quizErrors[0].line, 7);
    assert.ok(quizErrors[0].message.includes("Invalid quiz schema"));

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should accept root-absolute asset paths that exist under the docs root", async () => {
    await fs.mkdir(path.join(testDir, "assets"), { recursive: true });
    await fs.mkdir(path.join(testDir, "sub"), { recursive: true });
    await fs.writeFile(path.join(testDir, "assets", "cat.png"), "png");
    await fs.writeFile(
      path.join(testDir, "sub", "page.md"),
      `---
title: Page
---

# Page

![Cat](/assets/cat.png)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkAssets: true,
      checkStructure: false,
    });

    const assetErrors = result.errors.filter(
      (e) => e.type === "absolute-path" || e.type === "missing-asset",
    );
    assert.strictEqual(assetErrors.length, 0);

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should report missing-asset for root-absolute paths that do not exist", async () => {
    await fs.mkdir(path.join(testDir, "sub"), { recursive: true });
    await fs.writeFile(
      path.join(testDir, "sub", "page.md"),
      `---
title: Page
---

# Page

![Cat](/assets/cat.png)
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkAssets: true,
      checkStructure: false,
    });

    const missing = result.errors.find((e) => e.type === "missing-asset");
    assert.ok(missing);
    assert.ok(missing.message.includes("/assets/cat.png"));
    assert.ok(
      !result.errors.some((e) => e.type === "absolute-path"),
      "missing root-absolute assets report missing-asset, not absolute-path",
    );

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should flag slide warnings without failing validation", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "deck.md"),
      `# Deck

\`\`\`slide bogus=1
Title text
---
# Second
\`\`\`
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkAssets: false,
      checkStructure: false,
    });

    const slideErrors = result.errors.filter((e) => e.type === "invalid-slides");
    assert.ok(slideErrors.length >= 2);
    assert.ok(
      slideErrors.every((e) => e.severity === "warning"),
      "unknown-attribute and setext-separator are warnings",
    );
    assert.strictEqual(
      result.valid,
      true,
      "warnings do not fail validation",
    );

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should flag invalid slide attribute values as errors with line numbers", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "deck.md"),
      `# Deck

\`\`\`slide theme=neon
# A
\`\`\`
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkAssets: false,
      checkStructure: false,
    });

    const err = result.errors.find(
      (e) => e.type === "invalid-slides" && e.message.includes("neon"),
    );
    assert.ok(err);
    assert.strictEqual(err.severity, "error");
    assert.strictEqual(err.line, 3, "points at the fence open line");
    assert.strictEqual(result.valid, false);

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should detect a slide fence closed early by a nested fence", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "deck.md"),
      `# Deck

\`\`\`slide
\`\`\`mermaid
graph TD
\`\`\`
Orphaned slide content
\`\`\`
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkAssets: false,
      checkStructure: false,
    });

    const err = result.errors.find(
      (e) =>
        e.type === "invalid-slides" && e.message.includes("closed the slide fence early"),
    );
    assert.ok(err);
    assert.strictEqual(err.severity, "error");
    assert.strictEqual(result.valid, false);

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should autofix a setext-looking separator and a fence closed early", async () => {
    await fs.mkdir(testDir, { recursive: true });
    const file = path.join(testDir, "deck.md");
    await fs.writeFile(
      file,
      `# Deck

\`\`\`slide
Title text
---
# Second
\`\`\`
`,
      "utf-8",
    );

    let result = await validateMarkdown({
      rootDir: testDir,
      autofix: true,
      checkLinks: false,
      checkAssets: false,
      checkStructure: false,
    });
    assert.strictEqual(result.fixed, 1);
    const fixed1 = await fs.readFile(file, "utf-8");
    assert.ok(
      fixed1.includes("Title text\n\n---"),
      "blank line inserted before the separator",
    );

    await fs.writeFile(
      file,
      `# Deck

\`\`\`slide
\`\`\`mermaid
graph TD
\`\`\`
Orphaned
\`\`\`
`,
      "utf-8",
    );
    result = await validateMarkdown({
      rootDir: testDir,
      autofix: true,
      checkLinks: false,
      checkAssets: false,
      checkStructure: false,
    });
    assert.strictEqual(result.fixed, 1);
    const fixed2 = await fs.readFile(file, "utf-8");
    assert.ok(
      fixed2.includes("\`\`\`\`slide"),
      "opening fence lengthened to 4 ticks",
    );
    assert.ok(
      fixed2.trimEnd().endsWith("\`\`\`\`"),
      "closing fence lengthened to 4 ticks",
    );

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it("should validate slide fences in .mdx files", async () => {
    await fs.mkdir(testDir, { recursive: true });
    await fs.writeFile(
      path.join(testDir, "deck.mdx"),
      `# Deck

\`\`\`slide theme=nope
# A
\`\`\`
`,
      "utf-8",
    );

    const result = await validateMarkdown({
      rootDir: testDir,
      autofix: false,
      checkLinks: false,
      checkAssets: false,
      checkStructure: false,
    });

    assert.ok(
      result.errors.some(
        (e) => e.type === "invalid-slides" && e.severity === "error",
      ),
    );

    // Cleanup
    await fs.rm(testDir, { recursive: true, force: true });
  });
});

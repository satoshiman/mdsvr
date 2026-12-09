import { describe, it, before, after } from "node:test";
import assert from "node:assert";
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { renderDirectory } from "../src/directory.js";
import { SettingsSchema } from "../src/settings/index.js";

describe("directory", () => {
  it("renders directory listing with folders first", async () => {
    const entries = [
      {
        name: "z-file.md",
        isDirectory: () => false,
        isFile: () => true,
        size: 100,
      } as unknown as import("node:fs").Dirent,
      {
        name: "a-folder",
        isDirectory: () => true,
        isFile: () => false,
        size: 0,
      } as unknown as import("node:fs").Dirent,
      {
        name: "b-file.txt",
        isDirectory: () => false,
        isFile: () => true,
        size: 50,
      } as unknown as import("node:fs").Dirent,
    ];

    const html = await renderDirectory({ urlPath: "/docs", entries });

    // Should contain folder
    assert.ok(html.includes("a-folder"));
    // Should contain files
    assert.ok(html.includes("z-file.md"));
    assert.ok(html.includes("b-file.txt"));
    // Should have breadcrumb
    assert.ok(html.includes("docs"));
  });

  it("shows a back button for nested directories", async () => {
    const entries: import("node:fs").Dirent[] = [];
    const html = await renderDirectory({ urlPath: "/docs", entries });

    // Parent navigation lives in the card header as an icon button
    assert.ok(html.includes('class="dir-listing-back"'));
    assert.ok(html.includes('href="../"'));
  });

  it("handles empty directory", async () => {
    const entries: import("node:fs").Dirent[] = [];
    const html = await renderDirectory({ urlPath: "/", entries });

    // Root has no parent: the back control renders disabled, not hidden
    assert.ok(html.includes('class="dir-listing-back" disabled'));
    assert.ok(!html.includes('href="../"'));
    assert.ok(html.includes("Empty directory"));
    assert.ok(html.includes("0 items"));
  });

  it("renders .md files as doc links, not folders", async () => {
    const entries = [
      {
        name: "guide.md",
        isDirectory: () => false,
        isFile: () => true,
        size: 120,
      } as unknown as import("node:fs").Dirent,
    ];

    const html = await renderDirectory({ urlPath: "/docs", entries });

    assert.ok(html.includes("📄"));
    assert.ok(html.includes('href="/docs/guide/"'));
    assert.ok(html.includes(">guide.md</a>"));
    assert.ok(!html.includes("guide.md/"));
    assert.ok(html.includes("120 B"));
  });

  it("opens raw file links in a new tab", async () => {
    const entries = [
      {
        name: "artifact.html",
        isDirectory: () => false,
        isFile: () => true,
        size: 10,
      } as unknown as import("node:fs").Dirent,
      {
        name: "report.pptx",
        isDirectory: () => false,
        isFile: () => true,
        size: 10,
      } as unknown as import("node:fs").Dirent,
      {
        name: "page.md",
        isDirectory: () => false,
        isFile: () => true,
        size: 10,
      } as unknown as import("node:fs").Dirent,
      {
        name: "sub",
        isDirectory: () => true,
        isFile: () => false,
        size: 0,
      } as unknown as import("node:fs").Dirent,
    ];

    const html = await renderDirectory({ urlPath: "/docs", entries });

    assert.ok(
      html.includes('href="/docs/artifact.html" target="_blank" rel="noopener"'),
    );
    assert.ok(
      html.includes('href="/docs/report.pptx" target="_blank" rel="noopener"'),
    );
    assert.ok(html.includes('href="/docs/page/"'));
    assert.ok(!html.includes('href="/docs/page/" target'));
    assert.ok(html.includes('href="/docs/sub/"'));
    assert.ok(!html.includes('href="/docs/sub/" target'));
  });

  it("hides README and index entries", async () => {
    const entries = [
      {
        name: "README.md",
        isDirectory: () => false,
        isFile: () => true,
        size: 10,
      } as unknown as import("node:fs").Dirent,
      {
        name: "index.html",
        isDirectory: () => false,
        isFile: () => true,
        size: 10,
      } as unknown as import("node:fs").Dirent,
      {
        name: "page.md",
        isDirectory: () => false,
        isFile: () => true,
        size: 10,
      } as unknown as import("node:fs").Dirent,
    ];

    const html = await renderDirectory({ urlPath: "/docs", entries });

    assert.ok(!html.includes("README.md"));
    assert.ok(!html.includes("index.html"));
    assert.ok(html.includes("page.md"));
    assert.ok(html.includes("1 item"));
  });

  it("renders the page title above the card when given", async () => {
    const entries: import("node:fs").Dirent[] = [];
    const html = await renderDirectory({
      urlPath: "/docs",
      entries,
      title: "Guides",
    });

    assert.ok(html.includes("<h1>Guides</h1>"));
    assert.ok(!html.includes("<h2>"));
    // No column headers or heading text inside the card
    assert.ok(!html.includes("<th"));
    assert.ok(html.includes('class="dir-listing-header"'));
    assert.ok(html.includes('class="dir-listing-toggle"'));
  });

  it("omits the heading when embedded in a document page", async () => {
    const entries: import("node:fs").Dirent[] = [];
    const html = await renderDirectory({ urlPath: "/docs", entries });

    assert.ok(!html.includes("<h1>"));
    assert.ok(!html.includes("<h2>"));
    assert.ok(!html.includes("<th"));
  });

  describe("inferred titles", () => {
    let tmpDir: string;

    before(async () => {
      tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "mdsvr-dir-"));
      await fs.writeFile(
        path.join(tmpDir, "getting-started.md"),
        "---\ntitle: Getting Started\n---\n\n# Body\n",
      );
      await fs.writeFile(path.join(tmpDir, "plain.md"), "no heading here\n");
      await fs.writeFile(path.join(tmpDir, "data.bin"), "binary");
      await fs.mkdir(path.join(tmpDir, "02-guides"));
      await fs.writeFile(
        path.join(tmpDir, "02-guides", "README.md"),
        "# Guides Overview\n",
      );
      await fs.mkdir(path.join(tmpDir, "assets"));
    });

    after(async () => {
      await fs.rm(tmpDir, { recursive: true, force: true });
    });

    it("renders inferred titles with the raw name as secondary text", async () => {
      const entries = await fs.readdir(tmpDir, { withFileTypes: true });
      const settings = SettingsSchema.parse({});
      const html = await renderDirectory({
        urlPath: "/docs",
        entries,
        listDir: tmpDir,
        settings,
      });

      // Frontmatter title replaces the raw filename as the link text
      assert.ok(html.includes(">Getting Started</a>"));
      assert.ok(html.includes('class="dir-file">getting-started.md</td>'));
      // First h1 of the folder index file labels the directory
      assert.ok(html.includes(">Guides Overview</a>"));
      assert.ok(html.includes('class="dir-file">02-guides/</td>'));
      // Folders without an index humanize the folder name
      assert.ok(html.includes(">Assets</a>"));
      // Doc files without a title humanize the basename
      assert.ok(html.includes(">Plain</a>"));
      assert.ok(html.includes('class="dir-file">plain.md</td>'));
      // Raw files keep their real name with no inference
      assert.ok(html.includes(">data.bin</a>"));
      assert.ok(!html.includes('class="dir-file">data.bin</td>'));
    });
  });
});

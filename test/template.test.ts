import { describe, it, before, after } from "node:test";
import assert from "node:assert";
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { wrapHtml } from "../src/template.js";
import { renderPage } from "../src/template/index.js";
import {
  buildSidebar,
  getPrevNext,
  renderSidebar,
} from "../src/template/sidebar.js";
import { SettingsSchema } from "../src/settings/index.js";

describe("template", () => {
  it("wraps markdown body in HTML", () => {
    const html = wrapHtml({
      title: "Test",
      body: "<p>Hello World</p>",
      filePath: "/docs/test.md",
    });

    assert.ok(html.includes("<!DOCTYPE html>"));
    assert.ok(html.includes("<title>Test</title>"));
    assert.ok(html.includes("<p>Hello World</p>"));
    assert.ok(html.includes("mdsvr")); // header logo
  });

  it("escapes HTML in title", () => {
    const html = wrapHtml({
      title: "Test <script>",
      body: "<p>content</p>",
      filePath: "/test.md",
    });

    // Should not contain raw script tag
    assert.ok(!html.includes("<script>"));
    assert.ok(html.includes("&lt;script&gt;"));
  });

  it("shows file path in header", () => {
    const html = wrapHtml({
      title: "Readme",
      body: "<h1>Title</h1>",
      filePath: "/docs/readme.md",
    });

    assert.ok(html.includes("/docs/readme.md"));
  });
});

describe("prev/next navigation", () => {
  let rootDir: string;

  before(async () => {
    // Tree deeper than sidebar.depth (2): deep pages must still get
    // prev/next links (issue #68).
    rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "mdsvr-prevnext-"));
    await fs.mkdir(path.join(rootDir, "01-a", "02-b", "03-c"), {
      recursive: true,
    });
    await fs.writeFile(path.join(rootDir, "README.md"), "# Home");
    await fs.writeFile(path.join(rootDir, "01-a", "README.md"), "# A");
    await fs.writeFile(path.join(rootDir, "01-a", "02-b", "README.md"), "# B");
    await fs.writeFile(
      path.join(rootDir, "01-a", "02-b", "03-c", "README.md"),
      "# C",
    );
    await fs.writeFile(
      path.join(rootDir, "01-a", "02-b", "03-c", "01-deep.md"),
      "# Deep One",
    );
    await fs.writeFile(
      path.join(rootDir, "01-a", "02-b", "03-c", "02-deep.md"),
      "# Deep Two",
    );
  });

  after(async () => {
    await fs.rm(rootDir, { recursive: true, force: true });
  });

  it("covers pages deeper than sidebar.depth", async () => {
    const settings = SettingsSchema.parse({});
    const sidebar = await buildSidebar(
      rootDir,
      "/01-a/02-b/03-c/01-deep/",
      settings,
    );

    const { prev, next } = getPrevNext(sidebar, "/01-a/02-b/03-c/01-deep/");
    assert.ok(prev, "deep leaf page must have a prev link");
    assert.ok(next, "deep leaf page must have a next link");
    assert.strictEqual(prev.href, "/01-a/02-b/03-c/");
    assert.strictEqual(next.href, "/01-a/02-b/03-c/02-deep/");
    assert.strictEqual(next.title, "Deep Two");
  });

  it("keeps sidebar rendering limited to navigation.sidebar.depth", async () => {
    const settings = SettingsSchema.parse({});
    const sidebar = await buildSidebar(rootDir, "/", settings);
    const html = renderSidebar(sidebar, settings);
    // depth 2 → levels 0..2 in the sidebar, level 3 stays hidden
    assert.ok(!html.includes('data-level="3"'));
    assert.ok(html.includes('data-level="2"'));
  });
});

describe("breadcrumbs", () => {
  let rootDir: string;

  before(async () => {
    rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "mdsvr-crumbs-"));
    await fs.mkdir(path.join(rootDir, "01-guide"), { recursive: true });
    await fs.writeFile(path.join(rootDir, "README.md"), "# Home");
    await fs.writeFile(
      path.join(rootDir, "01-guide", "README.md"),
      "# User Guide",
    );
    await fs.writeFile(
      path.join(rootDir, "01-guide", "02-setup.md"),
      "# Setup",
    );
  });

  after(async () => {
    await fs.rm(rootDir, { recursive: true, force: true });
  });

  function breadcrumbLabels(html: string): string[] {
    const nav = html.match(/<nav class="breadcrumbs">([\s\S]*?)<\/nav>/);
    assert.ok(nav, "breadcrumbs nav expected");
    return [...nav![1].matchAll(/>([^<]+)<\/a>|breadcrumb-current">([^<]+)</g)]
      .map((m) => m[1] ?? m[2]);
  }

  function jsonLdCrumbNames(html: string): string[] {
    const ld = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    );
    assert.ok(ld, "JSON-LD script expected");
    const graph = JSON.parse(ld![1])["@graph"] as Record<string, unknown>[];
    const crumbs = graph.find((n) => n["@type"] === "BreadcrumbList");
    assert.ok(crumbs, "BreadcrumbList node expected");
    return (crumbs!.itemListElement as Record<string, unknown>[]).map(
      (i) => i.name as string,
    );
  }

  async function render(
    settings: ReturnType<typeof SettingsSchema.parse>,
    withSidebar = true,
    urlPath = "/01-guide/02-setup/",
  ): Promise<string> {
    const sidebar = withSidebar
      ? await buildSidebar(rootDir, urlPath, settings)
      : [];
    return renderPage({
      title: urlPath.includes("02-setup") ? "Setup" : "User Guide",
      body: "<p>Body</p>",
      filePath: urlPath,
      settings,
      urlPath,
      sidebar,
    });
  }

  it("labels crumbs with sidebar/README titles by default", async () => {
    const html = await render(SettingsSchema.parse({}));
    assert.deepStrictEqual(breadcrumbLabels(html), [
      "Home",
      "User Guide",
      "Setup",
    ]);
    assert.deepStrictEqual(jsonLdCrumbNames(html), [
      "Home",
      "User Guide",
      "Setup",
    ]);
  });

  it("shows raw segment names when breadcrumbLabels is raw", async () => {
    const html = await render(
      SettingsSchema.parse({ navigation: { breadcrumbLabels: "raw" } }),
    );
    assert.deepStrictEqual(breadcrumbLabels(html), [
      "Home",
      "01-guide",
      "02-setup",
    ]);
    assert.deepStrictEqual(jsonLdCrumbNames(html), [
      "Home",
      "01-guide",
      "02-setup",
    ]);
  });

  it("falls back to raw segments for folders missing from the sidebar", async () => {
    const html = await render(SettingsSchema.parse({}), false);
    assert.deepStrictEqual(breadcrumbLabels(html), [
      "Home",
      "01-guide",
      "Setup",
    ]);
  });

  it("collapses the index-file segment on folder index pages", async () => {
    const settings = SettingsSchema.parse({});
    const html = await render(settings, true, "/01-guide/README.md");
    assert.deepStrictEqual(breadcrumbLabels(html), ["Home", "User Guide"]);
    assert.deepStrictEqual(jsonLdCrumbNames(html), ["Home", "User Guide"]);
  });

  it("collapses the index-file segment in raw mode too", async () => {
    const html = await render(
      SettingsSchema.parse({ navigation: { breadcrumbLabels: "raw" } }),
      true,
      "/01-guide/README.md",
    );
    assert.deepStrictEqual(breadcrumbLabels(html), ["Home", "01-guide"]);
  });
});

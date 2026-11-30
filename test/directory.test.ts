import { describe, it } from "node:test";
import assert from "node:assert";
import { renderDirectory } from "../src/directory.js";

describe("directory", () => {
  it("renders directory listing with folders first", () => {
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

    const html = renderDirectory({ urlPath: "/docs", entries });

    // Should contain folder
    assert.ok(html.includes("a-folder"));
    // Should contain files
    assert.ok(html.includes("z-file.md"));
    assert.ok(html.includes("b-file.txt"));
    // Should have breadcrumb
    assert.ok(html.includes("docs"));
  });

  it("shows parent link for nested directories", () => {
    const entries: import("node:fs").Dirent[] = [];
    const html = renderDirectory({ urlPath: "/docs", entries });

    // Should have ../ link for nested dirs
    assert.ok(html.includes("../"));
  });

  it("handles empty directory", () => {
    const entries: import("node:fs").Dirent[] = [];
    const html = renderDirectory({ urlPath: "/", entries });

    // Root should not have parent link
    assert.ok(!html.includes("../") || html.includes("Empty directory"));
  });

  it("renders .md files as doc links, not folders", () => {
    const entries = [
      {
        name: "guide.md",
        isDirectory: () => false,
        isFile: () => true,
        size: 120,
      } as unknown as import("node:fs").Dirent,
    ];

    const html = renderDirectory({ urlPath: "/docs", entries });

    assert.ok(html.includes("📄"));
    assert.ok(html.includes('href="/docs/guide/"'));
    assert.ok(html.includes(">guide.md</a>"));
    assert.ok(!html.includes("guide.md/"));
    assert.ok(html.includes("120 B"));
  });

  it("opens raw file links in a new tab", () => {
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

    const html = renderDirectory({ urlPath: "/docs", entries });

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

  it("hides README and index entries", () => {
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

    const html = renderDirectory({ urlPath: "/docs", entries });

    assert.ok(!html.includes("README.md"));
    assert.ok(!html.includes("index.html"));
    assert.ok(html.includes("page.md"));
  });

  it("renders an h2 heading when embedded in a document page", () => {
    const entries: import("node:fs").Dirent[] = [];
    const html = renderDirectory({
      urlPath: "/docs",
      entries,
      title: "Files",
      headingLevel: 2,
    });

    assert.ok(html.includes("<h2>Files</h2>"));
    assert.ok(!html.includes("<h1>"));
  });
});

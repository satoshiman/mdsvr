import { describe, it, beforeEach, afterEach } from "node:test";
import assert from "node:assert";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  checkForUpdate,
  formatUpdateNotice,
  isNewerVersion,
  parseVersion,
} from "../src/update-check.js";

function fakeFetch(version: string | null, status = 200): typeof fetch {
  return (async () => {
    if (version === null) throw new Error("offline");
    return new Response(JSON.stringify({ version }), { status });
  }) as typeof fetch;
}

describe("update-check", () => {
  let cacheDir: string;

  beforeEach(async () => {
    cacheDir = await mkdtemp(path.join(os.tmpdir(), "mdsvr-update-"));
  });

  afterEach(async () => {
    await rm(cacheDir, { recursive: true, force: true });
  });

  it("parses semver prefixes", () => {
    assert.deepStrictEqual(parseVersion("2.10.0"), [2, 10, 0]);
    assert.deepStrictEqual(parseVersion("v3.0.1"), [3, 0, 1]);
    assert.deepStrictEqual(parseVersion("2.10.0-beta.1"), [2, 10, 0]);
    assert.strictEqual(parseVersion("nope"), null);
  });

  it("compares versions numerically", () => {
    assert.ok(isNewerVersion("2.11.0", "2.10.0"));
    assert.ok(isNewerVersion("2.10.1", "2.10.0"));
    assert.ok(isNewerVersion("3.0.0", "2.10.0"));
    assert.ok(!isNewerVersion("2.10.0", "2.10.0"));
    assert.ok(!isNewerVersion("2.9.0", "2.10.0"));
    assert.ok(!isNewerVersion("2.10", "2.10.0"));
  });

  it("reports an update when the registry has a newer version", async () => {
    const result = await checkForUpdate({
      currentVersion: "2.10.0",
      cacheDir,
      fetchImpl: fakeFetch("2.11.0"),
    });
    assert.strictEqual(result.latestVersion, "2.11.0");
    assert.strictEqual(result.updateAvailable, true);
    const cache = JSON.parse(
      await readFile(path.join(cacheDir, "update-check.json"), "utf-8"),
    );
    assert.strictEqual(cache.latestVersion, "2.11.0");
  });

  it("does not report when already current", async () => {
    const result = await checkForUpdate({
      currentVersion: "2.11.0",
      cacheDir,
      fetchImpl: fakeFetch("2.11.0"),
    });
    assert.strictEqual(result.updateAvailable, false);
  });

  it("serves a fresh cached result without hitting the registry", async () => {
    await writeFile(
      path.join(cacheDir, "update-check.json"),
      JSON.stringify({ checkedAt: Date.now(), latestVersion: "9.9.9" }),
    );
    let called = false;
    const result = await checkForUpdate({
      currentVersion: "2.10.0",
      cacheDir,
      fetchImpl: (async () => {
        called = true;
        return new Response("{}", { status: 200 });
      }) as typeof fetch,
    });
    assert.strictEqual(called, false);
    assert.strictEqual(result.latestVersion, "9.9.9");
    assert.strictEqual(result.updateAvailable, true);
  });

  it("falls back to the cached version when the registry fails", async () => {
    await writeFile(
      path.join(cacheDir, "update-check.json"),
      JSON.stringify({
        checkedAt: Date.now() - 48 * 60 * 60 * 1000,
        latestVersion: "9.9.9",
      }),
    );
    const result = await checkForUpdate({
      currentVersion: "2.10.0",
      cacheDir,
      fetchImpl: fakeFetch(null),
    });
    assert.strictEqual(result.latestVersion, "9.9.9");
    assert.strictEqual(result.updateAvailable, true);
  });

  it("fails silently with no cache and an unreachable registry", async () => {
    const result = await checkForUpdate({
      currentVersion: "2.10.0",
      cacheDir,
      fetchImpl: fakeFetch(null),
    });
    assert.strictEqual(result.latestVersion, null);
    assert.strictEqual(result.updateAvailable, false);
  });

  it("retries a failed check after an hour, not a full day", async () => {
    const now = 1_000_000_000_000;
    await checkForUpdate({
      currentVersion: "2.10.0",
      cacheDir,
      ttlMs: 24 * 60 * 60 * 1000,
      fetchImpl: fakeFetch(null),
      now: () => now,
    });
    const cache = JSON.parse(
      await readFile(path.join(cacheDir, "update-check.json"), "utf-8"),
    );
    // checkedAt sits one hour inside the TTL, so the next run an hour later
    // treats the cache as stale and retries.
    assert.strictEqual(
      cache.checkedAt,
      now - (24 * 60 * 60 * 1000 - 60 * 60 * 1000),
    );
  });

  it("formats the upgrade notice", () => {
    const notice = formatUpdateNotice({
      currentVersion: "2.10.0",
      latestVersion: "2.11.0",
      updateAvailable: true,
    });
    assert.ok(notice.includes("2.11.0"));
    assert.ok(notice.includes("2.10.0"));
    assert.ok(notice.includes("npx mdsvr@latest"));
  });
});

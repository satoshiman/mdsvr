import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const REGISTRY_URL = "https://registry.npmjs.org/mdsvr/latest";
const CACHE_FILE = "update-check.json";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
// A failed check retries after an hour instead of the full day so a brief
// outage does not silence the notice for long.
const FAILURE_RETRY_MS = 60 * 60 * 1000;
const DEFAULT_TIMEOUT_MS = 2000;

export interface UpdateCheckResult {
  currentVersion: string;
  latestVersion: string | null;
  updateAvailable: boolean;
}

export interface UpdateCheckOptions {
  currentVersion: string;
  cacheDir?: string;
  ttlMs?: number;
  timeoutMs?: number;
  registryUrl?: string;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

export function parseVersion(
  version: string,
): [number, number, number] | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

export function isNewerVersion(latest: string, current: string): boolean {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

/** Per-user cache dir for the last check result (platform conventions). */
export function updateCacheDir(): string {
  const home = os.homedir();
  if (process.platform === "darwin") {
    return path.join(home, "Library", "Caches", "mdsvr");
  }
  if (process.platform === "win32") {
    const base =
      process.env.LOCALAPPDATA ?? path.join(home, "AppData", "Local");
    return path.join(base, "mdsvr", "Cache");
  }
  const base = process.env.XDG_CACHE_HOME ?? path.join(home, ".cache");
  return path.join(base, "mdsvr");
}

interface UpdateCache {
  checkedAt: number;
  latestVersion: string | null;
}

async function readCache(cacheDir: string): Promise<UpdateCache | null> {
  try {
    const raw: unknown = JSON.parse(
      await readFile(path.join(cacheDir, CACHE_FILE), "utf-8"),
    );
    const cache = raw as Partial<UpdateCache>;
    if (typeof cache.checkedAt !== "number") return null;
    return {
      checkedAt: cache.checkedAt,
      latestVersion:
        typeof cache.latestVersion === "string" ? cache.latestVersion : null,
    };
  } catch {
    return null;
  }
}

async function writeCache(
  cacheDir: string,
  cache: UpdateCache,
): Promise<void> {
  try {
    await mkdir(cacheDir, { recursive: true });
    await writeFile(
      path.join(cacheDir, CACHE_FILE),
      JSON.stringify(cache),
      "utf-8",
    );
  } catch {
    // A read-only or missing cache dir must never break the CLI.
  }
}

/**
 * Compare the running version against `mdsvr@latest` on the npm registry.
 * Results cache for `ttlMs` (default 24h); the check fails silently and
 * falls back to the last known version when offline.
 */
export async function checkForUpdate(
  opts: UpdateCheckOptions,
): Promise<UpdateCheckResult> {
  const finish = (latestVersion: string | null): UpdateCheckResult => ({
    currentVersion: opts.currentVersion,
    latestVersion,
    updateAvailable:
      latestVersion !== null &&
      isNewerVersion(latestVersion, opts.currentVersion),
  });

  const now = (opts.now ?? Date.now)();
  const cacheDir = opts.cacheDir ?? updateCacheDir();
  const ttlMs = opts.ttlMs ?? CACHE_TTL_MS;

  const cached = await readCache(cacheDir);
  if (cached && now - cached.checkedAt < ttlMs) {
    return finish(cached.latestVersion);
  }

  try {
    const res = await (opts.fetchImpl ?? fetch)(
      opts.registryUrl ?? REGISTRY_URL,
      {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(opts.timeoutMs ?? DEFAULT_TIMEOUT_MS),
      },
    );
    if (!res.ok) throw new Error(`registry responded ${res.status}`);
    const data = (await res.json()) as { version?: unknown };
    const latestVersion =
      typeof data.version === "string" ? data.version : null;
    await writeCache(cacheDir, { checkedAt: now, latestVersion });
    return finish(latestVersion);
  } catch {
    // Back off for FAILURE_RETRY_MS so an unreachable registry does not get
    // hit on every launch; still report the last known version if any.
    const backoff = Math.max(0, ttlMs - FAILURE_RETRY_MS);
    await writeCache(cacheDir, {
      checkedAt: now - backoff,
      latestVersion: cached?.latestVersion ?? null,
    });
    return finish(cached?.latestVersion ?? null);
  }
}

export function formatUpdateNotice(result: UpdateCheckResult): string {
  return `[!] mdsvr ${result.latestVersion} is available (current: ${result.currentVersion}). Run \`npx mdsvr@latest\` or \`npm i -g mdsvr@latest\` to upgrade.`;
}

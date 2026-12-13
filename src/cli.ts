#!/usr/bin/env node

import { createServer, getNetworkAddress } from "./server.js";
import path from "node:path";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  validateSettingsFile,
  generateDefaultSettings,
} from "./settings/index.js";
import {
  checkForUpdate,
  formatUpdateNotice,
  type UpdateCheckResult,
} from "./update-check.js";

interface ParsedArgs {
  dir: string;
  dirSpecified: boolean;
  port: number;
  host: string;
  open: boolean;
  silent: boolean;
  version: boolean;
  help: boolean;
  init: boolean;
  validate: boolean;
  validateMd: boolean;
  autofix: boolean;
  watchSettings: boolean;
  export: string | null;
  forceOg: boolean;
  noUpdateCheck: boolean;
}

function parseArgs(argv: string[]): ParsedArgs {
  const args: ParsedArgs = {
    dir: ".",
    dirSpecified: false,
    port: 1800,
    host: "localhost",
    open: false,
    silent: false,
    version: false,
    help: false,
    init: false,
    validate: false,
    validateMd: false,
    autofix: false,
    watchSettings: true,
    export: null,
    forceOg: false,
    noUpdateCheck: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    if (arg === "--help" || arg === "-h") {
      args.help = true;
    } else if (arg === "--version" || arg === "-v") {
      args.version = true;
    } else if (arg === "--port" || arg === "-p") {
      const val = argv[++i];
      if (val) args.port = parseInt(val, 10);
    } else if (arg === "--host") {
      const val = argv[++i];
      if (val) args.host = val;
    } else if (arg === "--open" || arg === "-o") {
      args.open = true;
    } else if (arg === "--silent" || arg === "-s") {
      args.silent = true;
    } else if (arg === "--init") {
      args.init = true;
    } else if (arg === "--validate") {
      args.validate = true;
    } else if (arg === "--validate-md") {
      args.validateMd = true;
    } else if (arg === "--autofix") {
      args.autofix = true;
    } else if (arg === "--no-watch") {
      args.watchSettings = false;
    } else if (arg === "--export" || arg === "-e") {
      const val = argv[++i];
      // If value provided and not a flag, use it; otherwise null for default
      if (val && !val.startsWith("-")) {
        args.export = val;
      } else {
        if (val) i--; // Put back if it's a flag
        args.export = null; // Will use default _html folder
      }
    } else if (arg === "--force-og") {
      args.forceOg = true;
    } else if (arg === "--no-update-check") {
      args.noUpdateCheck = true;
    } else if (!arg.startsWith("--") && !arg.startsWith("-")) {
      args.dir = arg;
      args.dirSpecified = true;
    }
  }

  return args;
}

function printHelp(): void {
  console.log(`
Usage: mdsvr [dir] [options]

Options:
  [dir]              Root directory to serve (default: .)
  -p, --port N       Port number (default: 1800)
  --host H           Bind address (default: localhost)
  -o, --open         Auto-open browser
  -s, --silent       Suppress console output
  -e, --export [PATH]  Export static HTML (default: _html/public in input dir)
  --force-og         Force full OG image regeneration (skip incremental)
  --init             Create a starter _mdsvr/settings.json in [dir]
  --validate         Validate _mdsvr/settings.json and exit
  --validate-md      Validate all markdown files and exit
  --autofix          Auto-fix markdown validation errors (use with --validate-md)
  --no-watch         Disable _mdsvr/settings.json hot-reload
  --no-update-check  Skip the npm registry check for a newer mdsvr release
  -v, --version      Print version
  -h, --help         Print this help

Examples:
  mdsvr ./docs
  mdsvr ./notes --port 4000 --open
  mdsvr . --host 0.0.0.0 --port 8080
  mdsvr ./docs --export       # Export to ./_html/public
  mdsvr ./docs -e ./output    # Export to custom directory
  mdsvr ./docs --export --force-og  # Export with full OG regeneration
  mdsvr ./docs --init
  mdsvr ./docs --validate
  mdsvr ./docs --validate-md
  mdsvr ./docs --validate-md --autofix
`);
}

async function getVersion(): Promise<string> {
  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const pkgPath = path.join(__dirname, "..", "package.json");
    const pkg = JSON.parse(await readFile(pkgPath, "utf-8"));
    return pkg.version || "1.0.0";
  } catch {
    return "1.0.0";
  }
}

async function openBrowser(url: string): Promise<void> {
  const { exec } = await import("node:child_process");
  const platform = process.platform;
  const cmd =
    platform === "darwin"
      ? `open`
      : platform === "win32"
        ? `start`
        : `xdg-open`;
  exec(`${cmd} "${url}"`);
}

async function initSettings(dir: string): Promise<void> {
  const settingsPath = path.join(dir, "_mdsvr/settings.json");
  const defaultSettings = generateDefaultSettings();
  await mkdir(path.join(dir, "_mdsvr"), { recursive: true });
  await writeFile(
    settingsPath,
    JSON.stringify(defaultSettings, null, 2),
    "utf-8",
  );
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));

  if (args.help) {
    printHelp();
    process.exit(0);
  }

  if (args.version) {
    const version = await getVersion();
    console.log(`mdsvr v${version}`);
    process.exit(0);
  }

  // Kick off the npm update check early so it overlaps the real work. It
  // never blocks startup: dev-server runs print the notice when the check
  // resolves, one-shot commands await it right before exiting.
  const updateCheck =
    args.noUpdateCheck || process.env.MDSVR_NO_UPDATE_CHECK
      ? null
      : checkForUpdate({ currentVersion: await getVersion() });

  const printUpdateNotice = (result: UpdateCheckResult) => {
    if (!args.silent && result.updateAvailable) {
      console.warn(`\n  ${formatUpdateNotice(result)}\n`);
    }
  };

  const reportUpdateAndExit = async (code: number): Promise<never> => {
    if (updateCheck) printUpdateNotice(await updateCheck);
    process.exit(code);
  };

  // If no directory specified, serve default-docs directory
  let dir = args.dir;
  if (!args.dirSpecified) {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    dir = path.join(__dirname, "..", "default-docs");
  }

  const absoluteDir = path.resolve(dir);

  // Handle --init
  if (args.init) {
    try {
      await initSettings(absoluteDir);
      console.log(
        `\n  ✔ Created ${args.dir}/_mdsvr/settings.json with defaults`,
      );
      console.log(`  ✔ Run \`npx mdsvr ${args.dir}\` to start\n`);
      await reportUpdateAndExit(0);
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
      await reportUpdateAndExit(1);
    }
  }

  // Handle --validate
  if (args.validate) {
    try {
      const result = await validateSettingsFile(absoluteDir);
      if (result.valid) {
        console.log(`\n  ✔ _mdsvr/settings.json is valid\n`);
        await reportUpdateAndExit(0);
      } else {
        console.log(`\n  ✖ _mdsvr/settings.json has errors:`);
        result.errors?.forEach((e) => console.log(`    - ${e}`));
        console.log();
        await reportUpdateAndExit(1);
      }
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
      await reportUpdateAndExit(1);
    }
  }

  // Handle --validate-md
  if (args.validateMd) {
    try {
      const { validateMarkdown } = await import("./validator/index.js");
      const result = await validateMarkdown({
        rootDir: absoluteDir,
        autofix: args.autofix,
        checkLinks: true,
        checkStructure: true,
        checkAssets: true,
      });

      const hardErrors = result.errors.filter(
        (e) => (e.severity ?? "error") === "error",
      );
      const warnings = result.errors.filter((e) => e.severity === "warning");

      const printIssues = (issues: any[]) => {
        const byFile = new Map<string, any[]>();
        issues.forEach((e) => {
          if (!byFile.has(e.file)) byFile.set(e.file, []);
          byFile.get(e.file)!.push(e);
        });
        let index = 1;
        byFile.forEach((fileErrors: any[], file: string) => {
          console.log(`\n  📄 ${file}`);
          fileErrors.forEach((e: any) => {
            const icon = e.icon || "⚠️";
            const tag = e.severity === "warning" ? "warning" : "error";
            console.log(
              `    ${index}. ${icon} Line ${e.line}: ${e.type} (${tag})`,
            );
            console.log(`       ${e.message}`);
            if (e.suggestion) {
              console.log(`       ➤ ${e.suggestion}`);
            }
            index++;
          });
        });
      };

      if (result.valid) {
        if (warnings.length > 0) {
          console.log(`\n  ⚠ ${warnings.length} validation warning(s):`);
          printIssues(warnings);
          console.log(`\n  ✅ All markdown files are valid\n`);
        } else {
          console.log(`\n  ✅ All markdown files are valid\n`);
        }
        await reportUpdateAndExit(0);
      } else {
        console.log(
          `\n  ❌ Found ${hardErrors.length} validation error(s)` +
            (warnings.length ? ` and ${warnings.length} warning(s):` : ":"),
        );
        printIssues(result.errors);

        if (args.autofix && result.fixed > 0) {
          console.log(`\n  ✨ Auto-fixed ${result.fixed} error(s)\n`);
        }
        console.log();
        await reportUpdateAndExit(1);
      }
    } catch (err) {
      console.error("Error:", err instanceof Error ? err.message : err);
      await reportUpdateAndExit(1);
    }
  }

  // Handle --export
  if (
    args.export !== null ||
    process.argv.includes("--export") ||
    process.argv.includes("-e")
  ) {
    try {
      const { loadSettings } = await import("./settings/index.js");
      const { exportStaticSite } =
        await import("./generators/static-export.js");

      const settings = await loadSettings(absoluteDir);
      // Default to _html/public folder in input directory if no output specified
      const outputDir =
        args.export || path.join(absoluteDir, "_html", "public");
      await exportStaticSite({
        rootDir: absoluteDir,
        outputDir,
        settings,
        silent: args.silent,
        forceOg: args.forceOg,
      });

      if (!args.silent) {
        console.log(`\n  ✔ Static site exported to: ${outputDir}\n`);
      }
      await reportUpdateAndExit(0);
    } catch (err) {
      console.error("Export error:", err instanceof Error ? err.message : err);
      await reportUpdateAndExit(1);
    }
  }

  try {
    const server = await createServer(dir, {
      port: args.port,
      host: args.host,
      open: args.open,
      silent: args.silent,
      watchSettings: args.watchSettings,
    });

    const version = await getVersion();
    const settings = server.settings;

    if (!args.silent) {
      console.log(`\n  mdsvr v${version}\n`);
      console.log(`  Local:    ${server.url}`);

      const networkAddr = getNetworkAddress();
      if (args.host !== "localhost" && networkAddr) {
        console.log(`  Network:  http://${networkAddr}:${server.port}`);
      }

      console.log(`\n  Serving  ${absoluteDir}`);
      console.log(
        `  Settings ${settings.site.title !== "mdsvr Docs" ? "loaded" : "using defaults"}`,
      );
      console.log(
        `  MDX      ${settings.mdx.enabled ? "enabled" : "disabled"}`,
      );
      console.log(
        `  Search   ${settings.search.enabled ? "enabled" : "disabled"}`,
      );
      if (settings.seo.generateSitemap) {
        console.log(`  Sitemap  ${server.url}/sitemap.xml`);
      }

      console.log(`\n  Hit Ctrl+C to stop.\n`);
    }

    // Non-blocking: the notice lands after the banner once the registry
    // check resolves (cached results resolve on the next microtask).
    updateCheck?.then(printUpdateNotice);

    if (args.open) {
      await openBrowser(server.url);
    }

    // Graceful shutdown - use once() and flag to prevent multiple shutdowns
    let isShuttingDown = false;
    process.once("SIGINT", async () => {
      if (isShuttingDown) return;
      isShuttingDown = true;
      if (!args.silent) {
        console.log("\nShutting down...");
      }
      server.close();
      process.exit(0);
    });
  } catch (err) {
    console.error("Error:", err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

main();

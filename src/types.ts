import type { Settings } from "./settings/index.js";

/**
 * "dynamic" mode is used by the HTTP adapter (router); "static" mode is
 * used by the static exporter. Declared here (not render-page.ts) so the
 * renderer layer can consume it without importing back up.
 */
export type RenderMode = "dynamic" | "static";

export interface ServeOptions {
  port?: number;
  host?: string;
  open?: boolean;
  silent?: boolean;
  watchSettings?: boolean;
}

export interface ServerInstance {
  close(): Promise<void>;
  port: number;
  host: string;
  url: string;
  settings: Settings;
  reloadSettings(): Promise<void>;
}

import { z } from "zod";
import {
  DEFAULT_SERVE_EXTENSIONS,
  DEFAULT_BLOCK_EXTENSIONS,
  DEFAULT_HIDDEN_FILES,
  DEFAULT_INDEX_FILES,
  DEFAULT_STATIC_FOLDERS,
} from "./defaults.js";
import {
  SLIDE_LAYOUTS,
  SLIDE_NOTES_POLICIES,
  SLIDE_RATIOS,
  SLIDE_THEMES,
  SLIDE_TRANSITIONS,
  SLIDE_VALIGNS,
} from "../renderer/slides.js";

export const LogoSchema = z.object({
  src: z.string(),
  alt: z.string().default("Logo"),
  href: z.string().default("/"),
});

export const SiteAuthorSchema = z.object({
  name: z.string(),
  url: z.string().optional(),
});

export const SiteSchema = z.object({
  title: z.string().default("mdsvr Docs"),
  description: z.string().default(""),
  baseUrl: z.string().url().optional(),
  language: z.string().default("en"),
  logo: LogoSchema.optional(),
  favicon: z.string().optional(),
  author: SiteAuthorSchema.optional(),
});

export const AppearanceSchema = z.object({
  defaultTheme: z.enum(["light", "dark", "system"]).default("system"),
  allowThemeToggle: z.boolean().default(true),
  accentColor: z.string().default("#0969da"),
  codeTheme: z
    .object({
      light: z.string().default("github"),
      dark: z.string().default("github-dark"),
    })
    .default({}),
  fontFamily: z
    .object({
      body: z.string().optional(),
      code: z.string().optional(),
      heading: z.string().nullable().optional(),
    })
    .default({}),
});

export const NavigationSchema = z.object({
  sidebar: z
    .object({
      enabled: z.boolean().default(true),
      autoGenerate: z.boolean().default(true),
      showFileCount: z.boolean().default(false),
      collapsible: z.boolean().default(true),
      defaultOpen: z.boolean().default(true),
      depth: z.number().default(2),
      docsOnly: z.boolean().default(false),
      orderBy: z
        .enum(["alphabetical", "prior-dir", "manual"])
        .default("alphabetical"),
      manualOrder: z.array(z.string()).optional(),
    })
    .default({}),
  breadcrumbs: z.boolean().default(true),
  // Breadcrumb label source: "title" uses the sidebar/README-inferred
  // title for each segment; "raw" shows the literal path segment
  // (e.g. "02-folder-name").
  breadcrumbLabels: z.enum(["title", "raw"]).default("title"),
  prevNextLinks: z.boolean().default(true),
  tocEnabled: z.boolean().default(true),
  tocMaxDepth: z.number().default(3),
  editOnGithub: z
    .object({
      enabled: z.boolean().default(false),
      repo: z.string().optional(),
      branch: z.string().default("main"),
      docsDir: z.string().default("docs/"),
    })
    .default({}),
});

export const SearchSchema = z.object({
  enabled: z.boolean().default(true),
  placeholder: z.string().default("Search docs..."),
  maxResults: z.number().default(10),
});

export const OgSchema = z.object({
  enabled: z.boolean().default(true),
  template: z.string().default("default"),
  imageFormat: z.enum(["jpg", "png"]).default("jpg"),
  generateOnServe: z.boolean().default(false),
  fontFamily: z.string().default("Inter"),
  colors: z
    .object({
      background: z.string().default("#0a0a0f"),
      text: z.string().default("#ffffff"),
      accent: z.string().default("#0969da"),
    })
    .default({}),
});

export const VerificationSchema = z.object({
  google: z.string().optional(),
  bing: z.string().optional(),
  yandex: z.string().optional(),
  pinterest: z.string().optional(),
  naver: z.string().optional(),
});

export const SeoSchema = z.object({
  // Optional. When unset, titles render as "<page title> | <site title>".
  titleTemplate: z.string().optional(),
  defaultImage: z.string().optional(),
  twitterCard: z
    .enum(["summary", "summary_large_image"])
    .default("summary_large_image"),
  twitterSite: z.string().optional(),
  noIndex: z.boolean().default(false),
  // When true, auto-generated directory listing pages emit
  // `noindex, nofollow` and are excluded from the sitemap.
  noIndexDirectoryPages: z.boolean().default(false),
  generateSitemap: z.boolean().default(true),
  generateRobotsTxt: z.boolean().default(true),
  generateRssFeed: z.boolean().default(false),
  // Emits /llms.txt (page index) and /llms-full.txt (full markdown corpus)
  // for LLM consumers; custom files in the docs root override.
  generateLlmsTxt: z.boolean().default(true),
  structuredData: z.boolean().default(true),
  verification: VerificationSchema.default({}),
  rss: z
    .object({
      title: z.string(),
      feedUrl: z.string().default("/feed.xml"),
      siteUrl: z.string().url(),
    })
    .optional(),
  og: OgSchema.default({}),
});

export const FilesSchema = z.object({
  extensions: z
    .object({
      serve: z.array(z.string()).default(DEFAULT_SERVE_EXTENSIONS),
      block: z.array(z.string()).default(DEFAULT_BLOCK_EXTENSIONS),
      hidden: z.array(z.string()).default(DEFAULT_HIDDEN_FILES),
    })
    .default({}),
  indexFiles: z.array(z.string()).default(DEFAULT_INDEX_FILES),
  ignorePatterns: z.array(z.string()).default([]),
  staticFolders: z.array(z.string()).default(DEFAULT_STATIC_FOLDERS),
});

export const MdxSchema = z.object({
  enabled: z.boolean().default(true),
  components: z.record(z.boolean()).default({}),
  remarkPlugins: z.array(z.string()).default([]),
  rehypePlugins: z.array(z.string()).default([]),
});

export const SlidesSchema = z.object({
  enabled: z.boolean().default(true),
  theme: z.enum(SLIDE_THEMES).default("auto"),
  ratio: z.enum(SLIDE_RATIOS).default("16:9"),
  layout: z.enum(SLIDE_LAYOUTS).default("default"),
  transition: z.enum(SLIDE_TRANSITIONS).default("slide"),
  // Vertical anchor for slides that underfill the canvas; layout defaults
  // apply when unset (see LAYOUT_VALIGN).
  valign: z.enum(SLIDE_VALIGNS).optional(),
  // Shrink slide text until content fits the canvas (client-side autofit).
  fit: z.boolean().default(false),
  // Speaker notes: "auto" keeps them in dynamic serve but strips them from
  // static export; "include" always emits; "strip" always drops.
  notes: z.enum(SLIDE_NOTES_POLICIES).default("auto"),
});

export const FooterSchema = z.object({
  text: z.string().default("Built with mdsvr"),
  links: z
    .array(
      z.object({
        label: z.string(),
        href: z.string(),
      }),
    )
    .default([]),
});

export const DirListingSchema = z.object({
  // Master switch for the file table on auto-index pages (dirs without a
  // README/index) and the table appended below README/index pages.
  enabled: z.boolean().default(true),
  // README/index pages append the directory listing table by default; set
  // true to render only the document content. Frontmatter `dirListing`
  // overrides per page.
  hideWhenReadme: z.boolean().default(false),
});

export const GenerateSchema = z.object({
  basePath: z.string().default(""),
  outputDir: z.string().default("dist"),
  // When true, dynamic serve rewrites .md/.mdx links to clean URLs
  // (matching static export) and redirects .md/.mdx URLs to clean URLs.
  cleanUrls: z.boolean().default(false),
});

export const AnalyticsSchema = z.object({
  // GA4 measurement ID, e.g. "G-XXXXXXXXXX" — emits gtag.js.
  googleAnalytics: z.string().optional(),
  // GTM container ID, e.g. "GTM-XXXXXXX" — head script + body noscript.
  googleTagManager: z.string().optional(),
  // Microsoft Clarity project ID — emits the clarity inline snippet.
  clarity: z.string().optional(),
  plausible: z
    .object({
      domain: z.string(),
      // Self-hosted instances can override the script URL.
      scriptSrc: z.string().default("https://plausible.io/js/script.js"),
    })
    .optional(),
  umami: z
    .object({
      websiteId: z.string(),
      scriptSrc: z.string().default("https://cloud.umami.is/script.js"),
    })
    .optional(),
  // Raw snippets appended verbatim to the end of <head>. Trusted content:
  // only ever read from the site owner's settings.json (ADR-0008).
  customHead: z.array(z.string()).default([]),
});

export const SettingsSchema = z.object({
  $schema: z.string().optional(),
  site: SiteSchema.default({}),
  appearance: AppearanceSchema.default({}),
  seo: SeoSchema.default({}),
  navigation: NavigationSchema.default({}),
  search: SearchSchema.default({}),
  files: FilesSchema.default({}),
  dirListing: DirListingSchema.default({}),
  mdx: MdxSchema.default({}),
  slides: SlidesSchema.default({}),
  footer: FooterSchema.default({}),
  generate: GenerateSchema.default({}),
  analytics: AnalyticsSchema.default({}),
});

export type Settings = z.infer<typeof SettingsSchema>;
export type Logo = z.infer<typeof LogoSchema>;
export type SiteAuthor = z.infer<typeof SiteAuthorSchema>;
export type Site = z.infer<typeof SiteSchema>;
export type Appearance = z.infer<typeof AppearanceSchema>;
export type Navigation = z.infer<typeof NavigationSchema>;
export type Search = z.infer<typeof SearchSchema>;
export type Seo = z.infer<typeof SeoSchema>;
export type Og = z.infer<typeof OgSchema>;
export type Files = z.infer<typeof FilesSchema>;
export type DirListing = z.infer<typeof DirListingSchema>;
export type Mdx = z.infer<typeof MdxSchema>;
export type Slides = z.infer<typeof SlidesSchema>;
export type Footer = z.infer<typeof FooterSchema>;
export type Generate = z.infer<typeof GenerateSchema>;
export type Analytics = z.infer<typeof AnalyticsSchema>;
export type Verification = z.infer<typeof VerificationSchema>;

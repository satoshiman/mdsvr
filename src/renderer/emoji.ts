import emojiDefs from "markdown-it-emoji/lib/data/full.mjs";

export { emojiDefs };

const EMOJI_SHORTCODE_RE = /:([a-zA-Z0-9_+-]+):/g;

/** Replace `:shortcode:` sequences with emoji glyphs from the shared map. */
export function emojify(text: string): string {
  return text.replace(
    EMOJI_SHORTCODE_RE,
    (match, name: string) => emojiDefs[name] ?? match,
  );
}

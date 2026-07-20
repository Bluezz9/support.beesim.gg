/**
 * Discord-style global search parsing for the staff dashboard.
 *
 * Supported syntax (can be combined):
 *   from:<name>   — tickets owned by a matching Discord username or IGN
 *                   (quote names with spaces: from:"Some User")
 *   has:link      — tickets containing a message with a URL
 *   has:image     — tickets containing an image attachment or image URL
 *   has:file      — tickets containing a non-image file attachment
 *   anything else — free text matched against subject, IGN, ticket ID and
 *                   message content
 */

export type HasFilter = "link" | "image" | "file";

export interface ParsedSearch {
  from: string | null;
  has: HasFilter[];
  /** Remaining free-text terms, space-joined, lowercased. */
  text: string;
}

const HAS_VALUES: HasFilter[] = ["link", "image", "file"];

const TOKEN_RE = /(from|has):(?:"([^"]*)"|(\S+))|(\S+)/gi;

export function parseSearchQuery(raw: string): ParsedSearch {
  const result: ParsedSearch = { from: null, has: [], text: "" };
  const textTerms: string[] = [];

  for (const match of raw.matchAll(TOKEN_RE)) {
    const [, key, quoted, bare, plain] = match;
    if (key) {
      const value = (quoted ?? bare ?? "").trim();
      if (key.toLowerCase() === "from") {
        if (value) result.from = value;
      } else {
        const v = value.toLowerCase() as HasFilter;
        if (HAS_VALUES.includes(v)) {
          if (!result.has.includes(v)) result.has.push(v);
        } else if (value) {
          textTerms.push(value);
        }
      }
    } else if (plain) {
      textTerms.push(plain);
    }
  }

  result.text = textTerms.join(" ").toLowerCase();
  return result;
}

const LINK_RE = /(https?:\/\/|www\.)\S+/i;
const IMAGE_URL_RE = /(https?:\/\/|www\.)\S+?\.(?:png|jpe?g|gif|webp)(?:\?\S*)?(?:\b|$)/i;

/** Message-row shape needed by the matchers below. */
export interface SearchableMessage {
  content: string;
  attachment_type: string | null;
}

export function messageHasLink(m: SearchableMessage): boolean {
  return LINK_RE.test(m.content);
}

export function messageHasImage(m: SearchableMessage): boolean {
  return m.attachment_type === "image" || IMAGE_URL_RE.test(m.content);
}

export function messageHasFile(m: SearchableMessage): boolean {
  return m.attachment_type === "file";
}

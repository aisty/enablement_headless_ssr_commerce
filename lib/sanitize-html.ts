import createDOMPurify from "dompurify";
import { JSDOM } from "jsdom";

// Server-only: import this from Server Components, never from "use client" files (jsdom is a Node library).
// DOMPurify needs a DOM. In the browser it uses `window`; on the server (where the PDP renders) there is none,
// so `DOMPurify.sanitize` doesn't exist. Give it a jsdom window instead. Created once per server process.
const DOMPurify = createDOMPurify(new JSDOM("").window);

// Product descriptions use simple formatting only. Headings are mapped to <h3>/<h4> so they stay below the
// page's <h1> product name.
const ALLOWED_TAGS = ["p", "br", "strong", "b", "em", "i", "ul", "ol", "li", "h1", "h2", "h3", "h4"];

/** Sanitizes catalog HTML (e.g. `ec_description`) for `dangerouslySetInnerHTML`: formatting tags only, no attributes. */
export function sanitizeProductHtml(html: string): string {
  const clean = DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR: [] });
  return clean.replace(/<(\/?)h1>/g, "<$1h3>").replace(/<(\/?)h2>/g, "<$1h4>");
}

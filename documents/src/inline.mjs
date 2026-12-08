// Inline rich text and bidirectional isolation for the document system (DS-9).
//
// A paragraph, bullet, heading or table cell is either a plain string or an array of inline
// nodes. The model is deliberately small: text, strong, em, code and link. Anything else is a
// validation error, not a silently dropped decoration.
export const INLINE_TYPES = Object.freeze(["text", "strong", "em", "code", "link"]);
const INLINE_FIELDS = new Set(["type", "value", "text", "href"]);

// Characters that make an otherwise plain token directional: FSI/PDI wrap it so a URL, phone
// number or code fragment inside Arabic text keeps its own reading order.
const FSI = "\u2068";
const PDI = "\u2069";
const ASCII_PRINTABLE = /^[\x21-\x7E]+$/;
const HAS_LATIN_OR_DIGIT = /[A-Za-z0-9]/;

function fail(message) {
  throw new Error("TKA Document System: " + message);
}

/** Normalises a string or inline array into a list of validated inline nodes. */
export function normalizeInline(value, label) {
  if (typeof value === "string") {
    if (value.trim().length === 0) fail(label + " must not be empty");
    return [{ type: "text", value }];
  }
  if (!Array.isArray(value) || value.length === 0) fail(label + " must be a string or a non-empty array of inline nodes");
  return value.map((node, index) => {
    const at = label + "[" + index + "]";
    if (!node || typeof node !== "object" || Array.isArray(node)) fail(at + " must be an inline node object");
    for (const key of Object.keys(node)) if (!INLINE_FIELDS.has(key)) fail(at + " has unsupported field " + key);
    if (!INLINE_TYPES.includes(node.type)) fail(at + ".type must be one of " + INLINE_TYPES.join(", "));
    if (node.type === "link") {
      if (typeof node.text !== "string" || node.text.trim().length === 0) fail(at + ".text must be a non-empty string");
      if (typeof node.href !== "string" || node.href.trim().length === 0) fail(at + ".href must be a non-empty string");
      if (/^\s*(?:javascript|data|vbscript):/i.test(node.href)) fail(at + ".href uses a scheme that is not allowed in a document");
      return { type: "link", text: node.text, href: node.href };
    }
    if (typeof node.value !== "string" || node.value.trim().length === 0) fail(at + ".value must be a non-empty string");
    return { type: node.type, value: node.value };
  });
}

/** Plain text of an inline list, without isolation characters. */
export function inlineText(nodes) {
  return nodes.map((node) => (node.type === "link" ? node.text : node.value)).join("");
}

/**
 * Splits a string into runs that read left-to-right and runs that do not. Office formats mark the
 * LTR fragments as their own runs (`w:rtl val=false`, `rtlMode: false`), which is the native way to
 * keep a URL, phone number or Latin code in order inside an Arabic paragraph. Invisible FSI/PDI
 * markers are not used: LibreOffice and PowerPoint handle per-run direction better, and markers
 * survive into text extraction where they corrupt the words.
 */
export function splitDirectionalRuns(text, direction) {
  const value = String(text);
  if (direction !== "rtl") return [{ text: value, ltr: false }];
  const runs = [];
  for (const token of value.split(/(\s+)/)) {
    if (!token) continue;
    const ltr = !/^\s+$/.test(token) && ASCII_PRINTABLE.test(token) && HAS_LATIN_OR_DIGIT.test(token);
    const last = runs[runs.length - 1];
    if (last && last.ltr === ltr) last.text += token;
    else runs.push({ text: token, ltr });
  }
  return runs.length ? runs : [{ text: "", ltr: false }];
}

/** HTML-safe text with each LTR run isolated in a <bdi> element. */
export function isolateHtml(text, direction) {
  const escape = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  if (direction !== "rtl") return escape(text);
  return String(text)
    .split(/(\s+)/)
    .map((token) => {
      if (!token || /^\s+$/.test(token)) return escape(token);
      if (!ASCII_PRINTABLE.test(token) || !HAS_LATIN_OR_DIGIT.test(token)) return escape(token);
      return '<bdi dir="ltr">' + escape(token) + "</bdi>";
    })
    .join("");
}

/** Escapes a URL for an HTML attribute, refusing anything that is not http(s), mailto or relative. */
export function safeHref(href) {
  const value = String(href).trim();
  if (/^(?:https?:\/\/|mailto:)/i.test(value)) return value;
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) fail("unsupported link scheme in " + value);
  return value;
}

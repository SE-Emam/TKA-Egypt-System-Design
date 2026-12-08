// Image blocks for the document system (DS-9).
//
// Images are local files referenced relative to the document. A document never fetches a remote
// image while rendering: an export has to be reproducible offline, and a renderer that follows an
// arbitrary URL is a data-leak path. The HTML export inlines the bytes so the file stays
// self-contained; DOCX and PPTX embed the same bytes.
import { existsSync, readFileSync } from "node:fs";
import { extname, isAbsolute, resolve, relative } from "node:path";

export const IMAGE_EXTENSIONS = Object.freeze([".png", ".jpg", ".jpeg"]);

function fail(message) {
  throw new Error("TKA Document System: " + message);
}

/** Intrinsic pixel size of a PNG or JPEG, read from the file header. */
export function imageSize(buffer) {
  if (buffer.length > 24 && buffer.readUInt32BE(0) === 0x89504e47) {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), mime: "image/png" };
  }
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) { offset += 1; continue; }
      const marker = buffer[offset + 1];
      const length = buffer.readUInt16BE(offset + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5), mime: "image/jpeg" };
      }
      offset += 2 + length;
    }
  }
  fail("image is not a readable PNG or JPEG");
}

/** Validates an image reference and returns its resolved path, bytes and intrinsic size. */
export function loadImage(node, label, baseDir) {
  if (!node || typeof node !== "object" || Array.isArray(node)) fail(label + " must be an image object");
  for (const key of Object.keys(node)) if (!["src", "alt", "caption"].includes(key)) fail(label + " has unsupported field " + key);
  if (typeof node.src !== "string" || node.src.trim().length === 0) fail(label + ".src must be a non-empty string");
  if (/^[a-z][a-z0-9+.-]*:/i.test(node.src)) fail(label + ".src must be a local path relative to the document, not " + node.src);
  if (isAbsolute(node.src)) fail(label + ".src must be relative to the document directory");
  const root = resolve(baseDir);
  const path = resolve(root, node.src);
  const rel = relative(root, path);
  if (rel.startsWith("..") || isAbsolute(rel)) fail(label + ".src must stay inside the document directory");
  if (!IMAGE_EXTENSIONS.includes(extname(path).toLowerCase())) fail(label + ".src must be a .png, .jpg or .jpeg file");
  if (!existsSync(path)) fail(label + ".src does not exist: " + node.src);
  const buffer = readFileSync(path);
  const size = imageSize(buffer);
  if (typeof node.alt !== "string" || node.alt.trim().length === 0) fail(label + ".alt must describe the image; an empty alt hides the image from assistive technology");
  if (node.caption !== undefined && typeof node.caption !== "string") fail(label + ".caption must be a string");
  return { src: node.src, path, buffer, mime: size.mime, width: size.width, height: size.height, alt: node.alt, caption: node.caption };
}

/** Scales intrinsic pixels to fit a maximum width while preserving the aspect ratio. */
export function fitImage(size, maxWidth) {
  if (size.width <= maxWidth) return { width: size.width, height: size.height };
  const scale = maxWidth / size.width;
  return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) };
}

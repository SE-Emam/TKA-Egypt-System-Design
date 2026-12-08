# @tka-egypt/design-system-office

The DOCX, PDF and PPTX exporters for the TKA Egypt document contract.

They live in their own package because the core package only needs `ajv` to validate content and
render Markdown or HTML, while these three formats need `docx`, `pptxgenjs` and `jszip`. A product
that publishes HTML reports should not install a PowerPoint writer.

## Use

```js
import { renderDocument } from "@tka-egypt/design-system/documents";

const docx = await renderDocument(document, "docx", { baseDir: "/path/to/document/dir" });
```

`renderDocument` in the core package loads this package when the format is `docx`, `pdf` or
`pptx`, and fails with an explicit message when it is not installed.

## What is here

- `renderDocx` — OOXML via `docx`: headings, inline emphasis and links, shaded left-to-right code
  blocks, native tables with a repeating header row, embedded images, RTL runs and alignment.
- `renderPdf` — converts the same governed DOCX with LibreOffice, so Arabic shaping and pagination
  come from one tested layout instead of a second hand-built PDF path.
- `renderPptx` — native slides via `pptxgenjs`: measured text fitting from the shipped font
  metrics, native tables that split across slides with a repeated header, code and image slides.
- `inspectOfficePackage` — ZIP CRC and OOXML part checks used by the acceptance tests.

PDF export needs LibreOffice (`soffice`) and an Arabic-capable system font in the environment. The
package does not bundle font binaries; the product fonts ship with the core package.

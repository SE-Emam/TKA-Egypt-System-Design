# Versioning and release policy

The package version lives in `package.json` and nowhere else. `tests/package.test.mjs` fails if
`README.md`, `docs/mcp-server.md` or `AGENTS.md` mention a different version, and the MCP server
reports the same value at runtime.

## While the major version is 0

- `0.x` means the token names, recipe names, and the document content contract can still change.
- A change that renames or removes a token, a recipe, or a content-contract field is a **minor**
  bump (`0.2.0` → `0.3.0`) and needs a `### Changed` or `### Removed` entry plus a migration note
  in `CHANGELOG.md`.
- A change that only adds tokens, recipes, components, or optional content fields is also a
  **minor** bump while pre-1.0.
- A fix that changes no public name and no visual result is a **patch** bump.
- Breaking the brand anchors, the licence, or the accessibility floor is not a version bump at
  all: it is not allowed. `scripts/check-design-system.mjs` enforces the anchors.

## From 1.0.0

Semantic Versioning 2.0.0 as written. Tokens, recipes, exported functions, the document schema and
the MCP tool names are the public API.

## The rules that do not bend

- No release without the owner's decision. Nobody bumps the version to "make CI green".
- Unreleased work goes under `## [Unreleased]` in `CHANGELOG.md`. Entries are added with the
  change, not at release time.
- A release is a commit that moves the Unreleased entries under a dated heading, bumps
  `package.json`, and is tagged `vX.Y.Z`. The tag is the install pin
  (`npm install --save-dev github:SE-Emam/TKA-Egypt-System-Design#v0.2.0`).
- `CHANGELOG.md` follows Keep a Changelog headings: Added, Changed, Deprecated, Removed, Fixed,
  Security.
- The lockfile is committed and `npm ci` is the install command in CI, so a release is built from
  exactly the dependency tree that was reviewed.

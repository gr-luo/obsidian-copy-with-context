# Copy With Context

An Obsidian plugin that copies selected notes with their wikilinks and embeds automatically expanded, so an AI assistant reading the pasted text gets the full context instead of a bare `[[link]]` it can't follow.

## Why

When you copy a note that references other notes via `[[wikilinks]]` or `![[embeds]]`, the raw links are meaningless outside Obsidian. Copy With Context resolves each reference and inlines the linked content (as a quoted callout) directly into what you copy, so pasting into ChatGPT, Claude, or any other tool preserves the context a human would get by clicking through.

- `![[embed]]` references are expanded in full.
- `[[link]]` references expand to the first paragraph of the target note.
- Image embeds are left untouched.
- `#heading` and `#^block-id` subpaths resolve to just that section.

## Install

1. Download `main.js`, `manifest.json`, and `styles.css` from the latest release.
2. Create a folder named `copy-with-context` inside your vault's `.obsidian/plugins/` directory and place the three files there.
3. Reload Obsidian and enable **Copy With Context** in Settings → Community plugins.

### Build from source

```bash
npm install
npm run build
```

This produces `main.js` via esbuild. Use `npm run dev` for a watch build during development.

## Usage

Open the command palette (`Cmd/Ctrl+P`) and run one of:

- **Copy with expanded links (selection)** — expands links in the current selection and shows a preview before copying.
- **Copy with expanded links (entire document)** — expands links across the whole note.
- **Copy with expanded links (selection, silent)** / **(entire document, silent)** — same as above but copies immediately without a preview modal.

You can also right-click a selection and choose **Copy with expanded links** from the context menu.

## License

MIT

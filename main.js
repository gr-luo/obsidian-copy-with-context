var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// main.ts
var main_exports = {};
__export(main_exports, {
  default: () => CopyWithContextPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian3 = require("obsidian");

// src/expander.ts
var import_obsidian = require("obsidian");

// src/parser.ts
var IMAGE_EXTENSIONS = /\.(png|jpg|jpeg|gif|svg|webp|bmp|ico)$/i;
var WIKILINK_REGEX = /(!?)\[\[([^\]]+)\]\]/g;
function parseReferences(text) {
  const refs = [];
  let match;
  while ((match = WIKILINK_REGEX.exec(text)) !== null) {
    const isEmbed = match[1] === "!";
    const inner = match[2];
    const parsed = parseInner(inner);
    refs.push({
      type: isEmbed ? "embed" : "link",
      path: parsed.path,
      subpath: parsed.subpath,
      displayText: parsed.displayText,
      original: match[0],
      start: match.index,
      end: match.index + match[0].length,
      isImage: IMAGE_EXTENSIONS.test(parsed.path)
    });
  }
  return refs;
}
function parseInner(inner) {
  const pipeIndex = inner.indexOf("|");
  let displayText;
  let pathPart;
  if (pipeIndex !== -1) {
    displayText = inner.slice(pipeIndex + 1);
    pathPart = inner.slice(0, pipeIndex);
  } else {
    pathPart = inner;
  }
  const hashIndex = pathPart.indexOf("#");
  let path;
  let subpath;
  if (hashIndex !== -1) {
    path = pathPart.slice(0, hashIndex);
    subpath = pathPart.slice(hashIndex);
  } else {
    path = pathPart;
  }
  return { path, subpath, displayText };
}

// src/expander.ts
var LinkExpander = class {
  constructor(app) {
    this.app = app;
  }
  // --------------------------------------------------------
  //  Expand all references in the text
  // --------------------------------------------------------
  async expandText(text, sourceFile) {
    const refs = parseReferences(text);
    if (refs.length === 0)
      return text;
    const sortedRefs = [...refs].sort((a, b) => b.start - a.start);
    let result = text;
    for (const ref of sortedRefs) {
      const isInList = this.isInListItem(result, ref.start);
      const expanded = await this.expandReference(ref, sourceFile, isInList);
      result = result.slice(0, ref.start) + expanded + result.slice(ref.end);
    }
    return result;
  }
  // --------------------------------------------------------
  //  Detect whether a position is inside a list item
  // --------------------------------------------------------
  isInListItem(text, position) {
    let lineStart = position;
    while (lineStart > 0 && text[lineStart - 1] !== "\n") {
      lineStart--;
    }
    const lineContent = text.slice(lineStart, position);
    const listPattern = /^[\t ]*[-*+][\t ]+|^[\t ]*\d+\.[\t ]+/;
    return listPattern.test(lineContent);
  }
  // --------------------------------------------------------
  //  Expand a single reference
  // --------------------------------------------------------
  async expandReference(ref, sourceFile, isInList = false) {
    if (ref.isImage) {
      return ref.original;
    }
    const targetFile = this.app.metadataCache.getFirstLinkpathDest(
      ref.path,
      sourceFile.path
    );
    if (!targetFile) {
      return ref.original;
    }
    let content = await this.app.vault.cachedRead(targetFile);
    if (ref.subpath) {
      content = this.extractSubpath(targetFile, content, ref.subpath);
    }
    const source = this.getSourceLabel(targetFile, ref);
    if (ref.type === "embed") {
      const expandedContent = content.trim();
      return isInList ? this.formatInline(expandedContent, source) : this.formatAsCallout(expandedContent, source);
    } else {
      const firstParagraph = this.getFirstParagraph(content);
      return isInList ? this.formatInline(firstParagraph, source) : this.formatAsCallout(firstParagraph, source);
    }
  }
  // --------------------------------------------------------
  //  Extract subpath content (#heading or #^block-id)
  // --------------------------------------------------------
  extractSubpath(file, content, subpath) {
    var _a, _b;
    const cache = this.app.metadataCache.getFileCache(file);
    if (!cache)
      return content;
    const result = (0, import_obsidian.resolveSubpath)(cache, subpath);
    if (!result)
      return content;
    const startOffset = result.start.offset;
    const endOffset = (_b = (_a = result.end) == null ? void 0 : _a.offset) != null ? _b : content.length;
    return content.slice(startOffset, endOffset);
  }
  // --------------------------------------------------------
  //  Get the first paragraph
  // --------------------------------------------------------
  getFirstParagraph(content) {
    let text = content;
    if (text.startsWith("---")) {
      const endIndex = text.indexOf("---", 3);
      if (endIndex !== -1) {
        text = text.slice(endIndex + 3).trim();
      }
    }
    const lines = text.split("\n");
    let startIndex = 0;
    while (startIndex < lines.length && lines[startIndex].startsWith("#")) {
      startIndex++;
    }
    const paragraphLines = [];
    let inParagraph = false;
    for (let i = startIndex; i < lines.length; i++) {
      const line = lines[i].trim();
      if (line === "") {
        if (inParagraph)
          break;
        continue;
      }
      if (line.startsWith("#"))
        break;
      inParagraph = true;
      paragraphLines.push(lines[i]);
    }
    return paragraphLines.join("\n").trim() || "(empty content)";
  }
  // --------------------------------------------------------
  //  Format as callout (block-level, non-list context)
  // --------------------------------------------------------
  formatAsCallout(content, source) {
    const indentedContent = content.split("\n").map((line) => `> ${line}`).join("\n");
    return `> [!quote] ${source}
${indentedContent}`;
  }
  // --------------------------------------------------------
  //  Format as an inline quote (list item context)
  // --------------------------------------------------------
  formatInline(content, source) {
    const trimmed = content.trim();
    const lines = trimmed.split("\n");
    if (lines.length === 1) {
      return `> **${source}**: ${trimmed}`;
    }
    const quotedLines = lines.map((line) => `> ${line}`);
    return `> **${source}**:
${quotedLines.join("\n")}`;
  }
  // --------------------------------------------------------
  //  Generate the source label
  // --------------------------------------------------------
  getSourceLabel(file, ref) {
    const baseName = file.basename;
    if (ref.subpath) {
      return `${baseName}${ref.subpath}`;
    }
    return baseName;
  }
};

// src/modal.ts
var import_obsidian2 = require("obsidian");
var PreviewModal = class extends import_obsidian2.Modal {
  constructor(app, content) {
    super(app);
    this.content = content;
  }
  onOpen() {
    const { contentEl } = this;
    contentEl.addClass("copy-with-context-modal");
    const header = contentEl.createDiv({ cls: "cwc-header" });
    header.createEl("h2", { text: "Copied to clipboard" });
    const preview = contentEl.createDiv({ cls: "cwc-preview" });
    preview.createEl("pre", { text: this.content });
    const footer = contentEl.createDiv({ cls: "cwc-footer" });
    const closeBtn = footer.createEl("button", { text: "Close" });
    closeBtn.onclick = () => this.close();
    const copyAgainBtn = footer.createEl("button", { text: "Copy again" });
    copyAgainBtn.onclick = async () => {
      await navigator.clipboard.writeText(this.content);
      copyAgainBtn.textContent = "Copied \u2713";
      setTimeout(() => {
        copyAgainBtn.textContent = "Copy again";
      }, 1500);
    };
  }
  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
};

// main.ts
var CopyWithContextPlugin = class extends import_obsidian3.Plugin {
  async onload() {
    this.expander = new LinkExpander(this.app);
    this.addCommand({
      id: "expand-selection",
      name: "Copy with expanded links (selection)",
      editorCheckCallback: (checking, editor, view) => {
        if (checking) {
          return editor.somethingSelected();
        }
        this.expandAndCopy(editor.getSelection(), view.file);
      }
    });
    this.addCommand({
      id: "expand-document",
      name: "Copy with expanded links (entire document)",
      callback: () => {
        const view = this.app.workspace.getActiveViewOfType(import_obsidian3.MarkdownView);
        if (!view || !view.file) {
          new import_obsidian3.Notice("Please open a Markdown file first");
          return;
        }
        const content = view.editor.getValue();
        this.expandAndCopy(content, view.file);
      }
    });
    this.addCommand({
      id: "expand-selection-silent",
      name: "Copy with expanded links (selection, silent)",
      editorCheckCallback: (checking, editor, view) => {
        if (checking) {
          return editor.somethingSelected();
        }
        this.expandAndCopySilent(editor.getSelection(), view.file);
      }
    });
    this.addCommand({
      id: "expand-document-silent",
      name: "Copy with expanded links (entire document, silent)",
      callback: () => {
        const view = this.app.workspace.getActiveViewOfType(import_obsidian3.MarkdownView);
        if (!view || !view.file) {
          new import_obsidian3.Notice("Please open a Markdown file first");
          return;
        }
        const content = view.editor.getValue();
        this.expandAndCopySilent(content, view.file);
      }
    });
    this.registerEvent(
      this.app.workspace.on("editor-menu", (menu, editor, view) => {
        if (editor.somethingSelected()) {
          menu.addItem((item) => {
            item.setTitle("Copy with expanded links").setIcon("copy").onClick(() => {
              this.expandAndCopy(editor.getSelection(), view.file);
            });
          });
        }
      })
    );
    console.log("Copy With Context plugin loaded");
  }
  // --------------------------------------------------------
  //  Expand and copy (with preview modal)
  // --------------------------------------------------------
  async expandAndCopy(text, file) {
    if (!file) {
      new import_obsidian3.Notice("Could not get current file");
      return;
    }
    try {
      const expanded = await this.expander.expandText(text, file);
      await navigator.clipboard.writeText(expanded);
      new PreviewModal(this.app, expanded).open();
    } catch (err) {
      console.error("Copy With Context error:", err);
      new import_obsidian3.Notice("Error expanding links");
    }
  }
  // --------------------------------------------------------
  //  Expand and copy (silent mode)
  // --------------------------------------------------------
  async expandAndCopySilent(text, file) {
    if (!file) {
      new import_obsidian3.Notice("Could not get current file");
      return;
    }
    try {
      const expanded = await this.expander.expandText(text, file);
      await navigator.clipboard.writeText(expanded);
      new import_obsidian3.Notice("Copied (with expanded content)");
    } catch (err) {
      console.error("Copy With Context error:", err);
      new import_obsidian3.Notice("Error expanding links");
    }
  }
  onunload() {
    console.log("Copy With Context plugin unloaded");
  }
};

// ============================================================
//  Link expander
//  Expands [[links]] and ![[embeds]] into their actual content
// ============================================================

import { App, TFile, resolveSubpath } from 'obsidian';
import { ParsedReference } from './types';
import { parseReferences } from './parser';

export class LinkExpander {
	constructor(private app: App) {}

	// --------------------------------------------------------
	//  Expand all references in the text
	// --------------------------------------------------------
	async expandText(text: string, sourceFile: TFile): Promise<string> {
		const refs = parseReferences(text);
		if (refs.length === 0) return text;

		// Process in reverse order to avoid offset shifts
		const sortedRefs = [...refs].sort((a, b) => b.start - a.start);

		let result = text;
		for (const ref of sortedRefs) {
			// Detect whether this position is inside a list item
			const isInList = this.isInListItem(result, ref.start);
			const expanded = await this.expandReference(ref, sourceFile, isInList);
			result = result.slice(0, ref.start) + expanded + result.slice(ref.end);
		}

		return result;
	}

	// --------------------------------------------------------
	//  Detect whether a position is inside a list item
	// --------------------------------------------------------
	private isInListItem(text: string, position: number): boolean {
		// Find the start of the line containing this position
		let lineStart = position;
		while (lineStart > 0 && text[lineStart - 1] !== '\n') {
			lineStart--;
		}

		// Get the line content
		const lineContent = text.slice(lineStart, position);

		// Detect whether it's a list line (allows leading spaces/tabs)
		const listPattern = /^[\t ]*[-*+][\t ]+|^[\t ]*\d+\.[\t ]+/;
		return listPattern.test(lineContent);
	}

	// --------------------------------------------------------
	//  Expand a single reference
	// --------------------------------------------------------
	async expandReference(ref: ParsedReference, sourceFile: TFile, isInList: boolean = false): Promise<string> {
		// Image: keep original syntax
		if (ref.isImage) {
			return ref.original;
		}

		// Resolve link target
		const targetFile = this.app.metadataCache.getFirstLinkpathDest(
			ref.path,
			sourceFile.path
		);

		// Invalid link: keep original syntax
		if (!targetFile) {
			return ref.original;
		}

		// Get content
		let content = await this.app.vault.cachedRead(targetFile);

		// Extract a specific portion when a subpath is present
		if (ref.subpath) {
			content = this.extractSubpath(targetFile, content, ref.subpath);
		}

		const source = this.getSourceLabel(targetFile, ref);

		// Decide the expansion strategy based on the reference type
		if (ref.type === 'embed') {
			// Embed: expand fully
			const expandedContent = content.trim();
			return isInList
				? this.formatInline(expandedContent, source)
				: this.formatAsCallout(expandedContent, source);
		} else {
			// Link: expand only the first paragraph
			const firstParagraph = this.getFirstParagraph(content);
			return isInList
				? this.formatInline(firstParagraph, source)
				: this.formatAsCallout(firstParagraph, source);
		}
	}

	// --------------------------------------------------------
	//  Extract subpath content (#heading or #^block-id)
	// --------------------------------------------------------
	private extractSubpath(file: TFile, content: string, subpath: string): string {
		const cache = this.app.metadataCache.getFileCache(file);
		if (!cache) return content;

		const result = resolveSubpath(cache, subpath);
		if (!result) return content;

		// Extract the content within the specified range
		const startOffset = result.start.offset;
		const endOffset = result.end?.offset ?? content.length;

		return content.slice(startOffset, endOffset);
	}

	// --------------------------------------------------------
	//  Get the first paragraph
	// --------------------------------------------------------
	private getFirstParagraph(content: string): string {
		// Skip frontmatter
		let text = content;
		if (text.startsWith('---')) {
			const endIndex = text.indexOf('---', 3);
			if (endIndex !== -1) {
				text = text.slice(endIndex + 3).trim();
			}
		}

		// Skip heading lines
		const lines = text.split('\n');
		let startIndex = 0;
		while (startIndex < lines.length && lines[startIndex].startsWith('#')) {
			startIndex++;
		}

		// Find the first non-empty paragraph
		const paragraphLines: string[] = [];
		let inParagraph = false;

		for (let i = startIndex; i < lines.length; i++) {
			const line = lines[i].trim();

			if (line === '') {
				if (inParagraph) break; // paragraph ends
				continue;
			}

			// Skip lists, quotes, etc.
			if (line.startsWith('#')) break;

			inParagraph = true;
			paragraphLines.push(lines[i]);
		}

		return paragraphLines.join('\n').trim() || '(empty content)';
	}

	// --------------------------------------------------------
	//  Format as callout (block-level, non-list context)
	// --------------------------------------------------------
	private formatAsCallout(content: string, source: string): string {
		// Indent any callouts already present in the content
		const indentedContent = content
			.split('\n')
			.map(line => `> ${line}`)
			.join('\n');

		return `> [!quote] ${source}\n${indentedContent}`;
	}

	// --------------------------------------------------------
	//  Format as an inline quote (list item context)
	// --------------------------------------------------------
	private formatInline(content: string, source: string): string {
		const trimmed = content.trim();
		const lines = trimmed.split('\n');

		if (lines.length === 1) {
			// Single line: concise quote
			return `> **${source}**: ${trimmed}`;
		}

		// Multiple lines: prefix each line with >
		const quotedLines = lines.map(line => `> ${line}`);
		return `> **${source}**:\n${quotedLines.join('\n')}`;
	}

	// --------------------------------------------------------
	//  Generate the source label
	// --------------------------------------------------------
	private getSourceLabel(file: TFile, ref: ParsedReference): string {
		const baseName = file.basename;
		if (ref.subpath) {
			return `${baseName}${ref.subpath}`;
		}
		return baseName;
	}
}

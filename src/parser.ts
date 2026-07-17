// ============================================================
//  Wikilink parser
//  Extracts all [[links]] and ![[embeds]] from text
// ============================================================

import { ParsedReference } from './types';

const IMAGE_EXTENSIONS = /\.(png|jpg|jpeg|gif|svg|webp|bmp|ico)$/i;

// Matches ![[...]] or [[...]]
const WIKILINK_REGEX = /(!?)\[\[([^\]]+)\]\]/g;

export function parseReferences(text: string): ParsedReference[] {
	const refs: ParsedReference[] = [];
	let match: RegExpExecArray | null;

	while ((match = WIKILINK_REGEX.exec(text)) !== null) {
		const isEmbed = match[1] === '!';
		const inner = match[2];

		// Parse inner structure: path#subpath|displayText
		const parsed = parseInner(inner);

		refs.push({
			type: isEmbed ? 'embed' : 'link',
			path: parsed.path,
			subpath: parsed.subpath,
			displayText: parsed.displayText,
			original: match[0],
			start: match.index,
			end: match.index + match[0].length,
			isImage: IMAGE_EXTENSIONS.test(parsed.path),
		});
	}

	return refs;
}

interface ParsedInner {
	path: string;
	subpath?: string;
	displayText?: string;
}

function parseInner(inner: string): ParsedInner {
	// First split off the display text: path#subpath|displayText
	const pipeIndex = inner.indexOf('|');
	let displayText: string | undefined;
	let pathPart: string;

	if (pipeIndex !== -1) {
		displayText = inner.slice(pipeIndex + 1);
		pathPart = inner.slice(0, pipeIndex);
	} else {
		pathPart = inner;
	}

	// Split off the subpath: path#heading or path#^block-id
	const hashIndex = pathPart.indexOf('#');
	let path: string;
	let subpath: string | undefined;

	if (hashIndex !== -1) {
		path = pathPart.slice(0, hashIndex);
		subpath = pathPart.slice(hashIndex); // keep the # prefix
	} else {
		path = pathPart;
	}

	return { path, subpath, displayText };
}

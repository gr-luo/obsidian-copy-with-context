// ============================================================
//  Type definitions
// ============================================================

export interface ParsedReference {
	type: 'link' | 'embed';
	path: string;
	subpath?: string;       // #heading or #^block-id
	displayText?: string;
	original: string;       // original syntax
	start: number;
	end: number;
	isImage: boolean;
}

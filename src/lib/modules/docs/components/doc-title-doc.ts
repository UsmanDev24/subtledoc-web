import type { NodeJSON } from 'prosekit/core';

/**
 * Wraps a plain title in a one-paragraph doc so the title can be diffed with the same
 * viewer as the document body (`DocDiffView`).
 *
 * ProseMirror doesn't allow an empty text node, so an empty title becomes an empty paragraph.
 */
export function titleToDocJSON(title: string): NodeJSON {
	const text = title.trim();
	return {
		type: 'doc',
		content: [
			{
				type: 'paragraph',
				attrs: { textAlign: 'left' },
				...(text ? { content: [{ type: 'text', text }] } : {})
			}
		]
	};
}
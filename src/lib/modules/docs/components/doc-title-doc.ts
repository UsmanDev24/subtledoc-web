import type { NodeJSON } from 'prosekit/core';

/**
 * Wraps a plain title in a one-heading doc so the title can be shown and diffed with the
 * same viewers as the document body (`DocSnapshotView`, `DocDiffView`).
 *
 * ProseMirror doesn't allow an empty text node, so an empty title becomes an empty heading.
 */
export function titleToDocJSON(title: string): NodeJSON {
	const text = title.trim();
	return {
		type: 'doc',
		content: [
			{
				type: 'heading',
				attrs: { level: 2, textAlign: 'left' },
				...(text ? { content: [{ type: 'text', text }] } : {})
			}
		]
	};
}
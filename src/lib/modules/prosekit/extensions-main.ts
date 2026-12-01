import { defineBasicExtension } from 'prosekit/basic';
import { union } from 'prosekit/core';
import { defineDropCursor } from 'prosekit/extensions/drop-cursor';
import { defineBackgroundColor } from 'prosekit/extensions/background-color';
import { defineTextColor } from 'prosekit/extensions/text-color';
import { defineTextAlign } from 'prosekit/extensions/text-align';
import { defineReadonly } from 'prosekit/extensions/readonly';
import { definePageBreak } from 'prosekit/extensions/page';

export function defineExtension(editable: boolean = true) {
	if (!editable) {
		return union(
			defineBasicExtension(),
			defineDropCursor({
				color: false,
				width: 4,
				class: 'transition-all bg-blue-500'
			}),
			defineReadonly(),
			defineTextColor(),
			defineBackgroundColor(),
			// Only the page break node: documents saved with one must still load here.
			definePageBreak(),
			defineTextAlign({ types: ['paragraph', 'heading'] })
		);
	}
	return union(
		defineBasicExtension(),
		defineDropCursor({
			color: false,
			width: 4,
			class: 'transition-all bg-blue-500'
		}),
		defineTextColor(),
		// Page layout (definePageRendering) is not part of the base extension.
		// It is added from the page setup when the user turns it on.
		definePageBreak(),
		defineBackgroundColor(),
		defineTextAlign({ types: ['paragraph', 'heading'] })
	);
}

export type EditorExtension = ReturnType<typeof defineExtension>;
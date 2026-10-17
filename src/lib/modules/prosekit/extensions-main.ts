import { defineBasicExtension } from 'prosekit/basic';
import { union } from 'prosekit/core';
import { defineDropCursor } from 'prosekit/extensions/drop-cursor';
import { defineBackgroundColor } from 'prosekit/extensions/background-color';
import { defineTextColor } from 'prosekit/extensions/text-color';
import { defineTextAlign } from 'prosekit/extensions/text-align';
import { defineReadonly } from 'prosekit/extensions/readonly';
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
		defineBackgroundColor(),
		defineTextAlign({ types: ['paragraph', 'heading'] })
	);
}

export type EditorExtension = ReturnType<typeof defineExtension>;

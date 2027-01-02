import { defineCommitViewer, type Commit } from 'prosekit/extensions/commit';
import { defineBasicExtension } from 'prosekit/basic';
import { union } from 'prosekit/core';
import { defineDropCursor } from 'prosekit/extensions/drop-cursor';
import { defineBackgroundColor } from 'prosekit/extensions/background-color';
import { defineTextColor } from 'prosekit/extensions/text-color';
import { defineTextAlign } from 'prosekit/extensions/text-align';
import { defineReadonly } from 'prosekit/extensions/readonly';
import { defineImageView } from './image-view-diff';

export function defineExtension(commit: Commit | null) {
	if (!commit)
		return union(
			defineBasicExtension(),
			defineDropCursor({
				color: false,
				width: 4,
				class: 'transition-all bg-blue-500'
			}),
			defineTextColor(),
			defineBackgroundColor(),
			defineTextAlign({ types: ['paragraph', 'heading'] }),
			defineReadonly(),
			defineImageView()
		);
	return union(
		defineBasicExtension(),
		defineDropCursor({
			color: false,
			width: 4,
			class: 'transition-all bg-blue-500'
		}),
		defineTextColor(),
		defineBackgroundColor(),
		defineTextAlign({ types: ['paragraph', 'heading'] }),
		defineReadonly(),
		defineImageView(),
		defineCommitViewer(commit)
	);
}

export type EditorExtension = ReturnType<typeof defineExtension>;

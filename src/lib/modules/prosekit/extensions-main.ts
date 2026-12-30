import { defineBasicExtension } from 'prosekit/basic';
import { union } from 'prosekit/core';
import { defineDropCursor } from 'prosekit/extensions/drop-cursor';
import { defineBackgroundColor } from 'prosekit/extensions/background-color';
import { defineTextColor } from 'prosekit/extensions/text-color';
import { defineTextAlign } from 'prosekit/extensions/text-align';
import { definePageBreak } from 'prosekit/extensions/page';
import { defineImageUploadHandler } from 'prosekit/extensions/image'
import { fileUploader } from './file-uploader';
import { defineImageView } from './image-view';

export function defineExtension() {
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
		defineTextAlign({ types: ['paragraph', 'heading'] }),
		defineImageUploadHandler({
      uploader: fileUploader,
    }),
		defineImageView()
	);
}

export type EditorExtension = ReturnType<typeof defineExtension>;
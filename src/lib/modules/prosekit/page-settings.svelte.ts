import type { Editor } from 'prosekit/core';
import { definePageRendering } from 'prosekit/extensions/page';

// Paper sizes in pixels at 96 DPI
export const PAPER_SIZES = {
	A3: { short: 1123, long: 1587 },
	A4: { short: 794, long: 1123 },
	A5: { short: 559, long: 794 },
	B4: { short: 945, long: 1334 },
	B5: { short: 665, long: 945 },
	letter: { short: 816, long: 1056 }
} as const;

export type PaperSize = keyof typeof PAPER_SIZES;
export type Orientation = 'portrait' | 'landscape';

/**
 * Page layout and zoom of the editor. Page layout is off by default; while it is on, the
 * page extension is added to the editor and updated whenever an option changes.
 * Create it while the component initialises, because it sets up effects.
 */
export class PageSettings {
	enabled = $state(false);
	paperSize = $state<PaperSize>('A4');
	orientation = $state<Orientation>('portrait');
	margin = $state(70);
	/** Percent. Applies with or without page layout. */
	zoom = $state(100);

	constructor(editor: Editor) {
		$effect(() => {
			if (!this.enabled) return;
			const { short, long } = PAPER_SIZES[this.paperSize];
			const portrait = this.orientation === 'portrait';
			// editor.use returns a function that removes the extension again
			return editor.use(
				definePageRendering({
					pageWidth: portrait ? short : long,
					pageHeight: portrait ? long : short,
					marginTop: this.margin,
					marginRight: this.margin,
					marginBottom: this.margin,
					marginLeft: this.margin
				})
			);
		});

		// Tells the browser which paper to use when printing
		$effect(() => {
			if (!this.enabled) return;
			const style = document.createElement('style');
			style.textContent = `@page { size: ${this.paperSize} ${this.orientation}; margin: 0; }`;
			document.head.appendChild(style);
			return () => style.remove();
		});
	}
}
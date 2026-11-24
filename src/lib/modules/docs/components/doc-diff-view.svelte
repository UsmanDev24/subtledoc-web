<script lang="ts">
	import { createEditor, type Editor, type NodeJSON } from 'prosekit/core';
	import type { Schema } from '@prosekit/pm/model';
	import { defineExtension } from '#lib/modules/prosekit/extensions-diff.js';
	import { commitBetween } from '#lib/modules/prosekit/commit-between.js';

	interface Props {
		/** Schema of the main editor, used to parse both docs. */
		schema: Schema;
		/** The older doc. */
		parent: NodeJSON;
		/** The newer doc. */
		doc: NodeJSON;
		/**
		 * A position in `doc` to keep in view (usually the editor's cursor).
		 * The diff shows `doc` itself, so positions match the main editor's.
		 * Omit it (e.g. on a readonly page) to leave scrolling alone.
		 */
		focusPos?: number;
		/** Classes for the diff text. Defaults to `text-sm`. */
		class?: string;
	}

	let { schema, parent, doc, focusPos, class: className = 'text-sm' }: Props = $props();

	const commit = $derived(commitBetween(schema, parent, doc));
	const diffEditor = $derived(commit ? createEditor({ extension: defineExtension(commit) }) : null);

	/** Closest ancestor that actually scrolls vertically. */
	function getScrollParent(el: HTMLElement): HTMLElement | null {
		let node = el.parentElement;
		while (node) {
			const { overflowY } = getComputedStyle(node);
			const scrollable = overflowY === 'auto' || overflowY === 'scroll';
			if (scrollable && node.scrollHeight > node.clientHeight) return node;
			node = node.parentElement;
		}
		return null;
	}

	/** Scroll so `pos` sits in the middle, but only when it is near or past the edge. */
	function reveal(editor: Editor, pos: number) {
		try {
			if (!editor.mounted) return;
			const view = editor.view;
			const scroller = getScrollParent(view.dom);
			if (!scroller) return;

			// The diff doc can lag behind the editor by a tick, so clamp.
			const clamped = Math.min(Math.max(pos, 0), view.state.doc.content.size);
			const caret = view.coordsAtPos(clamped);
			const box = scroller.getBoundingClientRect();

			const margin = Math.min(80, box.height / 4);
			if (caret.top >= box.top + margin && caret.bottom <= box.bottom - margin) return;

			const top = scroller.scrollTop + (caret.top - box.top) - box.height / 2;
			const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			scroller.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? 'auto' : 'smooth' });
		} catch {
			// Position not resolvable yet (e.g. mid-remount). The next update will retry.
		}
	}

	// Runs when the cursor moves, and again whenever the diff editor is rebuilt.
	$effect(() => {
		const editor = diffEditor;
		const pos = focusPos;
		if (!editor || pos === undefined) return;

		// Wait a frame so the new diff editor is mounted and laid out.
		const frame = requestAnimationFrame(() => reveal(editor, pos));
		return () => cancelAnimationFrame(frame);
	});
</script>

{#if diffEditor}
	<div {@attach diffEditor.mount} class="ProseMirror diff-view {className} outline-none"></div>
{:else}
	<p class="py-10 text-center text-sm text-muted-foreground">No changes yet.</p>
{/if}

<style>
	/* Class names come from the commit viewer extension. */
	:global(.diff-view .prosekit-commit-addition) {
		background: rgba(11, 231, 7, 0.4);
	}
	:global(.diff-view .prosekit-commit-deletion) {
		background: rgba(237, 5, 5, 0.4);
		text-decoration: line-through;
	}
</style>
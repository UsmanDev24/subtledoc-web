import { defineUpdateHandler, type Editor, type NodeJSON } from 'prosekit/core';
import { useDocChange } from 'prosekit/svelte';
import { untrack } from 'svelte';

/**
 * Reactive state for the side panel and the live diff of an editor.
 *
 * Must be called during component initialization (it registers effects and a
 * doc-change hook). The "saved" document is whatever the editor holds right now.
 */
export function createDocDiffState(editor: Editor) {
	// The saved document, captured once (before any edit).
	const baseDoc = editor.state.doc;
	const baseDocJSON = editor.getDocJSON();

	let panelOpen = $state(false);
	let hasChanges = $state(false);
	// Raw: large doc JSON shouldn't be deep-proxied.
	let currentDocJSON = $state.raw<NodeJSON>(baseDocJSON);
	// Where the user's cursor is in the main editor; the diff view scrolls to it.
	let focusPos = $state(0);

	function syncCurrentDoc() {
		currentDocJSON = editor.getDocJSON();
	}

	useDocChange(
		() => {
			hasChanges = !editor.state.doc.eq(baseDoc);
			if (panelOpen) syncCurrentDoc();
		},
		{ editor }
	);

	// Follow the cursor (selection moves as well as edits) while the panel is open
	$effect(() =>
		editor.use(
			defineUpdateHandler((view) => {
				if (panelOpen) focusPos = view.state.selection.head;
			})
		)
	);

	// Sync immediately when the panel opens
	$effect(() => {
		if (panelOpen) {
			untrack(() => {
				syncCurrentDoc();
				focusPos = editor.state.selection.head;
			});
		}
	});

	return {
		/** The saved document as JSON. */
		baseDocJSON,
		get panelOpen() {
			return panelOpen;
		},
		set panelOpen(value: boolean) {
			panelOpen = value;
		},
		get hasChanges() {
			return hasChanges;
		},
		get currentDocJSON() {
			return currentDocJSON;
		},
		get focusPos() {
			return focusPos;
		}
	};
}

export type DocDiffState = ReturnType<typeof createDocDiffState>;
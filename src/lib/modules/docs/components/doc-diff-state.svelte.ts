import { defineUpdateHandler, type Editor, type NodeJSON } from 'prosekit/core';
import { useDocChange } from 'prosekit/svelte';
import { untrack } from 'svelte';

/**
 * Reactive state for the side panel and the live diff of an editor.
 *
 * Must be called during component initialization (it registers effects and a
 * doc-change hook). The "saved" document is whatever the editor holds right now.
 *
 * The panel always starts closed.
 */
export function createDocDiffState(editor: Editor) {
	// The document as the page opened it. Never moves: "Changes this session" compares with it.
	const startDocJSON = editor.getDocJSON();
	// The saved document. Captured before any edit, and moved forward by `markSaved`.
	let baseDoc = editor.state.doc;

	let panelOpen = $state(false);
	let hasChanges = $state(false);
	// Goes up on every edit, so autosave can restart its timer even when `hasChanges` stays true.
	let editVersion = $state(0);
	// Raw: large doc JSON shouldn't be deep-proxied.
	let currentDocJSON = $state.raw<NodeJSON>(startDocJSON);
	// Where the user's cursor is in the main editor; the diff view scrolls to it.
	let focusPos = $state(0);
	// The snapshot picked in History, which is compared with the current document.
	let parentOverride = $state.raw<{
		id: string;
		doc: NodeJSON;
		title: string;
		label: string;
	} | null>(null);

	function syncCurrentDoc() {
		currentDocJSON = editor.getDocJSON();
	}

	useDocChange(
		() => {
			hasChanges = !editor.state.doc.eq(baseDoc);
			editVersion++;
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
		/** The document as it was when the page opened, as JSON. */
		get startDocJSON() {
			return startDocJSON;
		},
		/** The document was saved while the page stays open: what was saved is now the saved version. */
		markSaved(doc: NodeJSON) {
			baseDoc = editor.schema.nodeFromJSON(doc);
			hasChanges = !editor.state.doc.eq(baseDoc);
		},
		get panelOpen() {
			return panelOpen;
		},
		set panelOpen(value: boolean) {
			panelOpen = value;
		},
		get hasChanges() {
			return hasChanges;
		},
		get editVersion() {
			return editVersion;
		},
		get currentDocJSON() {
			return currentDocJSON;
		},
		get focusPos() {
			return focusPos;
		},
		/** Content of the picked snapshot, or null when none is picked. */
		get parentDocJSON() {
			return parentOverride?.doc ?? null;
		},
		get parentLabel() {
			return parentOverride?.label ?? '';
		},
		/** Id of the picked snapshot, or null when none is picked. */
		get parentSnapId() {
			return parentOverride?.id ?? null;
		},
		/** Title of the picked snapshot, or undefined when none is picked. */
		get parentTitle() {
			return parentOverride?.title;
		},
		setParent(snap: { id: string; doc: NodeJSON; title: string; label: string }) {
			parentOverride = snap;
		},
		resetParent() {
			parentOverride = null;
		}
	};
}

export type DocDiffState = ReturnType<typeof createDocDiffState>;
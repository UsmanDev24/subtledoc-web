import { defineUpdateHandler, type Editor, type NodeJSON } from 'prosekit/core';
import { useDocChange } from 'prosekit/svelte';
import { untrack } from 'svelte';

/**
 * Reactive state for the side panel and the live diff of an editor.
 *
 * Must be called during component initialization (it registers effects and a
 * doc-change hook). The "saved" document is whatever the editor holds right now.
 *
 * `initialOpen` decides whether the panel starts open (e.g. on desktop while editing).
 */
export function createDocDiffState(editor: Editor, options: { initialOpen?: boolean } = {}) {
	// The saved document. Captured before any edit, and moved forward by `markSaved`.
	let baseDoc = editor.state.doc;
	// Raw: large doc JSON shouldn't be deep-proxied.
	let baseDocJSON = $state.raw<NodeJSON>(editor.getDocJSON());

	let panelOpen = $state(options.initialOpen ?? false);
	let hasChanges = $state(false);
	// Goes up on every edit, so autosave can restart its timer even when `hasChanges` stays true.
	let editVersion = $state(0);
	// Raw: large doc JSON shouldn't be deep-proxied.
	let currentDocJSON = $state.raw<NodeJSON>(baseDocJSON);
	// Where the user's cursor is in the main editor; the diff view scrolls to it.
	let focusPos = $state(0);
	// What the edits are compared against. null = the saved document.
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
		/** The saved document as JSON. */
		get baseDocJSON() {
			return baseDocJSON;
		},
		/** The document was saved while the page stays open: what was saved is now the saved version. */
		markSaved(doc: NodeJSON) {
			baseDoc = editor.schema.nodeFromJSON(doc);
			baseDocJSON = doc;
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
		/**
		 * The newer doc of the diff. While a snapshot is picked from History it is the
		 * saved doc (history is compared with the saved version, not with unsaved edits);
		 * otherwise it is the live editor content.
		 */
		get diffDocJSON() {
			return parentOverride ? baseDocJSON : currentDocJSON;
		},
		get focusPos() {
			return focusPos;
		},
		/** The doc the edits are compared against: a picked snapshot, or the saved doc. */
		get parentDocJSON() {
			return parentOverride?.doc ?? baseDocJSON;
		},
		get parentLabel() {
			return parentOverride?.label ?? 'the saved version';
		},
		/** Id of the picked snapshot, or null when comparing with the saved doc. */
		get parentSnapId() {
			return parentOverride?.id ?? null;
		},
		/** Title of the picked snapshot (empty when none is picked). */
		get parentTitle() {
			return parentOverride?.title ?? '';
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
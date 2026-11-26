import type { Editor, NodeJSON } from 'prosekit/core';
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { toast } from 'svelte-sonner';
import { sessionState } from '#lib/modules/auth/auth-state.svelte.js';
import { docsStore } from '../doc-store.svelte';
import { tagsStore } from '#lib/modules/tags/tag-store.svelte.js';
import type { DocComplete, DocInput, DocUpdateInput } from '../doc-types';

interface Options {
	editor: Editor;
	/** Getters keep props reactive (the values can change after creation). */
	getDocumentId: () => string | undefined;
	getTitle: () => string;
	/** The document's update key. A new document gets it when it is created. Only saving needs it. */
	getKey?: () => string | undefined;
	/** Tags to send. Return undefined to leave the document's tags unchanged. */
	getTags: () => DocInput['tags'];
	contentChange: () => boolean;
	/** Anything not saved yet: content, title or tags. Defaults to nothing (the view page). */
	hasUnsaved?: () => boolean;
	/** Called after an existing document was saved. Without it, the document's page opens. */
	onSaved?: (saved: SavedDoc) => void;
	/** Called after a new document was created. Without it, the document's page opens. */
	onCreated?: (created: CreatedDoc) => void;
	/** Called after a snapshot was restored (the editor already holds its content). */
	onRestored?: (restored: SavedDoc) => void;
	/** Which page this is. A copy of a snapshot opens in the same mode. Defaults to 'view'. */
	mode?: 'edit' | 'view';
}

/** What an update saved, as it was when the request was sent. */
export interface SavedDoc {
	doc: NodeJSON;
	title: string;
	/** The saved tags (new ones now have ids). Missing when the result doesn't include them. */
	tags?: DocComplete['tags'];
	/** The tags that were sent (a copy), to tell whether they were edited while saving. */
	sentTags?: DocInput['tags'];
}

/** A newly created document: what was saved, plus its id and update key. */
export interface CreatedDoc extends SavedDoc {
	id: string;
	key: string;
}

function generatePreview(text: string, maxLength = 160) {
	const plain = text.replace(/\s+/g, ' ').trim();
	return plain.length > maxLength ? plain.slice(0, maxLength).trimEnd() + '…' : plain;
}

/**
 * Save / delete / cancel logic and the state of the "save with remark" dialog.
 * Must be called during component initialization.
 *
 * Saving an existing document is one step. The first save of a session (the lifetime of the
 * page), manual or automatic, creates a snapshot without a remark, of the version the page
 * opened with. Later saves only update, so History doesn't fill up. "Save with remark" opens a dialog and always creates
 * a snapshot when something changed; "Save without snapshot" skips it.
 */
export function createDocActions({
	editor,
	getDocumentId,
	getTitle,
	getTags,
	contentChange,
	hasUnsaved = () => false,
	getKey = () => undefined,
	onSaved,
	onCreated,
	onRestored,
	mode = 'view'
}: Options) {
	const isEditing = $derived(getDocumentId() !== undefined);
	const user = $derived(sessionState.authStore?.data?.user);

	let remark = $state('');
	let saveDialogOpen = $state(false);
	let isSaving = $state(false);
	let isDeleting = $state(false);
	let isCopying = $state(false);
	// True after a save failed, until the next save is tried.
	let saveFailed = $state(false);
	// Set once a snapshot was created in this session.
	let sessionBackedUp = false;

	/** The first save of a session that changes the document also creates a snapshot. */
	function wantsSessionBackup() {
		return !sessionBackedUp && contentChange();
	}

	// The dialog exists to add a remark, so asking for one there makes sense.
	const canConfirm = $derived(!isSaving && remark.trim().length > 0);

	function handleCancel() {
		if (isEditing) goto(resolve(`documents/${getDocumentId()}`));
		else history.back();
	}

	/** Shows a toast and returns false when saving isn't possible right now. */
	function canSave() {
		if (!getTitle().trim()) {
			toast.error('Give your document a title first.');
			return false;
		}
		if (!user) {
			toast.error('You need to be signed in to save.');
			return false;
		}
		return true;
	}

	/** Save button and Ctrl/Cmd+S: save right away. */
	function handleSaveClick() {
		if (isSaving) return;
		if (saveDialogOpen) return confirmSave();
		if (!canSave()) return;
		void persist({ createBackup: wantsSessionBackup() });
	}

	/** Open the dialog to add a remark to the snapshot. Existing documents only. */
	function handleSaveWithRemark() {
		if (isSaving || !isEditing) return;
		if (saveDialogOpen) return confirmSave();
		if (!canSave()) return;
		saveDialogOpen = true;
	}

	/** Update the document without creating a snapshot. Existing documents only. */
	function handleSaveWithoutSnapshot() {
		if (isSaving || !isEditing || !canSave()) return;
		void persist({ createBackup: false });
	}

	/** Confirm button of the remark dialog. */
	function confirmSave() {
		if (!canConfirm) return;
		void persist({ createBackup: contentChange(), note: remark.trim() });
	}

	/** The save that is running now, if any. */
	let currentSave: Promise<boolean> | null = null;

	/** Saves and tells whether it worked. */
	function persist(options: Parameters<typeof runPersist>[0]) {
		const run = runPersist(options);
		currentSave = run;
		void run.finally(() => {
			if (currentSave === run) currentSave = null;
		});
		return run;
	}

	/**
	 * Autosave: a quiet update. Only the first save of a session creates a snapshot; the rest
	 * are plain updates. Failures show in the save indicator only.
	 */
	function autosave() {
		if (isSaving || !user || !getTitle().trim()) return;
		void persist({ createBackup: wantsSessionBackup(), quiet: true });
	}

	/**
	 * Saves whatever is unsaved right now and says whether it worked. Quiet, like autosave.
	 * Waits for a running save first. For when the page is about to be left.
	 */
	async function saveNow() {
		if (currentSave) await currentSave;
		if (!hasUnsaved()) return true;
		if (!getTitle().trim()) return false;
		return persist({ createBackup: wantsSessionBackup(), quiet: true });
	}

	async function runPersist({
		createBackup,
		note,
		quiet = false
	}: {
		createBackup: boolean;
		note?: string;
		/** No toasts (autosave). */
		quiet?: boolean;
	}) {
		if (!user) return false;
		isSaving = true;
		saveFailed = false;

		const docJSON = editor.getDocJSON();

		const base = {
			title: getTitle().trim(),
			content: JSON.stringify(docJSON),
			preview: generatePreview(editor.view.state.doc.textContent),
			remark: isEditing ? note || undefined : undefined,
			authorId: user.id,
			tags: getTags()
		};

		const sentTags = base.tags && $state.snapshot(base.tags);

		const result = isEditing
			? await docsStore.update(createBackup, {
					id: getDocumentId()!,
					key: getKey()!,
					...base
				} satisfies DocUpdateInput)
			: await docsStore.create(base satisfies DocInput);

		isSaving = false;

		if (result instanceof Error) {
			saveFailed = true;
			console.error(result.message)
			if (!quiet) toast.error(result.message || "Couldn't save the document. Try again.");
			return false; // dialog (if open) stays open so nothing typed is lost
		}

		// A new document was just created, so the first update has nothing to back up
		if (createBackup || !isEditing) sessionBackedUp = true;

		// New tags were created by the backend, so refresh the tag list.
		if (base.tags?.some((t) => !t.id)) void tagsStore.reload();

		saveDialogOpen = false;
		remark = ''; // the page stays open, so the next remark dialog starts empty
		if (!quiet) toast.success(
			isEditing
				? createBackup
					? 'Document updated and snapshot saved'
					: 'Document updated'
				: 'Document created'
		);

		// The page stays open after saving or creating
		const saved = { doc: docJSON, title: base.title, tags: result.tags, sentTags };
		if (isEditing && onSaved) onSaved(saved);
		else if (!isEditing && onCreated) {
			onCreated({ ...saved, id: result.id, key: (result as DocComplete).key });
		} else goto(resolve(`documents/${result.id}`));

		return true;
	}

	/** Creates a new document from a snapshot and opens it in the same mode as this page. */
	async function handleCopy({
		doc,
		title,
		tags
	}: {
		/** The snapshot's content. */
		doc: NodeJSON;
		/** The snapshot's title. The copy is called "Copy of …". */
		title: string;
		tags: DocInput['tags'];
	}) {
		if (isCopying) return;
		if (!user) {
			toast.error('You need to be signed in to copy.');
			return;
		}
		isCopying = true;

		const result = await docsStore.create({
			title: `Copy of ${title}`,
			content: JSON.stringify(doc),
			preview: generatePreview(editor.schema.nodeFromJSON(doc).textContent),
			authorId: user.id,
			tags
		} satisfies DocInput);

		isCopying = false;

		if (result instanceof Error) {
			toast.error(result.message || "Couldn't create the copy. Try again.");
			return;
		}

		// New tags were created by the backend, so refresh the tag list.
		if (tags?.some((t) => !t.id)) void tagsStore.reload();

		toast.success('Copy created');
		goto(resolve(mode === 'edit' ? `documents/${result.id}/edit` : `documents/${result.id}`));
	}

	/**
	 * Puts a snapshot's content and title back as the document. The update always creates a
	 * snapshot, so the version being replaced stays in History. Returns whether it worked.
	 */
	async function handleRestore({
		doc,
		title,
		remark: note
	}: {
		/** The snapshot's content. */
		doc: NodeJSON;
		/** The snapshot's title. */
		title: string;
		remark: string;
	}) {
		if (!isEditing || isSaving) return false;
		if (!user) {
			toast.error('You need to be signed in to restore.');
			return false;
		}
		isSaving = true;
		saveFailed = false;

		const restoredTitle = title.trim();
		const result = await docsStore.update(true, {
			id: getDocumentId()!,
			key: getKey()!,
			title: restoredTitle,
			content: JSON.stringify(doc),
			preview: generatePreview(editor.schema.nodeFromJSON(doc).textContent),
			remark: note,
			authorId: user.id
		} satisfies DocUpdateInput);

		isSaving = false;

		if (result instanceof Error) {
			console.error(result.message);
			toast.error(result.message || "Couldn't restore this version. Try again.");
			return false;
		}

		sessionBackedUp = true;
		editor.setContent(doc);
		onRestored?.({ doc, title: restoredTitle, tags: result.tags });
		toast.success('Version restored');
		return true;
	}

	async function handleDelete() {
		if (!isEditing || isDeleting) return;
		if (!confirm("Delete this document? This can't be undone.")) return;

		isDeleting = true;
		const result = await docsStore.delete(getDocumentId()!);
		isDeleting = false;

		if (result instanceof Error) {
			toast.error(result.message || "Couldn't delete the document.");
			return;
		}

		toast.warning('Document deleted');
		goto(resolve('dashboard'));
	}

	return {
		// Settable so they can be used with bind:
		get remark() {
			return remark;
		},
		set remark(value: string) {
			remark = value;
		},
		get saveDialogOpen() {
			return saveDialogOpen;
		},
		set saveDialogOpen(value: boolean) {
			saveDialogOpen = value;
		},
		// Read-only state
		get isSaving() {
			return isSaving;
		},
		get isDeleting() {
			return isDeleting;
		},
		get isCopying() {
			return isCopying;
		},
		get canConfirm() {
			return canConfirm;
		},
		get saveFailed() {
			return saveFailed;
		},
		// Actions
		handleCancel,
		handleSaveClick,
		handleSaveWithRemark,
		handleSaveWithoutSnapshot,
		autosave,
		saveNow,
		handleCopy,
		handleRestore,
		confirmSave,
		handleDelete
	};
}

export type DocActions = ReturnType<typeof createDocActions>;
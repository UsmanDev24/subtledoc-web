import { SvelteMap } from 'svelte/reactivity';
import {
	createDoc,
	updateDoc,
	restoreSnap,
	getAllDocs,
	getDoc,
	getDocSnaps,
	getSnap,
	deleteDoc
} from './doc-api';
import type {
	DocInput,
	DocPreview,
	DocUpdateInput,
	DocComplete,
	DocSnapPreview,
	DocSnap
} from './doc-types';
import { getTagWithDocIds } from '../tags/tag-api';
import { tagsStore } from '../tags/tag-store.svelte';
import { encryptedDocInput, encryptedDocUpdateInput, decryptDocBody } from '../crypto';

class DocsStore {
	// Reactive SvelteMaps for fine-grained key tracking
	/**
	 * These are doc Preview map
	 */
	docsPreviews = new SvelteMap<string, DocPreview>(); // key = docId, value = DocPreview
	docSnapPreviews = new SvelteMap<string, DocSnapPreview[]>(); // key = docId, value = DocSnapPreview[]
	docs = new SvelteMap<string, DocComplete>(); // key = docId, value = DocComplete
	snaps = new SvelteMap<string, DocSnap>(); // key = snapId, value = DocSnap

	// Global status tracking
	isLoading = $state(false);
	isDocPreviewsLoaded = $state(false); // this will track only docPreviews

	error = $state<string | null>(null);

	/**
	 * Helper to derive preview fields from a full DocComplete object
	 * to keep `docsPreviews` in sync without additional network calls.
	 */
	private toPreview(doc: DocComplete): DocPreview {
		return {
			id: doc.id,
			title: doc.title,
			preview: doc.preview,
			remark: doc.remark,
			authorId: doc.authorId,
			createdAt: doc.createdAt,
			updatedAt: doc.updatedAt
		};
	}

	/**
	 * Fetches all document previews and populates the `docsPreviews` map.
	 */
	async loadDocsPreviews() {
		this.isLoading = true;
		this.error = null;

		const data = await getAllDocs();

		if (data instanceof Error) {
			this.error = data.message;
		} else {
			this.docsPreviews.clear();
			for (const encPreview of data) {
				const preview = await decryptDocBody<DocPreview>(encPreview)
				if (!preview.ok) throw preview.error
				this.docsPreviews.set(preview.value.id, preview.value);
			}
		}
		this.isDocPreviewsLoaded = true;
		this.isLoading = false;
		return this.docsPreviews.values();
	}

	async getDocsPreviews() {
		if (!this.isDocPreviewsLoaded) return await this.loadDocsPreviews();
		return Array.from(this.docsPreviews.values());
	}

	async getDocsPreviewsForTag(tagId: string) {
		if (!this.isDocPreviewsLoaded) await this.loadDocsPreviews();

		this.isLoading = true;
		const data = await getTagWithDocIds(tagId);
		if (data instanceof Error) {
			this.error = data.message;
			return data;
		}

		this.isLoading = false;
		return data.docIds
			.map((key) => this.docsPreviews.get(key))
			.filter((v) => typeof v !== 'undefined');
	}
	/**
	 * Returns complete doc from memory if cached; otherwise fetches from API and populates state.
	 */
	async getDoc(id: string) {
		if (this.docs.has(id)) {
			return this.docs.get(id)!;
		}

		this.isLoading = true;
		this.error = null;

		const data = await getDoc(id);
		this.isLoading = false;

		if (data instanceof Error) {
			this.error = data.message;
			return data;
		}
		const doc =await decryptDocBody<DocComplete>(data)
		if (!doc.ok) {
			return doc.error
		}
		this.docs.set(data.id, doc.value);
		this.docsPreviews.set(data.id, this.toPreview(doc.value));
		return doc.value;
	}

	/**
	 * Creates a new document and updates both full doc and preview maps.
	 */
	async create(input: DocInput) {
		this.error = null;
		const encDoc = await encryptedDocInput(input)
		if (!encDoc.ok) return encDoc.error
		const result = await createDoc(encDoc.value);

		if (result instanceof Error) {
			this.error = result.message;
			return result;
		}

		const doc =await decryptDocBody<DocComplete>(result)
		if (!doc.ok) {
			return doc.error
		}
		await tagsStore.load();
		this.docs.set(result.id, doc.value );
		this.docsPreviews.set(result.id, this.toPreview(doc.value));
		return doc.value;
	}

	/**
	 * Updates an existing document and updates both full doc and preview maps.
	 */
	async update(backup: boolean, input: DocUpdateInput) {
		this.error = null;
		const encDoc = await encryptedDocUpdateInput(input)
		if (!encDoc.ok) return encDoc.error
		const result = await updateDoc({backup, input: encDoc.value});

		if (result instanceof Error) {
			this.error = result.message;
			return result;
		}
		
		await tagsStore.load();
		const doc =await decryptDocBody<DocComplete>(result)
		if (!doc.ok) {
			return doc.error
		}
		this.docs.set(result.id, doc.value);
		this.docsPreviews.set(result.id, this.toPreview(doc.value));
		if (backup) this.docSnapPreviews.delete(input.id);
		return doc.value;
	}

	/**
	 * Deletes a document and purges it from local state.
	 */
	async delete(id: string) {
		this.error = null;
		const result = await deleteDoc(id);

		if (result instanceof Error) {
			this.error = result.message;
			return result;
		}

		this.docsPreviews.delete(id);
		this.docs.delete(id);
		this.docSnapPreviews.delete(id);
		return result;
	}

	/**
	 * Returns snapshot previews for a doc from memory if cached; otherwise fetches from API.
	 */
	async getDocSnaps(docId: string) {
		if (this.docSnapPreviews.has(docId)) {
			return this.docSnapPreviews.get(docId)!;
		}

		this.isLoading = true;
		this.error = null;

		const data = await getDocSnaps(docId);
		this.isLoading = false;

		if (data instanceof Error) {
			this.error = data.message;
			return data;
		}
		const docSnapPreviews = await Promise.all(data.map(async encSnap => {
			const snap = await decryptDocBody<DocSnapPreview>(encSnap)
			if(snap.ok) return snap.value
			else throw snap.error
		}))

		this.docSnapPreviews.set(docId, docSnapPreviews);
		return docSnapPreviews;
	}

	/**
	 * Returns a single snapshot from memory if cached; otherwise fetches from API.
	 */
	async getSnap(docId: string, snapId: string) {
		if (this.snaps.has(snapId)) {
			return this.snaps.get(snapId)!;
		}

		this.isLoading = true;
		this.error = null;

		const data = await getSnap(docId, snapId);
		this.isLoading = false;

		if (data instanceof Error) {
			this.error = data.message;
			return data;
		}
		const snap = await decryptDocBody<DocSnap>(data)
		if (!snap.ok) return snap.error
		this.snaps.set(snapId, snap.value);
		return snap.value;
	}

	/**
	 * Restores a snapshot and updates local document states with the restored version.
	 */
	async restoreSnap(docId: string, snapId: string, backup: boolean) {
		this.error = null;
		const result = await restoreSnap(docId, snapId, backup);

		if (result instanceof Error) {
			this.error = result.message;
			return result;
		}
		const restored = await getDoc(docId);
		if (restored instanceof Error) {
			this.error = restored.message;
			return restored;
		}
		const doc = await decryptDocBody<DocComplete>(restored)
		if(!doc.ok) return doc.error

		this.docs.set(result.id, doc.value);
		if (backup) this.docSnapPreviews.delete(docId);
		this.docsPreviews.set(result.id, this.toPreview(doc.value));
		return doc.value;
	}
}

export const docsStore = new DocsStore();

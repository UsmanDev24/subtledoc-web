import { SvelteMap } from 'svelte/reactivity';
import { type UploadProgress } from 'prosekit/extensions/file';
import { decryptFile, encryptedFile } from '../crypto';
import { createFile, getALLFiles, getFile } from './files-api';
import type { EncFileURL } from './files-types';
import { safeFetch } from '#lib/utils.js';

class FilesStore {
	async create(file: File, onProgress?: (progress: UploadProgress) => void) {
		const encryptedData = await encryptedFile(file);
		if (!encryptedData.ok) return encryptedData.error;
		const encFile = await createFile(encryptedData.value, onProgress);
		return encFile;
	}
	async getEncFileURL(fileId: string) {
		return getFile(fileId);
	}
	async getALLEncFiles() {
		return getALLFiles();
	}

	async getDecryptedFile(fileId: string) {
		const encFileURL = await this.getEncFileURL(fileId);
		if (encFileURL instanceof Error) return encFileURL as Error;
		return this.fetchAndDecryptFile(encFileURL);
	}
	private async fetchAndDecryptFile(input: EncFileURL) {
		const [error, data] = await safeFetch<Uint8Array<ArrayBuffer>>(
			input.objectURL,
			{ method: 'GET' },
			'bytes'
		);
		if (error) return error;
		const decrypted = await decryptFile({ ...input, encryptedBytes: data });
		if (!decrypted.ok) return decrypted.error;
		return decrypted.value;
	}
}

export const filesStore = new FilesStore();

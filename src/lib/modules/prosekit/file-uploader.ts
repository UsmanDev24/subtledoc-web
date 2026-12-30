import type { Uploader } from 'prosekit/extensions/file';
import { filesStore } from '../files/files-store.svelte';
const API_URL = import.meta.env.VITE_API_URL;

export const fileUploader: Uploader<string> = async ({ file, onProgress }): Promise<string> => {
	const encFile =await filesStore.create(file, onProgress)
	if (encFile instanceof Error) throw encFile
	return `${API_URL}/api/v1/files/${encFile.id}`
};

import { safeFetch } from '#lib/utils.js';
import type { FileCreateInput, EncFile, EncFileURL } from './files-types';
const API_URL = import.meta.env.VITE_API_URL;
import { type UploadProgress } from 'prosekit/extensions/file';

export async function createFile(
	input: FileCreateInput,
	onProgress?: (progress: UploadProgress) => void
) {
	return new Promise<EncFileURL | Error>((resolve, reject) => {
		const formData = new FormData();
		const formKeys = Object.keys(input) as Array<keyof FileCreateInput>;

		for (let i = 0; i < formKeys.length; i++) {
			const key = formKeys[i];
			const value = input[key];
			if (value instanceof Blob) formData.append(key, value);
			else if (typeof value == 'string') formData.append(key, value);
			else reject("File Upload Failed, fail to append form data");
		}
		const xhr = new XMLHttpRequest();
		xhr.upload.addEventListener('progress', (event) => {
			if (event.lengthComputable) {
				if (typeof onProgress === 'function')
					onProgress({
						loaded: event.loaded,
						total: event.total
					});
			}
		});
		xhr.addEventListener('error', () => {
			reject(new Error('File Upload Failed'));
		});
		xhr.addEventListener('load', () => {
			if (xhr.status === 200) {
				try {
					const json = JSON.parse(xhr.responseText) as EncFileURL;

					resolve(json);
				} catch (error) {
					reject(new Error('Failed to parse File upload response', { cause: error }));
				}
			} else {
				reject(new Error(`File Upload failed with status ${xhr.status}`));
			}
		});
		xhr.open('POST', `${API_URL}/api/v1/files`, true);
		xhr.withCredentials = true;
		xhr.send(formData);
	});
}

export async function getFile(fileId: string) {
	const [error, data] = await safeFetch<EncFileURL>(`${API_URL}/api/v1/files/${fileId}`, {
		method: 'GET',
		credentials: 'include'
	});
	if (error) return error;
	return data;
}

export async function getALLFiles() {
	const [error, data] = await safeFetch<EncFile[]>(`${API_URL}/api/v1/files/`, {
		method: 'GET',
		credentials: 'include'
	});
	if (error) return error;
	return data;
}

export async function deleteFile(fileId: string) {
	const [error, data] = await safeFetch<EncFile>(`${API_URL}/api/v1/files/${fileId}`, {
		method: 'DELETE',
		credentials: 'include'
	});
	if (error) return error;
	return data;
}

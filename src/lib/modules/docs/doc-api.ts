import { safeFetch } from '#lib/utils.js';

import type {
	DocInput,
	DocPreview,
	DocUpdateInput,
	DocComplete,
	DocSnapPreview,
	DocSnap
} from './doc-types';
const API_URL = import.meta.env.VITE_API_URL;
export async function createDoc(input: DocInput) {
	const [error, data] = await safeFetch<DocComplete>(`${API_URL}/api/v1/docs`, {
		method: 'POST',
		credentials: 'include',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify(input)
	});
	if (error) return error;
	return data;
}

export async function updateDoc({ backup, input }: { backup: boolean; input: DocUpdateInput }) {
	const [error, data] = await safeFetch<DocComplete>(
		`${API_URL}/api/v1/docs/${input.id}?backup=${backup}`,
		{
			method: 'PATCH',
			credentials: 'include',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(input)
		}
	);

	if (error) return error;
	return data;
}

export async function restoreSnap(docId: string, snapId: string, backup: boolean) {
	const [error, data] = await safeFetch<DocComplete>(
		`${API_URL}/api/v1/docs/${docId}/snaps/${snapId}/restore?backup=${backup}`,
		{
			credentials: 'include',
			method: 'POST'
		}
	);
	if (error) return error;
	return data;
}

export async function getAllDocs() {
	const [error, data] = await safeFetch<DocPreview[]>(`${API_URL}/api/v1/docs`, {
		credentials: 'include',
		method: 'GET'
	});
	if (error) return error;
	return data;
}

export async function getDoc(id: string) {
	const [error, data] = await safeFetch<DocComplete>(`${API_URL}/api/v1/docs/${id}`, {
		credentials: 'include',
		method: 'GET'
	});
	if (error) return error;
	return data;
}

export async function getDocSnaps(id: string) {
	const [error, data] = await safeFetch<DocSnapPreview[]>(`${API_URL}/api/v1/docs/${id}/snaps`, {
		credentials: 'include',
		method: 'GET'
	});
	if (error) return error;
	return data;
}

export async function getSnap(docId: string, snapId: string) {
	const [error, data] = await safeFetch<DocSnap>(
		`${API_URL}/api/v1/docs/${docId}/snaps/${snapId}`,
		{
			credentials: 'include',
			method: 'GET'
		}
	);
	if (error) return error;
	return data;
}

export async function deleteDoc(id: string) {
	const [error, data] = await safeFetch<DocPreview>(`${API_URL}/api/v1/docs/${id}`, {
		credentials: 'include',
		method: 'DELETE'
	});

	if (error) return error;
	return data;
}

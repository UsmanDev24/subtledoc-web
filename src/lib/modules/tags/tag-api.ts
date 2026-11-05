import { safeFetch } from '#lib/utils.ts';
import { type Tag, type TagWithDocsIds } from './tag-types';

export async function createTag(name: string, authorId: string = '') {
	const [error, data] = await safeFetch<Tag>(`${import.meta.env.VITE_API_URL}/api/v1/tags`, {
		method: 'POST',
		credentials: 'include',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			name,
			authorId
		})
	});
	if (error) return error;
	return data;
}

export async function renameTag(tagId: string, name: string, authorId: string = '') {
	const [error, data] = await safeFetch<Tag>(
		`${import.meta.env.VITE_API_URL}/api/v1/tags/${tagId}`,
		{
			method: 'PATCH',
			credentials: 'include',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({
				name,
				id: tagId,
				authorId
			})
		}
	);

	if (error) return error;
	return data;
}

export async function getTags() {
	const [error, data] = await safeFetch<Tag[]>(`${import.meta.env.VITE_API_URL}/api/v1/tags`, {
		credentials: 'include',
		method: 'GET'
	});
	if (error) return error;
	return data;
}

export async function getTagWithDocIds(tagId: string) {
	const [error, data] = await safeFetch<TagWithDocsIds>(
		`${import.meta.env.VITE_API_URL}/api/v1/tags/${tagId}/doc-ids`,
		{
			credentials: 'include',
			method: 'GET'
		}
	);
	if (error) return error;
	return data;
}

export async function deleteTag(id: string) {
	const [error, data] = await safeFetch<Tag[]>(
		`${import.meta.env.VITE_API_URL}/api/v1/tags/${id}`,
		{
			credentials: 'include',
			method: 'DELETE'
		}
	);

	if (error) return error;
	return data;
}

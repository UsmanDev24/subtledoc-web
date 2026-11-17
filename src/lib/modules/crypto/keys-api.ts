import { safeFetch } from '#lib/utils.js';
import type { Keys, KeysInput } from './keys-types';

const API_URL = import.meta.env.VITE_API_URL;

export async function getKeys() {
	const [error, data] = await safeFetch<Keys>(`${API_URL}/api/v1/keys/me`, {
		credentials: 'include',
		method: 'GET'
	});
	if (error) return error;
	return data;
}

export async function saveKeys(input: KeysInput) {
	const [error, data] = await safeFetch<Keys>(`${API_URL}/api/v1/keys/me`, {
		credentials: 'include',
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify(input)
	});
	if (error) return error;
	return data;
}

export { cn } from 'cn';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, 'children'> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };

export class HttpError extends Error {
	constructor(
		public readonly status: number,
		public readonly statusText: string,
		public readonly body: string,
		public readonly response: Response
	) {
		super(`HTTP ${status} (${statusText}): ${body.slice(0, 200) || 'Request failed'}`);
		this.name = 'HttpError';
	}
}

type SafeResult<T, E extends Error = Error> = [E, null] | [null, T];

export async function safeFetch<T = unknown>(
	input: RequestInfo | URL,
	init?: RequestInit,
	output?: 'string' | 'bytes'
): Promise<SafeResult<T>> {
	try {
		const response = await fetch(input, init);

		if (!response.ok) {
			const body = await response.text().catch(() => '');
			return [new HttpError(response.status, response.statusText, body, response), null];
		}

		// No content
		if (response.status === 204 || response.status === 205) {
			return [null, undefined as T];
		}

		const contentType = response.headers.get('content-type') ?? '';
		const isJson = /\bjson\b/i.test(contentType); // matches +json variants too

		if (isJson) {
			const text = await response.text();
			return [null, (text ? JSON.parse(text) : undefined) as T];
		}
		if (output === 'string') return [null, (await response.text()) as T];
		else if (output === 'bytes') return [null, (await response.bytes()) as T];
		
		return [null, (await response.text()) as T];
	} catch (error) {
		return [error instanceof Error ? error : new Error(String(error)), null];
	}
}

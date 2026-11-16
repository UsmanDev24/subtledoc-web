import sodium from 'libsodium-wrappers-sumo';
import {  asBS, from_base64 } from './helpers';
import { takeKek } from './keyring';
const ACCOUNT_KEY_AAD = 'accountKey|v1';

function toError(e: unknown): Error {
	return e instanceof Error ? e : new Error(String(e));
}

/** Zero the decrypted bytes. */
async function wipe(buf: ArrayBuffer | null): Promise<void> {
	if (!buf) return;
	await sodium.ready;
	sodium.memzero(new Uint8Array(buf));
}

/**
 * Shared step: consumes the pending dataKek and returns the raw accountKey bytes.
 * Private on purpose, callers must go through unlockAccountKey or withRawAccountKey
 * so the bytes are always wiped.
 */
async function decryptAccountKeyBytes(
	encAccountKey: string,
	accountKeyIv: string
): Promise<ArrayBuffer> {
	const dataKekObj = takeKek(); // throws 'no pending key' if missing, callers catch it
	return crypto.subtle.decrypt(
		{
			name: 'AES-GCM',
			iv: asBS(from_base64(accountKeyIv)),
			additionalData: new TextEncoder().encode(ACCOUNT_KEY_AAD)
		},
		dataKekObj,
		asBS(from_base64(encAccountKey))
	);
}

/**
 * Everyday unlock (login, reload). Returns a NON-extractable accountKey;
 * the raw bytes are wiped before returning.
 */
export async function unlockAccountKey(
	encAccountKey: string,
	accountKeyIv: string
): Promise<{ ok: true; accountKeyObj: CryptoKey } | { ok: false; error: Error }> {
	let raw: ArrayBuffer | null = null;
	try {
		raw = await decryptAccountKeyBytes(encAccountKey, accountKeyIv);
		const accountKeyObj = await crypto.subtle.importKey(
			'raw',
			raw,
			{ name: 'AES-GCM' },
			false,
			['encrypt', 'decrypt']
		);
		return { ok: true, accountKeyObj };
	} catch (error) {
		return { ok: false, error: toError(error) };
	} finally {
		await wipe(raw);
	}
}

/**
 * Rare, sensitive: only for creating a recovery key or changing the password.
 * Hands the raw accountKey to `use`, then wipes it, so the caller can't forget.
 * Don't keep the array or copies of it (base64 strings can't be wiped): use it
 * directly, e.g. as input to crypto.subtle.encrypt, and return only ciphertext.
 */
export async function withRawAccountKey<T>(
	encAccountKey: string,
	accountKeyIv: string,
	use: (rawAccountKey: Uint8Array) => Promise<T> | T
): Promise<{ ok: true; value: T } | { ok: false; error: Error }> {
	let raw: ArrayBuffer | null = null;
	try {
		raw = await decryptAccountKeyBytes(encAccountKey, accountKeyIv);
		return { ok: true, value: await use(new Uint8Array(raw)) };
	} catch (error) {
		return { ok: false, error: toError(error) };
	} finally {
		await wipe(raw);
	}
}

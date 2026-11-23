import sodium from 'libsodium-wrappers-sumo';
import { asBS, from_base64 } from './helpers';
import { getAccountKeyObj, getCachedKeys } from './keyring';

const boxPrivADD = 'boxPriv|v1';
function toError(e: unknown): Error {
	return e instanceof Error ? e : new Error(String(e));
}
/** Zero the decrypted bytes. */
async function wipe(buf: ArrayBuffer | null): Promise<void> {
	if (!buf) return;
	await sodium.ready;
	sodium.memzero(new Uint8Array(buf));
}

export async function decryptBoxPrivBytes(encBoxPriv: string, boxPrivIv: string): Promise<ArrayBuffer> {
	const accountKeyObj =  getAccountKeyObj();
	if (!accountKeyObj) throw new Error('No Account key Object');
	return crypto.subtle.decrypt(
		{
			name: 'AES-GCM',
			iv: asBS(from_base64(boxPrivIv)),
			additionalData: new TextEncoder().encode(boxPrivADD)
		},
		accountKeyObj,
		asBS(from_base64(encBoxPriv))
	);
}

export async function useRawBoxPriv<T>(
	use: (boxPriv: Uint8Array) => Promise<T> | T
): Promise<{ ok: true; value: T } | { ok: false; error: Error }> {
  let raw: ArrayBuffer | null = null;
	try {
    const cachedKeys =  getCachedKeys()
    if (!cachedKeys) throw new Error("No Cached Keys")
		raw = await decryptBoxPrivBytes(cachedKeys.encBoxPriv, cachedKeys.boxPrivIv);
	
		return { ok: true, value: await use(new Uint8Array(raw)) };
	} catch (error) {
		return { ok: false, error: toError(error) };
	} finally {
		await wipe(raw);
	}
}

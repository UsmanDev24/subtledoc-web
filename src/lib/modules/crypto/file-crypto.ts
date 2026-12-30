import { from_base64, to_base64 } from './helpers';
import sodium from 'libsodium-wrappers-sumo';
import { getCachedKeys, getAccountKeyObj } from './keyring';
import { decryptBoxPrivBytes } from './use-privkeys';
import type { DecryptedFile, FileCreateInput } from '../files/files-types';

function toError(e: unknown): Error {
	return e instanceof Error ? e : new Error(String(e));
}

export async function getBoxPrivBytes(): Promise<Uint8Array> {
	await sodium.ready;
	const cachedKeys = getCachedKeys();
	if (!cachedKeys || !getAccountKeyObj()) {
		throw new Error('Missing Keys');
	}
	return new Uint8Array(await decryptBoxPrivBytes(cachedKeys.encBoxPriv, cachedKeys.boxPrivIv));
}
export async function encryptedFile(
	plainFile: File
): Promise<{ ok: true; value: FileCreateInput } | { ok: false; error: Error }> {
	const jsonMetaData = {
		name: plainFile.name,
		type: plainFile.type,
		lastModified: plainFile.lastModified
	};
	let boxPriv: Uint8Array | null = null;
	let key: Uint8Array | null = null;

	try {
		boxPriv = await getBoxPrivBytes();

		const boxPub = sodium.crypto_scalarmult_base(boxPriv);
		key = sodium.crypto_secretbox_keygen();

		const metadata_nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
		const metadata = sodium.crypto_secretbox_easy(
			JSON.stringify(jsonMetaData),
			metadata_nonce,
			key
		);
		const object_nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
		const fileBuffer = await plainFile.bytes();
		const encryptedBytes = sodium.crypto_secretbox_easy(fileBuffer, object_nonce, key);

		return {
			ok: true,
			value: {
				metadata: to_base64(metadata),
				metadata_nonce: to_base64(metadata_nonce),
				object_nonce: to_base64(object_nonce),
				key: to_base64(sodium.crypto_box_seal(key, boxPub)),
				encryptedBlob: new Blob([new Uint8Array(encryptedBytes)])
			}
		};
	} catch (error) {
		return { ok: false, error: toError(error) };
	} finally {
		if (boxPriv) sodium.memzero(boxPriv);
		if (key) sodium.memzero(key);
	}
}

export async function decryptFile(input: {
	metadata: string;
	metadata_nonce: string;
	object_nonce: string;
	key: string;
	encryptedBytes: Uint8Array<ArrayBuffer>;
}): Promise<{ ok: true; value: DecryptedFile } | { ok: false; error: Error }> {
	
	let boxPriv: Uint8Array | null = null;
	let key: Uint8Array | null = null;

	try {
		boxPriv = await getBoxPrivBytes();

		const boxPub = sodium.crypto_scalarmult_base(boxPriv);
		key = sodium.crypto_box_seal_open(from_base64(input.key), boxPub, boxPriv);

		const unboxedMetadata = sodium.crypto_secretbox_open_easy(
			from_base64(input.metadata),
			from_base64(input.metadata_nonce),
			key,
			'text'
		);
		const jsonMetaData = JSON.parse(unboxedMetadata) as {
			name: string;
			type: string;
			lastModified: number;
		};
		const fileBytes = sodium.crypto_secretbox_open_easy(
			input.encryptedBytes,
			from_base64(input.object_nonce),
			key
		);
		return {
			ok: true,
			value: {
				blob: new Blob([new Uint8Array(fileBytes)], { type: jsonMetaData.type }),
				...jsonMetaData
			}
		};
	} catch (error) {
		return { ok: false, error: toError(error) };
	} finally {
		if (boxPriv) sodium.memzero(boxPriv);
		if (key) sodium.memzero(key);
	}
}

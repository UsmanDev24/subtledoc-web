import type {
	DocInput,
	DocUpdateInput,
	EncDocComplete,
	EncDocInput,
	EncDocPreview,
	EncDocSnap,
	EncDocSnapPreview,
	EncDocUpdateInput
} from '../docs/doc-types';

import { from_base64, to_base64 } from './helpers';
import sodium from 'libsodium-wrappers-sumo';

function toError(e: unknown): Error {
	return e instanceof Error ? e : new Error(String(e));
}

import { getCachedKeys, getAccountKeyObj } from './keyring';
import { decryptBoxPrivBytes } from './use-privkeys';

export async function encryptedDocInput({
	title,
	preview,
	remark,
	content,
	authorId,
	tags
}: DocInput): Promise<{ ok: true; value: EncDocInput } | { ok: false; error: Error }> {
	const jsonMetaData = JSON.stringify({
		title,
		preview,
		remark
	});

	await sodium.ready;
	const cachedKeys = getCachedKeys();
	const accountKeyObj = getAccountKeyObj();
	if (!cachedKeys || !accountKeyObj) {
		return { ok: false, error: toError('Missing Keys') };
	}
	let boxPriv: Uint8Array | null = null;
	let docKey: Uint8Array | null = null;

	try {
		const encBoxPriv = cachedKeys.encBoxPriv;
		const boxPrivIv = cachedKeys.boxPrivIv;
		boxPriv = new Uint8Array(await decryptBoxPrivBytes(encBoxPriv, boxPrivIv));

		const boxPub = sodium.crypto_scalarmult_base(boxPriv);
		docKey = sodium.crypto_secretbox_keygen();

		const metadata_nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
		const metadata = sodium.crypto_secretbox_easy(jsonMetaData, metadata_nonce, docKey);

		const content_nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
		const encryptedContent = sodium.crypto_secretbox_easy(content, content_nonce, docKey);

		const key = sodium.crypto_box_seal(docKey, boxPub);
		return {
			ok: true,
			value: {
				metadata: to_base64(metadata),
				metadata_nonce: to_base64(metadata_nonce),
				content: to_base64(encryptedContent),
				content_nonce: to_base64(content_nonce),
				key: to_base64(key),
				authorId,
				tags
			}
		};
	} catch (error) {
		return { ok: false, error: toError(error) };
	} finally {
		if (boxPriv) sodium.memzero(boxPriv);
		if (docKey) sodium.memzero(docKey);
	}
}
export async function encryptedDocUpdateInput({
	title,
	preview,
	remark,
	content,
	authorId,
	tags,
	key,
	id
}: DocUpdateInput): Promise<{ ok: true; value: EncDocUpdateInput } | { ok: false; error: Error }> {
	const jsonMetaData = JSON.stringify({
		title,
		preview,
		remark
	});
	const cachedKeys = getCachedKeys();
	const accountKeyObj = getAccountKeyObj();
	await sodium.ready;
	if (!cachedKeys || !accountKeyObj) {
		return { ok: false, error: toError('Missing Keys') };
	}
	let boxPriv: Uint8Array | null = null;
	let docKey: Uint8Array | null = null;

	try {
		const encBoxPriv = cachedKeys.encBoxPriv;
		const boxPrivIv = cachedKeys.boxPrivIv;
		boxPriv = new Uint8Array(await decryptBoxPrivBytes(encBoxPriv, boxPrivIv));

		const boxPub = sodium.crypto_scalarmult_base(boxPriv);
		docKey = sodium.crypto_box_seal_open(from_base64(key), boxPub, boxPriv);
		const metadata_nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
		const metadata = sodium.crypto_secretbox_easy(jsonMetaData, metadata_nonce, docKey);

		const content_nonce = sodium.randombytes_buf(sodium.crypto_secretbox_NONCEBYTES);
		const encryptedContent = sodium.crypto_secretbox_easy(content, content_nonce, docKey);

		return {
			ok: true,
			value: {
				metadata: to_base64(metadata),
				metadata_nonce: to_base64(metadata_nonce),
				content: to_base64(encryptedContent),
				content_nonce: to_base64(content_nonce),
				key,
				authorId,
				tags,
				id
			}
		};
	} catch (error) {
		return { ok: false, error: toError(error) };
	} finally {
		if (boxPriv) sodium.memzero(boxPriv);
		if (docKey) sodium.memzero(docKey);
	}
}

export async function decryptDocBody<T>({
	metadata,
	metadata_nonce,
	content,
	content_nonce,
	key,
	...restDoc
}: EncDocComplete | EncDocPreview | EncDocSnap | EncDocSnapPreview): Promise<
	{ ok: true; value: T } | { ok: false; error: Error }
> {
	await sodium.ready;
	const cachedKeys = getCachedKeys();
	const accountKeyObj = getAccountKeyObj();
	if (!cachedKeys || !accountKeyObj) {
		return { ok: false, error: toError('Missing Keys') };
	}
	let boxPriv: Uint8Array | null = null;
	let docKey: Uint8Array | null = null;

	try {
		const encBoxPriv = cachedKeys.encBoxPriv;
		const boxPrivIv = cachedKeys.boxPrivIv;
		boxPriv = new Uint8Array(await decryptBoxPrivBytes(encBoxPriv, boxPrivIv));

		const boxPub = sodium.crypto_scalarmult_base(boxPriv);
		docKey = sodium.crypto_box_seal_open(from_base64(key), boxPub, boxPriv);

		const unboxedMetadata = sodium.crypto_secretbox_open_easy(
			from_base64(metadata),
			from_base64(metadata_nonce),
			docKey,
			'text'
		);

		const { title, preview, remark } = JSON.parse(unboxedMetadata);

		let unboxedContent;
		if (content && content_nonce)
			unboxedContent = sodium.crypto_secretbox_open_easy(
				from_base64(content),
				from_base64(content_nonce),
				docKey,
				'text'
			);

		return {
			ok: true,
			value: {
				title,
				preview,
				remark,
				content: unboxedContent,
				key,
				...restDoc
			} as T
		};
	} catch (error) {
		return { ok: false, error: toError(error) };
	} finally {
		if (boxPriv) sodium.memzero(boxPriv);
		if (docKey) sodium.memzero(docKey);
	}
}

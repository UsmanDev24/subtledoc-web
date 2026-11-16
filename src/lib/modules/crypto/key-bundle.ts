import sodium from 'libsodium-wrappers-sumo';
import { to_base64, asBS, } from './helpers';
import { takeKek } from './keyring';

export async function prepareKeysPayload() {
	await sodium.ready;
	const accountKey = sodium.crypto_secretbox_keygen();
	const boxPair = sodium.crypto_box_keypair();
	const signPair = sodium.crypto_sign_keypair();

	try {
		const dataKekObj = takeKek();
		const enc = new TextEncoder();
		const accountKeyIv = crypto.getRandomValues(new Uint8Array(12));

		const encAccountKey = await crypto.subtle.encrypt(
			{
				name: 'AES-GCM',
				iv: accountKeyIv,
				additionalData: enc.encode('accountKey|v1')
			},
			dataKekObj,
			asBS(accountKey)
		);
		// 2. import accountKey as non-extractable (after encrypting)
		const accountKeyObj = await crypto.subtle.importKey(
			'raw',
			asBS(accountKey),
			{ name: 'AES-GCM' },
			false,
			['encrypt', 'decrypt']
		);

		const boxPrivIv = crypto.getRandomValues(new Uint8Array(12));
		const encBoxPriv = await crypto.subtle.encrypt(
			{
				name: 'AES-GCM',
				iv: boxPrivIv,
				additionalData: enc.encode('boxPriv|v1')
			},
			accountKeyObj,
			asBS(boxPair.privateKey)
		);

		const signPrivIv = crypto.getRandomValues(new Uint8Array(12));
		const encSignPriv = await crypto.subtle.encrypt(
			{
				name: 'AES-GCM',
				iv: signPrivIv,
				additionalData: enc.encode('signPriv|v1')
			},
			accountKeyObj,
			asBS(signPair.privateKey)
		);

		return {
			accountKeyObj,
			encAccountKey: to_base64(encAccountKey),
			accountKeyIv: to_base64(accountKeyIv),
			encBoxPriv: to_base64(encBoxPriv),
			boxPrivIv: to_base64(boxPrivIv),
			encSignPriv: to_base64(encSignPriv),
			signPrivIv: to_base64(signPrivIv),
			signPub: to_base64(signPair.publicKey),
			boxPub: to_base64(boxPair.publicKey)
		};
	} finally {
		sodium.memzero(accountKey);
		sodium.memzero(boxPair.privateKey);
		sodium.memzero(signPair.privateKey);
	}
}


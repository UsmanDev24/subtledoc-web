import sodium from 'libsodium-wrappers-sumo';

type Req = { email: string; password: string; action: 'authkey' | 'both' };
type Res = { ok: true; authKey: string; dataKekObj?: CryptoKey } | { ok: false };

const asBS = (u: Uint8Array) => u as Uint8Array<ArrayBuffer>;

// Permanent once real users exist. Never change.
const SALT_LABEL = 'subtledoc-kdf-salt-v1|';

function deriveSalt(email: string): Uint8Array {
	return sodium.crypto_generichash(
		sodium.crypto_pwhash_SALTBYTES,
		SALT_LABEL + email.trim().toLowerCase(),
		null
	);
}

async function derive(email: string, password: string, wantKek: boolean) {
	const masterSecret = sodium.crypto_pwhash(
		sodium.crypto_kdf_KEYBYTES,
		password,
		deriveSalt(email),
		sodium.crypto_pwhash_OPSLIMIT_MODERATE,
		sodium.crypto_pwhash_MEMLIMIT_MODERATE,
		sodium.crypto_pwhash_ALG_ARGON2ID13
	);
	let rawKek: Uint8Array | undefined;
	try {
		const authKey = sodium.crypto_kdf_derive_from_key(32, 1, 'authkey_', masterSecret, 'base64');

		let dataKekObj: CryptoKey | undefined;
		if (wantKek) {
			rawKek = sodium.crypto_kdf_derive_from_key(32, 2, 'datakek_', masterSecret); // no extra copy
			dataKekObj = await crypto.subtle.importKey('raw', asBS(rawKek), { name: 'AES-GCM' }, false, [
				'encrypt',
				'decrypt'
			]);
		}
		return { authKey, dataKekObj };
	} finally {
		if (rawKek) sodium.memzero(rawKek); // runs even if importKey throws
		sodium.memzero(masterSecret);
	}
}

self.onmessage = async (e: MessageEvent<Req>) => {
	const { email, password, action } = e.data ?? ({} as Req);
	try {
		if (typeof email !== 'string' || typeof password !== 'string') throw new Error('bad input');
		if (action !== 'authkey' && action !== 'both') throw new Error('bad action');

		await sodium.ready;
		const { authKey, dataKekObj } = await derive(email, password, action === 'both');

		const res: Res = { ok: true, authKey, dataKekObj };
		self.postMessage(res);
	} catch {
		const res: Res = { ok: false };
		self.postMessage(res);
	}
};

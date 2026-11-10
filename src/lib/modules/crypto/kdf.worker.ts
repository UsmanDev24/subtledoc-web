import sodium from 'libsodium-wrappers-sumo';

type Req = { email: string; password: string; action: 'authkey' | 'both' };

function deriveSalt(email: string): Uint8Array {
	return sodium.crypto_generichash(
		sodium.crypto_pwhash_SALTBYTES,
		'SubtleDoc-kdf-salt-v1|' + email.trim().toLowerCase(),
		null
	);
}

function derive(email: string, password: string, wantKek: boolean) {
	const masterSecret = sodium.crypto_pwhash(
		sodium.crypto_kdf_KEYBYTES,
		password,
		deriveSalt(email),
		sodium.crypto_pwhash_OPSLIMIT_SENSITIVE,
		sodium.crypto_pwhash_MEMLIMIT_SENSITIVE,
		sodium.crypto_pwhash_ALG_ARGON2ID13
	);
	try {
		const authKey = sodium.crypto_kdf_derive_from_key(32, 1, 'authkey_', masterSecret, 'base64');
		const dataKek = wantKek
			? new Uint8Array(sodium.crypto_kdf_derive_from_key(32, 2, 'datakek_', masterSecret))
			: undefined;
		return { authKey, dataKek };
	} finally {
		sodium.memzero(masterSecret);
	}
}

self.onmessage = async (e: MessageEvent<Req>) => {
	const { email, password, action } = e.data;
	try {
		await sodium.ready;
		if (action !== 'authkey' && action !== 'both') throw new Error('bad action');

		const { authKey, dataKek } = derive(email, password, action === 'both');
		const msg = { ok: true, authKey, dataKek };
		if (dataKek) {
			self.postMessage(msg, { transfer: [dataKek.buffer] });
		} else {
			self.postMessage(msg);
		}
	} catch {
		self.postMessage({ ok: false });
	}
};

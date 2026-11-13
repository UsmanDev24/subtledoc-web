// keyring.ts
import { deriveAuthKey, deriveAuthAndKek } from './kdf-client';

let pendingKek: CryptoKey | null = null;

/** Sign-up: only the server-facing key. */
export async function authKeyForSignUp(email: string, password: string): Promise<string> {
	return (await deriveAuthKey(email, password)).authKey;
}

/** Login: returns authKey for the server, keeps dataKekObj inside the module. */
export async function beginLogin(email: string, password: string): Promise<string> {
	clearKek();
	const { authKey, dataKekObj } = await deriveAuthAndKek(email, password);
	pendingKek = dataKekObj;
	return authKey;
}

/** Single use: whoever calls this owns the key; it is no longer stored. */
export function takeKek(): CryptoKey {
	const k = pendingKek;
	pendingKek = null;
	if (!k) throw new Error('no pending key');
	return k;
}

export function clearKek(): void {
	pendingKek = null;
}
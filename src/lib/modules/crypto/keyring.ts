// keyring.ts
import { sessionState } from '../auth/auth-state.svelte';
import { deriveAuthKey, deriveAuthAndKek } from './kdf-client';
import { accountKeyStore } from './keys-store';
import type { Keys } from './keys-types'

let pendingKek: CryptoKey | null = null;
let accountKeyObj : CryptoKey | null = null;
let cachedKeys : Keys | null = null

/** Sign-up: only the server-facing key. */
export async function authKeyForSignUp(email: string, password: string): Promise<string> {
	return (await deriveAuthKey(email, password)).authKey;
}

/** Login: returns authKey for the server, keeps dataKekObj inside the module. */
export async function deriveKeys(email: string, password: string): Promise<string> {
	clearKek();
	const { authKey, dataKekObj } = await deriveAuthAndKek(email, password);
	pendingKek = dataKekObj;
	return authKey;
}

export function isKek() {
	return pendingKek ? true : false
}

export function setAccountKeyObj(cryptokey: CryptoKey) {
	accountKeyObj = cryptokey
}

export function getAccountKeyObj() {
	if (!accountKeyObj) {
		sessionState.keysReady = false
		console.log('acc')
	}
	return accountKeyObj
}

export function setCachedKeys(keys: Keys | null) {
	cachedKeys = keys
}

export function getCachedKeys() {
	if (!cachedKeys) {
		sessionState.keysReady = false
	}
	return cachedKeys
}

export async function initLocalAccountKeyObj() {
	const localSession = await accountKeyStore.getLocalSession()
	if (localSession?.userId) {
		accountKeyObj = await accountKeyStore.get(localSession.userId)
	}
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
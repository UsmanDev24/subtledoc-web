// keys-setup.svelte.ts  (.svelte.ts is required for $state)
import { sessionState } from '../auth/auth-state.svelte';
import { prepareKeysPayload } from './key-bundle';
import { getKeys, saveKeys } from './keys-api';
import { accountKeyStore } from './keys-store';
import { isKek, setAccountKeyObj, getAccountKeyObj, initLocalAccountKeyObj, setCachedKeys } from './keyring';
import { unlockAccountKey } from './accountKey-unlock';
import type { Keys } from './keys-types';

export type KeysStep =
	| 'idle'
	| 'fetching' // GET /keys/me
	| 'creating' // first time: generating keys (takes the kek)
	| 'uploading' // first time: POST /keys/me
	| 'unlocking' // returning user: decrypting accountKey (takes the kek)
	| 'done'
	| 'failed';

export type KeysFailure = 'noAuth' | 'noKek' | 'fetching' | 'creating' | 'uploading' | 'unlocking';

/** Reactive state for the /keys page: `step` drives the spinner, `failedAt` the error message. */
export const keysStep = $state<{
	step: KeysStep;
	failedAt: KeysFailure | null;
	error: Error | null;
}>({ step: 'idle', failedAt: null, error: null });

let inflight: Promise<boolean> | null = null;

/** Resolves true on success. Details live in `keysStep`. Concurrent calls share one run. */
export function setupKeys(): Promise<boolean> {
	inflight ??= run().finally(() => {
		inflight = null;
	});
	return inflight;
}

/** Call on sign-out or when leaving the page. */
export function resetKeysStep(): void {
	keysStep.step = 'idle';
	keysStep.failedAt = null;
	keysStep.error = null;
}

function fail(at: KeysFailure, error?: unknown): false {
	keysStep.step = 'failed';
	keysStep.failedAt = at;
	keysStep.error = error instanceof Error ? error : error ? new Error(String(error)) : null;
	return false;
}

async function run(): Promise<boolean> {
	keysStep.failedAt = null;
	keysStep.error = null;

	await initLocalAccountKeyObj();
	const existingAccKeyObj = getAccountKeyObj();

	const userId = sessionState.authStore?.data?.user.id;
	if (!userId) return fail('noAuth');

	keysStep.step = 'fetching';
	const savedKeys = await getKeys();

	if (savedKeys instanceof Error) return fail('fetching', savedKeys);

	if (!isKek()) {
		if (savedKeys.boxPub && existingAccKeyObj) {
			keysStep.step = 'done';
			sessionState.keysReady = true
			setCachedKeys(savedKeys)
			return true;
		}
		return fail('noKek');
	}

	let accountKeyObj: CryptoKey;
	let cachedKeys: Keys;

	if (savedKeys.boxPub) {
		// Returning user: unlock
		keysStep.step = 'unlocking';
		try {
			const res = await unlockAccountKey(savedKeys.encAccountKey, savedKeys.accountKeyIv);
			if (!res.ok) return fail('unlocking', res.error);
			accountKeyObj = res.accountKeyObj;
			cachedKeys = savedKeys
		} catch (e) {
			return fail('unlocking', e);
		}
	} else {
		// First time: create, then upload
		keysStep.step = 'creating';
		let prepared: Awaited<ReturnType<typeof prepareKeysPayload>>;
		try {
			prepared = await prepareKeysPayload();
		} catch (e) {
			return fail('creating', e);
		}
		const { accountKeyObj: newKey, ...payload } = prepared;

		keysStep.step = 'uploading';
		const uploaded = await saveKeys({ userId, ...payload });
		if (uploaded instanceof Error) return fail('uploading', uploaded);
		accountKeyObj = newKey;
		cachedKeys = uploaded
	}

	// Reached only when the server holds the wrapped key, so a failed upload
	// can never leave an unrecoverable key in memory or Dexie.
	setAccountKeyObj(accountKeyObj);
	setCachedKeys(cachedKeys)

	if (sessionState.isLocalSessionAllowed) {
		try {
			await accountKeyStore.save(userId, accountKeyObj);
		} catch {
			// best effort: a missing Dexie row just means "unlock again" next time
		}
	}

	keysStep.step = 'done';
	sessionState.keysReady = true
	return true;
}

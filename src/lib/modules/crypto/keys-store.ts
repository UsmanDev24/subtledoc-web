// account-key-store.ts
import { db } from '../dexie/db';

const ROW_ID = 'current' as const;

/**
 * Persists the accountKey (a non-extractable CryptoKey) in IndexedDB via Dexie.
 *
 * Persisting is opt-in ("remember this device"). Call clear() on logout.
 * A missing or unreadable row always means "unlock again", never a hard error.
 */
class AccountKeyStore {
	/** Save the key for a user. Throws if the key is extractable or storage fails. */
	async save(userId: string, accountKey: CryptoKey): Promise<void> {
		if (!userId) throw new Error('AccountKeyStore.save: userId is required');
		if (!(accountKey instanceof CryptoKey)) {
			throw new Error('AccountKeyStore.save: accountKey must be a CryptoKey');
		}
		if (accountKey.extractable) {
			// Refuse to persist a key whose raw bytes JS can read.
			throw new Error('AccountKeyStore.save: accountKey must be non-extractable');
		}

		await db.accountKey.put({
			id: ROW_ID,
			userId,
			accountKey,
			createdAt: Date.now()
		});
	}

	/**
	 * Get the stored key for this user, or null if none.
	 * A row belonging to a different user is deleted and null is returned.
	 */
	async get(userId: string): Promise<CryptoKey | null> {
		try {
			const row = await db.accountKey.get(ROW_ID);
			if (!row) return null;

			if (row.userId !== userId || !(row.accountKey instanceof CryptoKey)) {
				await this.clear();
				return null;
			}
			return row.accountKey;
		} catch {
			// Storage evicted, blocked (private mode), or corrupted: treat as "not stored".
			return null;
		}
	}
	async getLocalSession() {
		return db.localSession.get("current")
	}
	/** True if a usable key is stored for this user. */
	async has(userId: string): Promise<boolean> {
		return (await this.get(userId)) !== null;
	}

	/** Delete the stored key. Safe to call repeatedly; never throws. */
	async clear(): Promise<void> {
		try {
			await db.accountKey.clear();
		} catch {
			// nothing to do
		}
	}
}

export const accountKeyStore = new AccountKeyStore();

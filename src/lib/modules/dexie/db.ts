// db.ts
import { Dexie, type EntityTable } from 'dexie';

interface PendingSignup {
	id: 'current';
	email: string;
	createdAt: number;
	lastResendAt?: number;
}

interface LocalSession {
	id: 'current';
	userId: string;
	email?: string;
}

interface StoredAccountKey {
	id: 'current';
	userId: string; // bind to the account so a stale key is never used for another user
	accountKey: CryptoKey;
	createdAt: number;
}

const db = new Dexie('subtledoc') as Dexie & {
	pendingSignup: EntityTable<PendingSignup, 'id'>;
	localSession: EntityTable<LocalSession, 'id'>;
	accountKey: EntityTable<StoredAccountKey, 'id'>;
};

db.version(1).stores({
	pendingSignup: 'id',
	localSession: 'id',
	accountKey: 'id'
});

export type { PendingSignup, LocalSession, StoredAccountKey };
export { db };

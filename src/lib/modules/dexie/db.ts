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

const db = new Dexie('subtledoc') as Dexie & {
	pendingSignup: EntityTable<PendingSignup, 'id'>;
	localSession: EntityTable<LocalSession, 'id'>;
};

// Schema declaration:
db.version(1).stores({
	pendingSignup: 'id',
	localSession: 'id'
});

export type { PendingSignup, LocalSession };
export { db };

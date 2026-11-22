import { type SessionStore, authClient } from '#lib/modules/auth/auth-client.js';
import { accountKeyStore } from '../crypto';

import { db, type LocalSession, type PendingSignup } from '../dexie/db';

export async function getLocalSession() {
	return db.localSession.get('current');
}
export async function setLocalSession(userId: string, email: string) {
	return db.localSession.put({ id: 'current', email, userId });
}

export async function getPendingSignup() {
	return db.pendingSignup.get('current');
}
export async function setPendingSignup(email: string) {
	await db.pendingSignup.put({
		id: 'current',
		email,
		createdAt: Date.now(),
		lastResendAt: Date.now()
	});
	pendingSignupState.pendingSignup = await getPendingSignup();
}
export async function updatePendingSignupLastResend(email: string) {
	const current = await db.pendingSignup.get('current');
	if (current) {
		return db.pendingSignup.update('current', {
			lastResendAt: Date.now()
		});
	} else return setPendingSignup(email);
}
export async function clearPendingSignup() {
	await db.pendingSignup.delete('current');
	pendingSignupState.pendingSignup = undefined;
}

export async function clearLocalSession() {
	await accountKeyStore.clear()
	await db.localSession.delete('current');
}

const pendingSignupState = $state<{ pendingSignup: PendingSignup | undefined }>({
	pendingSignup: undefined
});

const localSessionState = $state<{
	localSession: LocalSession | undefined;
	isAllowed: boolean;
	initialized: boolean;
}>({
	localSession: undefined,
	isAllowed: true,
	initialized: false
});
const authState = $state<{ store: SessionStore | null }>({ store: null });
const keysState = $state<{ready: boolean}>({ready: false})

export const sessionState = {
	get exists() {
		return !localSessionState.initialized || !!localSessionState.localSession;
	},
	get localSession() {
		return localSessionState.localSession;
	},
	get pendingSignup() {
		return pendingSignupState.pendingSignup;
	},
	get authStore() {
		return authState.store;
	},
	get isAuthenticated() {
		return !!authState.store?.data?.user?.id;
	},
	get loading() {
		return !localSessionState.initialized || authState.store === null || authState.store.isPending;
	},
	get keysReady() {
		return keysState.ready
	},
	set keysReady(ready: boolean) {
		keysState.ready  = ready
	},
	allowLocalSession(allow: boolean) {
		localSessionState.isAllowed = allow;
	},
	get isLocalSessionAllowed () {
		return localSessionState.isAllowed
	},
	initialDashRedirect: false
};

export async function initLocalSessionState() {
	try {
		localSessionState.localSession = await getLocalSession();
		pendingSignupState.pendingSignup = await getPendingSignup();
	} catch (error) {
		console.error(error);
	} finally {
		localSessionState.initialized = true;
	}
}

export function sessionSubscribe() {
	const session = authClient.useSession();
	const unsubscribe = session.subscribe(async (value) => {
		authState.store = value;
		const user = value.data?.user;
		if (!value.isPending && !user) {
			await clearLocalSession();
			localSessionState.localSession = await getLocalSession();
		} else if (user) {
			if (localSessionState.isAllowed) await setLocalSession(user.id, user.email);
			localSessionState.localSession = await getLocalSession();
		}
	});
	return unsubscribe; // cleans up on component destroy
}

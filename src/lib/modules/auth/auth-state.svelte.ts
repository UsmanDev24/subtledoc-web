import { type SessionStore, authClient } from '#lib/modules/auth/auth-client.js';

import { db, type LocalSession } from '../dexie/db';

export async function getLocalSession() {
	return db.localSession.get('current');
}
export async function setLocalSession(userId: string, email: string) {
	return db.localSession.put({id: "current", email, userId})
}

export async function clearLocalSession() {
	await db.localSession.delete('current');
}

const localSessionState = $state<{ localSession: LocalSession | undefined; initialized: boolean }>({
	localSession: undefined,
	initialized: false
});
const authState = $state<{ store: SessionStore | null }>({ store: null });

export const sessionState = {
	get exists() {
		return !localSessionState.initialized || !!localSessionState.localSession;
	},
	get localSession() {
		return localSessionState.localSession;
	},
	get authStore() {
		return authState.store;
	},
	get isAuthenticated() {
		return !!authState.store?.data?.user?.id;
	},
	get loading() {
		return (
			!localSessionState.initialized  || authState.store === null || authState.store.isPending
		);
	},
	initialDashRedirect: false
};

export async function initLocalSessionState() {
	try {
		localSessionState.localSession = await getLocalSession()
	} catch (error) {
		console.error(error)
	} finally {
		localSessionState.initialized = true;
	}
}

export function sessionSubscribe() {
	const session = authClient.useSession();
	const unsubscribe = session.subscribe( async (value) => {
		authState.store = value;
		const user = value.data?.user
		if (!value.isPending && !user ) {
			await clearLocalSession()
			localSessionState.localSession = await getLocalSession()
		} else if (user) {
			await setLocalSession(user.id, user.email)
			localSessionState.localSession = await getLocalSession()
		}
	});
	return unsubscribe; // cleans up on component destroy
}

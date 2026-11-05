import { type SessionStore } from '#lib/modules/auth/auth-client.ts';

export const authState = $state<{ sessionStore: SessionStore | null }>({ sessionStore: null });

type SessionHintState = {
	exists: boolean;
	initialDashRedirect: boolean;
};

export const sessionHintState = $state<SessionHintState>({
	exists: true,
	initialDashRedirect: false
});

const sessionLoadingState = $derived(
	sessionHintState.exists && (authState.sessionStore === null || authState.sessionStore?.isPending)
);

export function isSessionLoading() {
	return sessionLoadingState;
}

export function initSessionHint() {
	if (typeof window !== 'undefined') {
		const hint = localStorage.getItem('session-hint');
		sessionHintState.exists = hint === 'true';
	}
}

export function updateSessionHint(isExist: boolean) {
	sessionHintState.exists = isExist;

	if (typeof window !== 'undefined') {
		if (isExist) {
			localStorage.setItem('session-hint', 'true');
		} else {
			localStorage.setItem('session-hint', 'false');
		}
	}
}

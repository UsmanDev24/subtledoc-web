import {
	createAuthClient,
	type StripEmptyObjects,
	type BetterFetchError
} from 'better-auth/svelte';
import { emailOTPClient } from 'better-auth/client/plugins';
import { safeFetch } from '#lib/utils.js';
const API_URL = import.meta.env.VITE_API_URL;

export const authClient = createAuthClient({
	baseURL: import.meta.env.VITE_API_URL,
	basePath: '/api/v1/auth',
	plugins: [emailOTPClient()]
});

export async function verifyPassword(password: string) {
	const [error, data] = await safeFetch<{success: boolean}>(`${API_URL}/api/v1/users/me/verify-password`, {
		credentials: 'include',
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({ password })
	});
	if (error) return error
	return data
}

export async function handleSignOut() {
	await authClient.signOut({
		callbackURL: window.location.origin
	});
}

export async function handleVerifyEmail(email: string, otp: string) {
	return await authClient.emailOtp.verifyEmail({
		email,
		otp
	});
}

export async function handleReqEmailVefication(email: string) {
	return await authClient.emailOtp.sendVerificationOtp({
		email,
		type: 'email-verification'
	});
}

export async function googleSignUp() {
	return await authClient.signIn.social({
		provider: 'google',
		callbackURL: window.location.origin
	});
}

export async function emailSignUp(input: {
	email: string;
	password: string;
	name: string;
	turnstileToken?: string;
}) {
	return await authClient.signUp.email({
		email: input.email,
		password: input.password,
		name: input.name,
		image: '',
		fetchOptions: {
			headers: {
				'x-captcha-response': input.turnstileToken
			}
		}
	});
}
export async function emailSignIn(
	email: string,
	password: string,
	turnstileToken?: string,
	rememberMe: boolean = true
) {
	return await authClient.signIn.email({
		email,
		password,
		rememberMe,
		fetchOptions: {
			headers: {
				'x-captcha-response': turnstileToken
			}
		}
	});
}

export async function deleteAccount() {
	return await authClient.deleteUser({
		callbackURL: window.location.origin
	});
}

type SessionQueryParams = {
	disableCookieCache?: boolean | undefined;
	disableRefresh?: boolean | undefined;
};
export type SessionStore = {
	data: {
		user: StripEmptyObjects<{
			id: string;
			createdAt: Date;
			updatedAt: Date;
			email: string;
			emailVerified: boolean;
			name: string;
			image?: string | null | undefined;
		}>;
		session: StripEmptyObjects<{
			id: string;
			createdAt: Date;
			updatedAt: Date;
			userId: string;
			expiresAt: Date;
			token: string;
			ipAddress?: string | null | undefined;
			userAgent?: string | null | undefined;
		}>;
	} | null;
	error: BetterFetchError | null;
	isPending: boolean;
	isRefetching: boolean;
	refetch: (
		queryParams?:
			| {
					query?: SessionQueryParams;
			  }
			| undefined
	) => Promise<void>;
};

export type AuthData = {
	user: typeof authClient.$Infer.Session.user;
	session: typeof authClient.$Infer.Session.session;
};

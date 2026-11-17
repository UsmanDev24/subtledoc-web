<script lang="ts">
	import { untrack } from 'svelte';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { FieldGroup, Field, FieldLabel } from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import LoadingScreen from '#lib/components/loading-screen.svelte';
	import {
		Loader,
		Eye,
		EyeOff,
		KeyRound,
		GalleryVerticalEndIcon,
		ShieldCheckIcon
	} from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { useId } from 'bits-ui';
	import { verifyPassword } from '#lib/modules/auth/auth-client.js';
	import { sessionState } from '../../auth/auth-state.svelte';
	import { deriveKeys, clearKek } from '../keyring';
	import { keysStep, setupKeys, type KeysStep } from '../key-setup.svelte';

	// The password is re-verified with the server because unlocking keys is a sensitive operation.
	let { onDone }: { onDone?: () => void } = $props();

	const id = useId();
	let showPassword = $state(false);
	let isDeriving = $state(false);

	const userId = $derived(sessionState.authStore?.data?.user.id);
	// Always the account email from the session, never typed: it is the KDF salt,
	// so a typo here would derive the wrong key.
	const email = $derived(sessionState.authStore?.data?.user.email ?? '');

	// Run the setup as soon as a session exists (also when the session loads late).
	$effect(() => {
		if (userId) {
			untrack(() => {
				setupKeys();
			});
		}
	});

	// Tell the parent. Also fires on mount if the step is already 'done'.
	$effect(() => {
		if (keysStep.step === 'done') {
			untrack(() => onDone?.());
		}
	});

	type View = 'working' | 'unlock' | 'retry';

	const view = $derived.by((): View => {
		const { step, failedAt } = keysStep;
		if (step !== 'failed') return 'working'; // includes 'done' for the instant before the parent swaps us out
		if (failedAt === 'fetching') return 'retry'; // kek still held, retry is enough
		if (failedAt === 'noAuth') return 'working'; // session still loading, the effect retries
		return 'unlock'; // noKek, or the kek was used up (creating, uploading, unlocking)
	});

	const title = 'Unlock your documents';

	const stepLabels: Partial<Record<KeysStep, string>> = {
		fetching: 'Checking your keys…',
		creating: 'Creating your encryption keys…',
		uploading: 'Saving your keys…',
		unlocking: 'Unlocking your documents…'
	};
	const stepLabel = $derived(stepLabels[keysStep.step] ?? 'Preparing your workspace…');

	// noKek is not an error: it is the normal locked state, so no message.
	// The password was already verified, so an 'unlocking' failure is not a wrong password.
	const errorMessage = $derived.by(() => {
		switch (keysStep.failedAt) {
			case 'unlocking':
				return "Couldn't unlock your documents. Enter your password to try again.";
			case 'creating':
			case 'uploading':
				return "Couldn't finish setting up your keys. Enter your password to try again.";
			case 'fetching':
				return "Couldn't reach the server. Check your connection and retry.";
			default:
				return null;
		}
	});

	/** Empty the field and fire `input` so any bound component state is emptied too. */
	function clearPasswordField(form: HTMLFormElement) {
		const el = form.elements.namedItem('password');
		if (el instanceof HTMLInputElement) {
			el.value = '';
			el.dispatchEvent(new Event('input', { bubbles: true }));
		}
	}

	async function handleUnlock(e: SubmitEvent) {
		e.preventDefault();
		if (isDeriving) return;
		if (!email) {
			toast.error('Your session is not ready yet. Try again in a moment.');
			return;
		}

		// Read synchronously: currentTarget is gone after the first await.
		const form = e.currentTarget as HTMLFormElement;
		const password = String(new FormData(form).get('password') ?? '');
		clearPasswordField(form); // gone from the DOM before the slow Argon2id runs

		isDeriving = true;
		try {
			const authKey = await deriveKeys(email, password); // Argon2id, stores the dataKek for setupKeys
			const result = await verifyPassword(authKey);

			if (result instanceof Error) {
				toast.error(result.message);
			} else if (!result.success) {
				toast.error('Incorrect password. Try again.');
			} else {
				await setupKeys(); // progress and failures show up in keysStep
			}
		} catch {
			toast.error("Couldn't process your password. Try again.");
		} finally {
			isDeriving = false;
			clearKek()
		}
	}

	// TODO: replace with real navigation once these pages exist
	function comingSoon() {
		toast.info('Coming soon');
	}
</script>

{#if view === 'working'}
	<LoadingScreen label={stepLabel} />
{:else}
	<div
		class="flex min-h-dvh flex-col items-center justify-center bg-muted/50 p-4 pb-6 md:p-10 lg:p-16"
	>
		<!-- Single panel on every screen size -->
		<div
			class="w-full max-w-md rounded-2xl border-border bg-background p-6 text-foreground shadow-xs sm:px-8 sm:py-8 md:border"
		>
			<!-- Logo -->
			<div class="flex justify-center pb-6">
				<a
					href={resolve('/(public)')}
					class="flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
				>
					<div
						class="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"
					>
						<GalleryVerticalEndIcon class="size-4" />
					</div>
					<span class="text-lg">SubtleDoc</span>
				</a>
			</div>

			<!-- Header -->
			<div class="flex flex-col items-center gap-1.5 pb-6 text-center">
				<div
					class="mx-auto mb-1 flex size-12 items-center justify-center rounded-full bg-muted text-primary"
				>
					<KeyRound class="size-6" />
				</div>
				<h1 class="text-2xl font-bold tracking-tight">{title}</h1>
				{#if view === 'unlock'}
					<p class="text-sm text-balance text-muted-foreground">
						Confirm your password to unlock your encrypted documents. It never leaves this device.
					</p>
				{/if}
			</div>

			{#if view === 'retry'}
				<div class="flex flex-col items-center gap-4 text-center">
					<p class="text-sm text-destructive" role="alert">{errorMessage}</p>
					<Button type="button" class="h-10 w-full font-medium" onclick={() => setupKeys()}>
						Retry
					</Button>
				</div>
			{:else}
				<form onsubmit={handleUnlock}>
					<FieldGroup class="gap-4 sm:gap-5">
						<!-- Visually hidden, but still in the form so password managers pair the password
						     with the right account. type="hidden" / display:none would be ignored by them. -->
						<input
							type="email"
							value={email}
							readonly
							tabindex="-1"
							aria-hidden="true"
							autocomplete="username"
							class="sr-only"
						/>

						<Field>
							<FieldLabel for="password-{id}">Password</FieldLabel>
							<div class="relative">
								<Input
									id="password-{id}"
									name="password"
									type={showPassword ? 'text' : 'password'}
									autocomplete="current-password"
									required
									autofocus
									class="h-10 pr-10"
								/>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									class="absolute top-0 right-0 h-full px-3 text-muted-foreground hover:bg-transparent hover:text-foreground"
									onclick={() => (showPassword = !showPassword)}
								>
									{#if showPassword}
										<EyeOff class="h-4 w-4" />
									{:else}
										<Eye class="h-4 w-4" />
									{/if}
									<span class="sr-only">Toggle password visibility</span>
								</Button>
							</div>
						</Field>

						{#if errorMessage}
							<p class="text-sm text-destructive" role="alert">{errorMessage}</p>
						{/if}

						<Field>
							<Button type="submit" disabled={isDeriving} class="h-10 w-full font-medium">
								{#if isDeriving}
									<Loader class="mr-2 h-4 w-4 animate-spin" />
									Unlocking...
								{:else}
									Unlock
								{/if}
							</Button>
						</Field>

						<!-- Dummy buttons: pages come later -->
						<div class="flex flex-col items-center gap-1">
							<Button type="button" variant="link" size="sm" onclick={comingSoon}>
								Forgot password?
							</Button>
							<Button type="button" variant="link" size="sm" onclick={comingSoon}>
								Signed up with Google? Set up a password
							</Button>
						</div>
					</FieldGroup>
				</form>
			{/if}

			<!-- Encryption note (replaces the left panel's highlight card) -->
			<div class="mt-6 flex items-start gap-3 rounded-xl border border-border/70 bg-muted/40 p-3.5">
				<div
					class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-background"
				>
					<ShieldCheckIcon class="size-4 text-primary" />
				</div>
				<p class="text-sm leading-snug text-muted-foreground">
					Your docs are end-to-end encrypted. Only you can read them, not even us.
				</p>
			</div>

			<!-- Footer tagline -->
			<div class="pt-6 text-center text-sm text-muted-foreground">
				Private by design &bull; Built for speed
			</div>
		</div>
	</div>
{/if}

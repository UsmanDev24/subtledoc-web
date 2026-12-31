<script lang="ts">
	import * as Card from '#lib/components/ui/card/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import {
		FieldGroup,
		Field,
		FieldLabel,
		FieldDescription,
		FieldSeparator
	} from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { cn } from '#lib/utils.js';
	import type { HTMLAttributes } from 'svelte/elements';
	import { googleSignUp, emailSignUp } from '#lib/modules/auth/auth-client.js';
	import { Loader, Eye, EyeOff, UserPlus } from 'lucide-svelte';
	import { toast } from 'svelte-sonner';
	import { resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { useId } from 'bits-ui';

	import Turnstile from './turnstile.svelte';
	import { setPendingSignup } from '../auth-state.svelte';
	import { authKeyForSignUp } from '#lib/modules/crypto/index.js';

	const enableTurnstile = !!import.meta.env.VITE_TURNSTILE_SITE_KEY
	let turnstileToken = $state('');
	let capchaRender = $state(0);
	let { class: className, ...restProps }: HTMLAttributes<HTMLDivElement> = $props();

	// Name, email and both passwords are NOT state: the inputs are uncontrolled
	// and read via FormData on submit.
	let isSubmitting = $state(false);
	let isGoogleLoading = $state(false);

	let showPassword = $state(false);
	let showConfirmPassword = $state(false);

	function togglePassword() {
		showPassword = !showPassword;
	}

	function toggleConfirmPassword() {
		showConfirmPassword = !showConfirmPassword;
	}

	/** Empty the secret fields and fire `input` so any bound component state is emptied too. */
	function clearSecretFields(form: HTMLFormElement) {
		for (const field of ['password', 'confirmPassword']) {
			const el = form.elements.namedItem(field);
			if (el instanceof HTMLInputElement) {
				el.value = '';
				el.dispatchEvent(new Event('input', { bubbles: true }));
			}
		}
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (isSubmitting) return;

		// Read synchronously: currentTarget is gone after the first await.
		const form = e.currentTarget as HTMLFormElement;
		const data = new FormData(form);
		const name = String(data.get('name') ?? '').trim();
		const email = String(data.get('email') ?? '')
			.trim()
			.toLowerCase();
		const password = String(data.get('password') ?? '');
		const confirmPassword = String(data.get('confirmPassword') ?? '');

		if (password !== confirmPassword) {
			toast.error('Confirm password does not match');
			return; // fields untouched so the user can fix the typo
		}
		clearSecretFields(form); // gone from the DOM before the slow Argon2id runs

		isSubmitting = true;
		try {
			const authKey = await authKeyForSignUp(email, password);
			const { error } = await emailSignUp({
				name,
				email,
				password: authKey,
				turnstileToken
			});
			if (error) {
				capchaRender++;
				toast.error(error.message ?? "Couldn't create your account. Try again.");
				return;
			}
			await setPendingSignup(email);
			goto(resolve('/(public)/(auth)/sign-up/verify-email'));
		} catch (error: any) {
			toast.error(error.message ?? "Couldn't create your account. Try again.");
			capchaRender++;
		} finally {
			isSubmitting = false;
			turnstileToken = '';
		}
	}

	async function handleGoogleSignUp() {
		isGoogleLoading = true;
		try {
			const { error } = await googleSignUp();
			if (error) {
				toast.error(error.message ?? 'Failed to sign up using Google');
			}
		} catch (error: any) {
			toast.error(error.message ?? 'Failed to sign up using Google');
		} finally {
			isGoogleLoading = false;
		}
	}

	const id = useId();
</script>

<!-- src/routes/sign-up/SignUpForm.svelte -->

<div class={cn('mx-auto flex w-full max-w-md flex-col gap-4 sm:gap-6', className)} {...restProps}>
	<Card.Root class="w-full overflow-hidden border-0 p-0 shadow-none ring-0">
		<Card.Content class="border-0 bg-background p-0">
			<form class="p-0 sm:p-4" onsubmit={handleSubmit}>
				<FieldGroup class="gap-4 sm:gap-5">
					<!-- Form Header -->
					<div class="flex flex-col items-center gap-1.5 text-center">
						<div
							class="mx-auto mb-1 flex size-12 items-center justify-center rounded-full bg-muted text-primary"
						>
							<UserPlus class="size-6" />
						</div>
						<h1 class="text-2xl font-bold tracking-tight">Create your account</h1>
						<p class="text-sm text-balance text-muted-foreground">
							Fill in the form below to create your Docs account
						</p>
					</div>

					<!-- Full Name Field -->
					<Field>
						<FieldLabel for="name-{id}">Full Name</FieldLabel>
						<Input
							id="name-{id}"
							name="name"
							type="text"
							autocomplete="name"
							placeholder="John Doe"
							required
							class="h-10"
						/>
					</Field>

					<!-- Email Field -->
					<Field>
						<FieldLabel for="email-{id}">Email</FieldLabel>
						<Input
							id="email-{id}"
							name="email"
							type="email"
							autocomplete="username"
							placeholder="m@example.com"
							required
							class="h-10"
						/>
					</Field>

					<!-- Password Field -->
					<Field>
						<FieldLabel for="password-{id}">Password</FieldLabel>
						<div class="relative">
							<Input
								id="password-{id}"
								name="password"
								type={showPassword ? 'text' : 'password'}
								autocomplete="new-password"
								required
								class="h-10 pr-10"
							/>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								class="absolute top-0 right-0 h-full px-3 text-muted-foreground hover:bg-transparent hover:text-foreground"
								onclick={togglePassword}
							>
								{#if showPassword}
									<EyeOff class="h-4 w-4" />
								{:else}
									<Eye class="h-4 w-4" />
								{/if}
								<span class="sr-only">Toggle password visibility</span>
							</Button>
						</div>
						<FieldDescription class="text-xs text-muted-foreground">
							Must be at least 8 characters long.
						</FieldDescription>
					</Field>

					<!-- Confirm Password Field -->
					<Field>
						<FieldLabel for="confirm-password-{id}">Confirm Password</FieldLabel>
						<div class="relative">
							<Input
								id="confirm-password-{id}"
								name="confirmPassword"
								type={showConfirmPassword ? 'text' : 'password'}
								autocomplete="new-password"
								required
								class="h-10 pr-10"
							/>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								class="absolute top-0 right-0 h-full px-3 text-muted-foreground hover:bg-transparent hover:text-foreground"
								onclick={toggleConfirmPassword}
							>
								{#if showConfirmPassword}
									<EyeOff class="h-4 w-4" />
								{:else}
									<Eye class="h-4 w-4" />
								{/if}
								<span class="sr-only">Toggle confirm password visibility</span>
							</Button>
						</div>
					</Field>
					{#if enableTurnstile}
						{#key capchaRender}
							<Field class="mx-auto w-fit">
								<Turnstile bind:token={turnstileToken} />
							</Field>
						{/key}
					{/if}

					<!-- Submit Button -->
					<Field>
						<Button
							disabled={isSubmitting || enableTurnstile && !turnstileToken}
							type="submit"
							class="h-10 w-full font-medium"
						>
							{#if isSubmitting}
								<Loader class="mr-2 h-4 w-4 animate-spin" />
								Creating Account...
							{:else}
								Create Account
							{/if}
						</Button>
					</Field>

					<FieldSeparator class="my-1 *:data-[slot=field-separator-content]:bg-card sm:my-2">
						Or continue with
					</FieldSeparator>

					<!-- Google Social Auth Button -->
					<Field>
						<Button
							variant="outline"
							type="button"
							class="h-10 w-full gap-2 font-medium"
							disabled={isGoogleLoading}
							onclick={handleGoogleSignUp}
						>
							{#if isGoogleLoading}
								<Loader class="h-4 w-4 animate-spin" />
							{:else}
								<img class="h-4 w-4" src="/assets/images/google.svg" alt="Google Logo" />
							{/if}
							Continue with Google
						</Button>
					</Field>

					<!-- Footer Redirect -->
					<FieldDescription class="text-center text-xs sm:text-sm">
						Already have an account?
						<a
							href={resolve('sign-in')}
							class="font-medium underline underline-offset-4 hover:text-primary"
						>
							Sign in
						</a>
					</FieldDescription>
				</FieldGroup>
			</form>
		</Card.Content>
	</Card.Root>

	<!-- Legal Notice -->
	<FieldDescription class="px-4 text-center text-xs text-muted-foreground">
		By clicking continue, you agree to our
		<a href="#top" class="underline underline-offset-2 hover:text-foreground">Terms of Service</a>
		and
		<a href="#top" class="underline underline-offset-2 hover:text-foreground">Privacy Policy</a>.
	</FieldDescription>
</div>

<script lang="ts">
	import GalleryVerticalEndIcon from '@lucide/svelte/icons/gallery-vertical-end';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import LockKeyholeIcon from '@lucide/svelte/icons/lock-keyhole';
	import SparklesIcon from '@lucide/svelte/icons/sparkles';

	import SignInForm from '#lib/modules/auth/components/sign-in-form.svelte';
	import { resolve } from '$app/paths';
	import Loader2Icon from '@lucide/svelte/icons/loader-2';
	import { sessionState } from '#lib/modules/auth/auth-state.svelte.js';
	import { goto } from '$app/navigation';
	import { CircleCheckIcon } from 'lucide-svelte';

	const REDIRECT_DELAY_MS = 2000;
	let initialCheck = $state(false);
	const showOverlay = $derived(
		(!initialCheck && sessionState.loading) || (sessionState.isAuthenticated && !initialCheck)
	);

	$effect(() => {
		if (!sessionState.loading && !sessionState.isAuthenticated) initialCheck = true;
		if (!sessionState.isAuthenticated) return;
		const timer = setTimeout(() => goto(resolve('/(app)/dashboard')), REDIRECT_DELAY_MS);
		return () => clearTimeout(timer);
	});
</script>

<svelte:head>
	<title>Sign in | SubtleDoc</title>
</svelte:head>

{#if showOverlay}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
		role="dialog"
		aria-modal="true"
		aria-live="polite"
		aria-labelledby="auth-check-title"
	>
		<div
			class="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-background p-6 text-center shadow-lg"
		>
			{#if sessionState.loading}
				<div
					class="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-primary"
				>
					<Loader2Icon class="size-6 animate-spin" />
				</div>
				<div class="space-y-1">
					<h2 id="auth-check-title" class="text-lg font-semibold text-foreground">
						Checking your session…
					</h2>
					<p class="text-sm text-muted-foreground">Please wait a moment.</p>
				</div>
			{:else}
				<div
					class="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-primary"
				>
					<CircleCheckIcon class="size-6" />
				</div>
				<div class="space-y-1">
					<h2 id="auth-check-title" class="text-lg font-semibold text-foreground">
						You're already logged in
					</h2>
					<p class="text-sm text-muted-foreground">Redirecting you to your workspace…</p>
				</div>
			{/if}
		</div>
	</div>
{/if}
<div
	class="flex min-h-dvh flex-col items-center justify-center bg-muted/50 p-4 pb-6 md:p-10 lg:p-16"
>
	<div class="grid gap-0 rounded-2xl border-border text-foreground lg:grid-cols-2 lg:border">
		<!-- Left Side: Welcome Back Panel -->
		<div class="relative hidden flex-col justify-between overflow-hidden p-8 lg:flex lg:p-12">
			<!-- Ambient Background Glow -->
			<div
				class="pointer-events-none absolute -top-20 -right-20 size-80 rounded-full bg-primary/5 blur-3xl"
			></div>
			<div
				class="pointer-events-none absolute -bottom-20 -left-20 size-80 rounded-full bg-primary/5 blur-3xl"
			></div>

			<!-- Header Logo -->
			<a
				href={resolve('/(public)')}
				class="relative z-10 flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
			>
				<div
					class="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm"
				>
					<GalleryVerticalEndIcon class="size-4" />
				</div>
				<span class="text-lg">SubtleDoc</span>
			</a>

			<!-- Center Content -->
			<div class="relative z-10 my-auto max-w-md space-y-8 py-6">
				<div class="space-y-3">
					<div
						class="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-sm font-medium text-muted-foreground shadow-xs"
					>
						<SparklesIcon class="size-3.5 text-primary" />
						<span>Good to see you again</span>
					</div>
					<h1 class="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
						Welcome back.
					</h1>
					<p class="text-sm leading-relaxed text-muted-foreground">
						Your documents, ideas, and projects are right where you left them, waiting for you to
						pick things back up.
					</p>
				</div>

				<!-- Encryption Highlight Card -->
				<div
					class="flex items-start gap-3.5 rounded-xl border border-border/70 bg-background/70 p-3.5 shadow-2xs backdrop-blur-xs"
				>
					<div
						class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"
					>
						<ShieldCheckIcon class="size-4 text-primary" />
					</div>
					<div class="space-y-0.5">
						<h2 class="text-sm font-semibold text-foreground">
							Your docs are end-to-end encrypted
						</h2>
						<p class="text-sm leading-snug text-muted-foreground">
							Only you can read what you write. Nobody else, not even us, can access your documents.
						</p>
					</div>
				</div>

				<!-- Reassurance Card -->
				<div
					class="flex items-start gap-3.5 rounded-xl border border-border/70 bg-background/70 p-3.5 shadow-2xs backdrop-blur-xs"
				>
					<div
						class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"
					>
						<LockKeyholeIcon class="size-4 text-primary" />
					</div>
					<div class="space-y-0.5">
						<h2 class="text-sm font-semibold text-foreground">Safe and sound</h2>
						<p class="text-sm leading-snug text-muted-foreground">
							Sign in to unlock your workspace and continue right where you stopped.
						</p>
					</div>
				</div>
			</div>

			<!-- Footer Tagline -->
			<div class="relative z-10 text-sm text-muted-foreground">
				Private by design &bull; Built for speed
			</div>
		</div>

		<!-- Right Side: Auth Form Container -->
		<div
			class="my-auto flex flex-col justify-between rounded-2xl bg-background p-4 sm:px-8 sm:py-6 lg:rounded-l-none lg:px-10"
		>
			<!-- Mobile Logo Header -->
			<div class="flex justify-center pb-6 lg:hidden">
				<a
					href={resolve('/(public)')}
					class="flex items-center gap-2 font-semibold text-foreground"
				>
					<div
						class="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground"
					>
						<GalleryVerticalEndIcon class="size-4" />
					</div>
					<span>SubtleDoc</span>
				</a>
			</div>

			<div class="mx-auto w-full max-w-md">
				<SignInForm />
			</div>

			<!-- Mobile Footer -->
			<div class="pt-6 text-center text-sm text-muted-foreground lg:hidden">
				Private by design &bull; Built for speed
			</div>
		</div>
	</div>
</div>

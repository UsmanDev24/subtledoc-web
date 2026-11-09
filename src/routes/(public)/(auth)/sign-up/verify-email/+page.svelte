<script lang="ts">
	import GalleryVerticalEndIcon from '@lucide/svelte/icons/gallery-vertical-end';
	import ShieldCheckIcon from '@lucide/svelte/icons/shield-check';
	import MailCheckIcon from '@lucide/svelte/icons/mail-check';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import Loader2Icon from '@lucide/svelte/icons/loader-2';
	import CircleCheckIcon from '@lucide/svelte/icons/circle-check';
	import { resolve } from '$app/paths';
	import VerifyEmailForm from '#lib/modules/auth/components/verify-email-form.svelte';
	import { sessionState } from '#lib/modules/auth/auth-state.svelte.js';
	import { goto } from '$app/navigation';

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
	<title>Verify Email | SubtleDoc</title>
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
	class="flex min-h-dvh flex-col items-center justify-center bg-muted/50 p-4 pb-8 md:p-10 lg:p-16"
>
	<div
		class="grid min-h-dvh gap-0 rounded-2xl border-border text-foreground lg:grid-cols-2 lg:border"
	>
		<!-- Left Side: Hero panel -->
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
						<ShieldCheckIcon class="size-3.5 text-primary" />
						<span>Zero-Knowledge Architecture</span>
					</div>
					<h1 class="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
						One last step before you start writing.
					</h1>
					<p class="text-sm leading-relaxed text-muted-foreground">
						We verify your email so only you can recover your account. Your documents stay
						end-to-end encrypted, and we never see their contents.
					</p>
				</div>

				<div
					class="flex items-start gap-3.5 rounded-xl border border-border/70 bg-background/70 p-3.5 shadow-2xs backdrop-blur-xs"
				>
					<div
						class="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground"
					>
						<MailCheckIcon class="size-4 text-primary" />
					</div>
					<div class="space-y-0.5">
						<h2 class="text-sm font-semibold text-foreground">Check your inbox</h2>
						<p class="text-sm leading-snug text-muted-foreground">
							The code expires after a few minutes. If you can't find it, check your spam folder or
							request a new one.
						</p>
					</div>
				</div>
			</div>

			<!-- Footer Tagline -->
			<div class="relative z-10 text-sm text-muted-foreground">
				Private by design &bull; Built for speed
			</div>
		</div>

		<!-- Right Side: Verification Form -->
		<div
			class="my-auto flex flex-col h-full justify-between rounded-2xl bg-background p-4 sm:p-8 lg:rounded-l-none lg:p-10"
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

			<!-- Form Wrapper -->
			<div class="mx-auto w-full max-w-md sm:px-4">
				<VerifyEmailForm />

				<!-- Back link -->
				<div class="pt-6 text-center">
					<a
						href={resolve('/(public)/(auth)/sign-up')}
						class="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
					>
						<ArrowLeftIcon class="size-4" />
						Back to sign up
					</a>
				</div>
			</div>

			<!-- Mobile Footer -->
			<div class="pt-6 text-center text-sm text-muted-foreground lg:hidden">
				Private by design &bull; Built for speed
			</div>
		</div>
	</div>
</div>

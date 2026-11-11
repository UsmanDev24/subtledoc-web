<script lang="ts">
	import MailCheckIcon from '@lucide/svelte/icons/mail-check';
	import Loader2Icon from '@lucide/svelte/icons/loader-2';
	import { resolve } from '$app/paths';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as InputOTP from '#lib/components/ui/input-otp/index.js';
	import { handleVerifyEmail, handleReqEmailVefication } from '#lib/modules/auth/auth-client.js';
	import { toast } from 'svelte-sonner';
	import { goto } from '$app/navigation';
	import {
		updatePendingSignupLastResend,
		clearPendingSignup,
		sessionState
	} from '#lib/modules/auth/auth-state.svelte.js';

	const CODE_LENGTH = 6;

	let email = $derived.by(() => {
		let e = sessionState.pendingSignup?.email;
		return e ?? '';
	});
	let code = $state('');

	let isVerifying = $state(false);
	let isResending = $state(false);

	let resendCooldown = $state(60); // seconds remaining

	const canVerify = $derived(email.length > 0 && code.length === CODE_LENGTH && !isVerifying);
	const canResend = $derived(email.length > 0 && resendCooldown === 0 && !isResending);
	$effect(() => {
		if (resendCooldown <= 0) return;
		const timer = setTimeout(() => (resendCooldown -= 1), 1000);
		return () => clearTimeout(timer);
	});

	async function handleVerify(event: SubmitEvent) {
		event.preventDefault();
		try {
			const { error } = await handleVerifyEmail(email, code);
			isVerifying = true;
			if (error) {
				toast.error(error.message ?? 'Error');
			} else {
				toast.success('Email Verified');
				await clearPendingSignup();
				goto(resolve('/(app)/dashboard'));
			}
		} catch (error: any) {
			toast.error(error.message);
		} finally {
			isVerifying = false;
		}
	}

	async function handleResend() {
		try {
			const { error, data } = await handleReqEmailVefication(email);
			isResending = true;
			if (error) {
				toast.error(error.message ?? 'Error');
			} else if (data.success) {
				toast.success('Email Sent');
				await updatePendingSignupLastResend(email);
			}
		} catch (error: any) {
			toast.error(error.message);
		} finally {
			isResending = false;
		}
	}
</script>

<form class="space-y-8" onsubmit={handleVerify}>
	<!-- Heading -->
	<div class="space-y-2 text-center">
		<div
			class="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-primary"
		>
			<MailCheckIcon class="size-6" />
		</div>
		<h2 class="text-2xl font-bold tracking-tight text-foreground">Verify your email</h2>
		<p class="text-sm text-muted-foreground">
			Enter your email and the {CODE_LENGTH}-digit code we sent you.
		</p>
	</div>

	<!-- Email -->
	<div class="space-y-2">
		<Label for="email">Email</Label>
		<Input
			id="email"
			name="email"
			type="email"
			autocomplete="email"
			placeholder="you@example.com"
			bind:value={email}
			required
		/>
	</div>

	<!-- Verification code -->
	<div class="space-y-2">
		<Label for="code">Verification code</Label>
		<div class="flex justify-center">
			<InputOTP.Root id="code" maxlength={CODE_LENGTH} bind:value={code}>
				{#snippet children({ cells })}
					<InputOTP.Group>
						{#each cells as cell, i (i)}
							<InputOTP.Slot {cell} />
						{/each}
					</InputOTP.Group>
				{/snippet}
			</InputOTP.Root>
		</div>
	</div>

	<!-- Verify -->
	<Button type="submit" class="w-full" disabled={!canVerify}>
		{#if isVerifying}
			<Loader2Icon class="size-4 animate-spin" />
			Verifying…
		{:else}
			Verify email
		{/if}
	</Button>

	<!-- Resend -->
	<div class="text-center text-sm text-muted-foreground">
		Didn't get a code?
		<Button
			type="button"
			variant="link"
			class="h-auto p-0 align-baseline"
			disabled={!canResend}
			onclick={handleResend}
		>
			{#if isResending}
				Sending…
			{:else if resendCooldown > 0}
				Resend in {resendCooldown}s
			{:else}
				Resend code
			{/if}
		</Button>
	</div>
</form>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { X, ArrowLeft } from '@lucide/svelte';
	import DocTitleInput from './doc-title-input.svelte';

	interface Props {
		/** Editable on desktop only; on mobile the title lives above the editor. */
		title: string;
		isMobile: boolean;
		/** Label shown in the mobile header instead of the title. */
		mobileLabel: string;
		oncancel: () => void;
		/** Label of the back/cancel button. */
		backLabel?: string;
		/** false = view mode: the title is plain text and the back button uses an arrow on mobile. */
		editable?: boolean;
		/** Menu button(s), rendered before Cancel. */
		menu?: Snippet;
		/** Primary actions (save, panel toggle), rendered last. */
		actions?: Snippet;
	}

	let {
		title = $bindable(),
		isMobile,
		mobileLabel,
		oncancel,
		backLabel = 'Cancel',
		editable = true,
		menu,
		actions
	}: Props = $props();
</script>

<header class="relative z-50 shrink-0 bg-background {isMobile ? 'h-12 border-b' : 'h-14'}">
	{#if isMobile}
		<div class="flex h-full items-center gap-1 px-2">
			<Button variant="ghost" size="icon" class="h-8 w-8" onclick={oncancel}>
				{#if editable}
					<X class="h-4 w-4" />
				{:else}
					<ArrowLeft class="h-4 w-4" />
				{/if}
				<span class="sr-only">{backLabel}</span>
			</Button>
			<h1 class="min-w-0 flex-1 truncate px-1 text-sm font-medium text-muted-foreground">
				{mobileLabel}
			</h1>
			{@render menu?.()}
			{@render actions?.()}
		</div>
	{:else}
		<div class="mx-auto flex h-full w-full max-w-3xl items-center gap-2 px-4 sm:px-6">
			{#if editable}
				<DocTitleInput
					bind:value={title}
					class="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight"
				/>
			{:else}
				<h1 class="min-w-0 flex-1 truncate text-xl font-semibold tracking-tight">
					{title || 'Untitled document'}
				</h1>
			{/if}
			{@render menu?.()}
			<Button variant="ghost" size="sm" class="h-8 shrink-0" onclick={oncancel}>{backLabel}</Button>
			{@render actions?.()}
		</div>
	{/if}
</header>
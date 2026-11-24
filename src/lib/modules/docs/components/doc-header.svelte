<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { X, ArrowLeft } from '@lucide/svelte';
	import DocTitleInput from './doc-title-input.svelte';

	interface Props {
		/** Editable on desktop only; on mobile the title lives above the editor. */
		title: string;
		isMobile: boolean;
		/** Label shown in the mobile header instead of the title (ignored when `lead` is given). */
		mobileLabel?: string;
		/** Back/cancel handler. Omit it to hide the back button (e.g. when an app sidebar is shown). */
		oncancel?: () => void;
		/** Label of the back/cancel button. */
		backLabel?: string;
		/** false = view mode: the title is plain text and the back button uses an arrow on mobile. */
		editable?: boolean;
		/** Far left on both layouts, e.g. the button that opens the app sidebar. */
		start?: Snippet;
		/**
		 * Mobile only. Replaces the label with custom content, aligned to the left after
		 * the back button. Order: start, back, lead, actions, menu.
		 */
		lead?: Snippet;
		/** Menu button(s), rendered before Cancel. */
		menu?: Snippet;
		/** Primary actions (save, panel toggle), rendered last. */
		actions?: Snippet;
		/** Desktop only: replaces the title (input or text), e.g. a diff of the title. */
		titleDiff?: Snippet;
		/** Desktop only: rendered under the title. (On mobile it goes above the title, in the editor surface.) */
		tags?: Snippet;
	}

	let {
		title = $bindable(),
		isMobile,
		mobileLabel = '',
		oncancel,
		backLabel = 'Cancel',
		editable = true,
		start,
		lead,
		menu,
		actions,
		titleDiff,
		tags
	}: Props = $props();
</script>

<header class="relative z-50 shrink border-b bg-background {isMobile ? 'h-12' : 'min-h-14'}">
	{#if isMobile}
		<div class="flex h-full items-center gap-1 px-2">
			{@render start?.()}
			{#if oncancel}
				<Button variant="ghost" size="icon" class="h-9 w-9 shrink-0" onclick={oncancel}>
					{#if editable}
						<X class="h-4 w-4" />
					{:else}
						<ArrowLeft class="h-4 w-4" />
					{/if}
					<span class="sr-only">{backLabel}</span>
				</Button>
			{/if}
			{#if lead}
				<div class="flex min-w-0 flex-1 justify-start">{@render lead()}</div>
				{@render actions?.()}
				{@render menu?.()}
			{:else}
				<h1 class="min-w-0 flex-1 truncate px-1 text-sm font-medium text-muted-foreground">
					{mobileLabel}
				</h1>
				{@render menu?.()}
				{@render actions?.()}
			{/if}
		</div>
	{:else}
		<div
			class="mx-auto flex h-14 w-full items-center gap-2 px-4 {editable ? 'max-w-4xl sm:px-6' : ''}"
		>
			{@render start?.()}
			{#if titleDiff}
				<div class="min-w-0 flex-1">{@render titleDiff()}</div>
			{:else if editable}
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
			{#if oncancel}
				<Button variant="ghost" size="sm" class="h-8 shrink-0" onclick={oncancel}
					>{backLabel}</Button
				>
			{/if}
			{@render actions?.()}
		</div>
		{#if tags}
			<div class="mx-auto w-full px-4 pb-2 {editable ? 'max-w-4xl sm:px-6' : ''}">
				{@render tags()}
			</div>
		{/if}
	{/if}
</header>
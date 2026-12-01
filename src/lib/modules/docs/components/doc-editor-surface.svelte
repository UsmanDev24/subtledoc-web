<script lang="ts">
	import 'prosekit/extensions/page/style.css';
	import type { Snippet } from 'svelte';
	import type { Editor } from 'prosekit/core';
	import { DropIndicator } from 'prosekit/svelte/drop-indicator';
	import BlockHandle from '#lib/modules/prosekit/ui/block-handle.svelte';
	import InlineMenu from '#lib/modules/prosekit/ui/inline-menu.svelte';
	import DocTitleInput from './doc-title-input.svelte';
	import TableHandle from '#lib/modules/prosekit/ui/table-handle.svelte';

	interface Props {
		editor: Editor;
		/** On mobile the title sits above the editor instead of in the header. */
		title: string;
		isMobile: boolean;
		/** Keep the editor mounted but out of sight (e.g. while a panel replaces it on mobile). */
		hidden?: boolean;
		/**
		 * UI only: false hides the editing chrome (block handle, drop indicator, inline menu)
		 * and shows the mobile title as plain text. The editor itself is made readonly by
		 * its extension (defineExtension(false)).
		 */
		editable?: boolean;
		/** Mobile only: rendered above the title. */
		tags?: Snippet;
		/** Editor zoom in percent. 100 means normal size. */
		zoom?: number;
	}

	let {
		editor,
		title = $bindable(),
		isMobile,
		hidden = false,
		editable = true,
		tags,
		zoom = 100
	}: Props = $props();

	let scroller: HTMLElement | undefined = $state();
	let savedScrollTop = 0;

	// display:none drops the scroll offset, so remember it before hiding and restore it after.
	$effect.pre(() => {
		if (hidden && scroller) savedScrollTop = scroller.scrollTop;
	});
	$effect(() => {
		if (!hidden && scroller) scroller.scrollTop = savedScrollTop;
	});
</script>

<!-- The only scrolling region of the column. `isolate` keeps the block handle below the header/toolbar. -->
<div
	bind:this={scroller}
	class="relative isolate z-0 min-h-0 flex-1 overflow-y-auto overscroll-contain print:block print:overflow-visible"
	class:hidden
>
	<main class="mx-auto flex min-h-full w-full max-w-4xl flex-col px-4 pt-4 pb-16 sm:px-6 print:m-0 print:block print:max-w-none print:p-0!">
		{#if isMobile}
			{#if tags}
				<div class="mb-3">{@render tags()}</div>
			{/if}
			{#if editable}
				<DocTitleInput bind:value={title} class="mb-4 w-full text-3xl font-bold tracking-tight" />
			{:else}
				<h1 class="mb-4 text-3xl font-bold tracking-tight">{title || 'Untitled document'}</h1>
			{/if}
		{/if}

		<div class="relative flex-1 {editable ? 'cursor-text' : ''}">
			{#if !isMobile && !editable && tags}
				<div class="mb-3 pl-2">{@render tags()}</div>
			{/if}
			<div
				{@attach editor.mount}
				data-editor-zoom="true"
				style:--zoom={zoom / 100}
				class="ProseMirror min-h-[20dvh] sm:min-h-[30dvh] {editable
					? 'pl-8 print:pl-0'
					: 'pl-2 print:pl-0'} outline-none [&_span[data-mention=tag]]:text-violet-500 [&_span[data-mention=user]]:text-blue-500"
			></div>

			{#if editable}
				<div class="contents print:hidden">
					<BlockHandle />
					<DropIndicator class="pointer-events-none z-10 bg-blue-500 transition-all" />
					<InlineMenu />
					<TableHandle />
				</div>
			{/if}
		</div>
	</main>
</div>

<style>
	div[data-editor-zoom] {
		zoom: var(--zoom);
	}

	@media print {
		div[data-editor-zoom] {
			zoom: 1;
		}
	}
</style>
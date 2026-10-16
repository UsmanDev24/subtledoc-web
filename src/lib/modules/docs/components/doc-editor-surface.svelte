<script lang="ts">
	import type { Editor } from 'prosekit/core';
	import { DropIndicator } from 'prosekit/svelte/drop-indicator';
	import BlockHandle from '$lib/modules/prosekit/ui/block-handle.svelte';
	import InlineMenu from '$lib/modules/prosekit/ui/inline-menu.svelte';

	interface Props {
		editor: Editor;
		/** On mobile the title sits above the editor instead of in the header. */
		title: string;
		isMobile: boolean;
	}

	let { editor, title = $bindable(), isMobile }: Props = $props();
</script>

<!-- The only scrolling region of the column. `isolate` keeps the block handle below the header/toolbar. -->
<div class="relative isolate z-0 min-h-0 flex-1 overflow-y-auto overscroll-contain">
	<main class="mx-auto flex min-h-full w-full max-w-3xl flex-col px-4 pt-4 pb-16 sm:px-6">
		{#if isMobile}
			<input
				type="text"
				bind:value={title}
				placeholder="Untitled document"
				aria-label="Title"
				class="bare-input mb-4 w-full bg-transparent p-0 text-3xl font-bold tracking-tight placeholder:text-muted-foreground/40"
			/>
		{/if}

		<div class="relative flex-1 cursor-text">
			<div
				{@attach editor.mount}
				class="ProseMirror min-h-[30vh] pl-8 outline-none [&_span[data-mention=tag]]:text-violet-500 [&_span[data-mention=user]]:text-blue-500"
			></div>

			<BlockHandle />
			<DropIndicator class="pointer-events-none z-10 bg-blue-500 transition-all" />
			<InlineMenu />
		</div>
	</main>
</div>

<style>
	/* Borderless input with no focus ring (beats global base styles). */
	.bare-input,
	.bare-input:hover,
	.bare-input:focus,
	.bare-input:focus-visible {
		border: 0;
		outline: none;
		box-shadow: none;
		-webkit-appearance: none;
		appearance: none;
	}
</style>
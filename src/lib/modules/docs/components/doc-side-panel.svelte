<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Button } from '$lib/components/ui/button/index.js';
	import { X } from '@lucide/svelte';

	interface Props {
		title: string;
		onclose?: () => void;
		children: Snippet;
	}

	let { title, onclose, children }: Props = $props();
</script>

<div class="flex h-full min-h-0 flex-col">
	<!-- Same height as the editor's top bar so the two columns line up -->
	<div class="flex h-14 shrink-0 items-center justify-between gap-2 px-4">
		<h2 class="text-sm font-medium">{title}</h2>
		{#if onclose}
			<Button variant="ghost" size="icon" class="h-8 w-8" onclick={onclose}>
				<X class="h-4 w-4" />
				<span class="sr-only">Close panel</span>
			</Button>
		{/if}
	</div>

	<div class="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
		{@render children()}
	</div>
</div>
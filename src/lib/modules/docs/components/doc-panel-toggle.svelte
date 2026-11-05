<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { PanelRight } from '@lucide/svelte';

	interface Props {
		open: boolean;
		/** Shows a small dot while the panel is closed. */
		hasChanges?: boolean;
	}

	let { open = $bindable(), hasChanges = false }: Props = $props();
</script>

<Button
	variant={open ? 'secondary' : 'ghost'}
	size="icon"
	class="relative h-8 w-8 shrink-0"
	onclick={() => (open = !open)}
	aria-pressed={open}
>
	<PanelRight class="h-4 w-4" />
	<span class="sr-only">{open ? 'Hide side panel' : 'Show side panel'}</span>
	{#if hasChanges && !open}
		<span class="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-blue-500"></span>
	{/if}
</Button>

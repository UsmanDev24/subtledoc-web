<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import { PanelRight } from '@lucide/svelte';

	interface Props {
		open: boolean;
	}

	let { open = $bindable() }: Props = $props();
</script>

<Button
	variant={open ? 'secondary' : 'ghost'}
	size="icon"
	class="h-8 w-8 shrink-0"
	onclick={() => (open = !open)}
	aria-pressed={open}
>
	<PanelRight class="h-4 w-4" />
	<span class="sr-only">{open ? 'Hide side panel' : 'Show side panel'}</span>
</Button>
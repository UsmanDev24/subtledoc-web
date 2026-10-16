<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import { Save, LoaderCircle } from '@lucide/svelte';

	interface Props {
		/** Show the spinner and "Saving..." label. */
		saving: boolean;
		disabled?: boolean;
		onclick: () => void;
	}

	let { saving, disabled = false, onclick }: Props = $props();
</script>

<Button size="sm" class="h-8 gap-1.5" {onclick} {disabled}>
	{#if saving}
		<LoaderCircle class="h-4 w-4 animate-spin" />
		Saving...
	{:else}
		<Save class="h-4 w-4" />
		Save
	{/if}
</Button>
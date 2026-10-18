<script lang="ts">
	import { docPanelTabLabels, type DocPanelTab } from './doc-side-content.svelte';

	interface Props {
		tab: DocPanelTab;
		tabs: DocPanelTab[];
	}

	let { tab = $bindable(), tabs }: Props = $props();
</script>

<!-- Segmented control: no borders, so it sits cleanly in the panel header row. -->
<div role="tablist" class="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-muted p-0.5">
	{#each tabs as item (item)}
		<button
			type="button"
			role="tab"
			aria-selected={tab === item}
			class="rounded-md px-3 py-1 text-sm font-medium whitespace-nowrap transition-colors {tab === item
				? 'bg-background text-foreground shadow-sm'
				: 'text-muted-foreground hover:text-foreground'}"
			onclick={() => (tab = item)}
		>
			{docPanelTabLabels[item]}
		</button>
	{/each}
</div>
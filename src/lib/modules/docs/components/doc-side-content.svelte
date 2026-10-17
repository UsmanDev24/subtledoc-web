<script lang="ts" module>
	/** Tabs the side panel can show. New tabs (history, comments) are added here. */
	export type DocPanelTab = 'changes' | 'history';
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		tab: DocPanelTab;
		/** Tabs this page offers. The tab bar is only shown when there is more than one. */
		tabs: DocPanelTab[];
		/** Content of the "changes" tab. Only the active tab is rendered. */
		changes?: Snippet;
		/** Content of the "history" tab. */
		history?: Snippet;
	}

	let { tab = $bindable(), tabs, changes, history }: Props = $props();

	const labels: Record<DocPanelTab, string> = {
		changes: 'Changes',
		history: 'History'
	};
</script>

{#if tabs.length > 1}
	<div role="tablist" class="mb-3 flex gap-1 border-b">
		{#each tabs as item (item)}
			<button
				type="button"
				role="tab"
				aria-selected={tab === item}
				class="-mb-px border-b-2 px-2 pb-2 text-sm {tab === item
					? 'border-foreground font-medium'
					: 'border-transparent text-muted-foreground hover:text-foreground'}"
				onclick={() => (tab = item)}
			>
				{labels[item]}
			</button>
		{/each}
	</div>
{/if}

{#if tab === 'changes'}
	{@render changes?.()}
{:else if tab === 'history'}
	{@render history?.()}
{/if}
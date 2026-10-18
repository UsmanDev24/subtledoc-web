<script lang="ts" module>
	/** Tabs the side panel can show. New tabs (comments, ...) are added here. */
	export type DocPanelTab = 'changes' | 'history';

	export const docPanelTabLabels: Record<DocPanelTab, string> = {
		changes: 'Changes',
		history: 'History'
	};
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		tab: DocPanelTab;
		/** Content of the "changes" tab. Only the active tab is rendered. */
		changes?: Snippet;
		/** Content of the "history" tab. */
		history?: Snippet;
	}

	let { tab, changes, history }: Props = $props();
</script>

{#if tab === 'changes'}
	{@render changes?.()}
{:else if tab === 'history'}
	{@render history?.()}
{/if}
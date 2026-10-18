<script lang="ts" module>
	/** Tabs the side panel can show. New tabs (comments, ...) are added here. */
	export type DocPanelTab = 'changes' | 'history';

	export const docPanelTabs: DocPanelTab[] = ['changes', 'history'];

	export const docPanelTabLabels: Record<DocPanelTab, string> = {
		changes: 'Changes',
		history: 'History'
	};
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		open: boolean;
		/**
		 * 'sidebar' (desktop): an aside on the right with the tabs in its header row.
		 * 'inline' (mobile): just the active content, rendered where the editor was;
		 * the main header's view switcher picks the tab.
		 */
		variant?: 'sidebar' | 'inline';
		tab: DocPanelTab;
		/** Tabs to offer in the sidebar header. */
		tabs?: DocPanelTab[];
		/** Content of the "changes" tab. Only the active tab is rendered. */
		changes?: Snippet;
		/** Content of the "history" tab. */
		history?: Snippet;
	}

	let {
		open,
		variant = 'sidebar',
		tab = $bindable(),
		tabs = docPanelTabs,
		changes,
		history
	}: Props = $props();
</script>

{#snippet content()}
	{#if tab === 'changes'}
		{@render changes?.()}
	{:else if tab === 'history'}
		{@render history?.()}
	{/if}
{/snippet}

{#if open}
	{#if variant === 'inline'}
		<div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
			{@render content()}
		</div>
	{:else}
		<!-- Opened and closed from the toggle in the main header. -->
		<aside class="w-[clamp(320px,33%,440px)] shrink-0 border-l bg-background">
			<div class="flex h-full min-h-0 flex-col">
				<!-- Same height as the editor's top bar so the two columns line up -->
				<div class="flex h-14 shrink-0 items-center px-4">
					<!-- Segmented control: no borders, so it sits cleanly in the header row. -->
					<div
						role="tablist"
						class="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg bg-muted p-0.5"
					>
						{#each tabs as item (item)}
							<button
								type="button"
								role="tab"
								aria-selected={tab === item}
								class="rounded-md px-3 py-1 text-sm font-medium whitespace-nowrap transition-colors {tab ===
								item
									? 'bg-background text-foreground shadow-sm'
									: 'text-muted-foreground hover:text-foreground'}"
								onclick={() => (tab = item)}
							>
								{docPanelTabLabels[item]}
							</button>
						{/each}
					</div>
				</div>

				<div class="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
					{@render content()}
				</div>
			</div>
		</aside>
	{/if}
{/if}
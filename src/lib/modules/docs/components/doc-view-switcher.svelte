<script lang="ts" module>
	import type { DocPanelTab } from './doc-panel.svelte';

	/** The editor (editing or viewing), or one of the panel tabs. */
	export type DocView = 'edit' | 'view' | DocPanelTab;
</script>

<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Pencil, Eye, Diff, History, ChevronDown, Check } from '@lucide/svelte';

	interface Props {
		view: DocView;
		/** Views to offer, in order. */
		views?: DocView[];
		onselect: (view: DocView) => void;
	}

	let { view, views = ['edit', 'view', 'changes', 'history'], onselect }: Props = $props();

	const options = {
		edit: { label: 'Editing', icon: Pencil },
		view: { label: 'Viewing', icon: Eye },
		changes: { label: 'Changes', icon: Diff },
		history: { label: 'History', icon: History }
	};

	const CurrentIcon = $derived(options[view].icon);
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="sm" class="h-9 max-w-full gap-1.5 px-2.5">
				<CurrentIcon class="h-4 w-4 shrink-0" />
				<span class="truncate text-sm font-medium">{options[view].label}</span>
				<ChevronDown class="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
				<span class="sr-only">Switch view</span>
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="w-48">
		{#each views as item (item)}
			{@const ItemIcon = options[item].icon}
			<DropdownMenu.Item class="gap-2" onclick={() => onselect(item)}>
				<ItemIcon class="h-4 w-4" />
				{options[item].label}
				{#if view === item}
					<Check class="ml-auto h-4 w-4" />
				{/if}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>
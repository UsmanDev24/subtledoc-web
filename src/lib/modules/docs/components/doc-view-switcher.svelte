<script lang="ts" module>
	import type { DocPanelTab } from './doc-panel.svelte';

	/** What the mobile screen is showing: the editor, or one of the panel tabs. */
	export type DocView = 'edit' | DocPanelTab;
</script>

<script lang="ts">
	import { Button } from '$lib/components/ui/button/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import { Pencil, FileText, Diff, History, ChevronDown, Check } from '@lucide/svelte';

	interface Props {
		view: DocView;
		/** Shows a dot while there are unsaved edits. */
		hasChanges?: boolean;
		/** Views to offer, in order. */
		views?: DocView[];
		/** false = a readonly document: "Viewing" / "Document" instead of "Editing" / "Edit". */
		editable?: boolean;
		onselect: (view: DocView) => void;
	}

	let {
		view,
		hasChanges = false,
		views = ['edit', 'changes', 'history'],
		editable = true,
		onselect
	}: Props = $props();

	/** Label on the pill: says where you are. */
	function stateLabel(v: DocView) {
		if (v === 'edit') return editable ? 'Editing' : 'Viewing';
		return v === 'changes' ? 'Changes' : 'History';
	}

	/** Label in the menu: says where you can go. */
	function itemLabel(v: DocView) {
		if (v === 'edit') return editable ? 'Edit' : 'Document';
		return v === 'changes' ? 'Changes' : 'History';
	}

	function iconOf(v: DocView) {
		if (v === 'edit') return editable ? Pencil : FileText;
		return v === 'changes' ? Diff : History;
	}

	const CurrentIcon = $derived(iconOf(view));
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="sm" class="h-9 max-w-full gap-1.5 px-2.5">
				<CurrentIcon class="h-4 w-4 shrink-0" />
				<span class="truncate text-sm font-medium">{stateLabel(view)}</span>
				{#if hasChanges && view === 'edit'}
					<span class="h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500"></span>
				{/if}
				<ChevronDown class="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
				<span class="sr-only">Switch view</span>
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="w-48">
		{#each views as item (item)}
			{@const ItemIcon = iconOf(item)}
			<DropdownMenu.Item class="gap-2" onclick={() => onselect(item)}>
				<ItemIcon class="h-4 w-4" />
				{itemLabel(item)}
				{#if item === 'changes' && hasChanges}
					<span class="h-1.5 w-1.5 rounded-full bg-blue-500"></span>
				{/if}
				{#if view === item}
					<Check class="ml-auto h-4 w-4" />
				{/if}
			</DropdownMenu.Item>
		{/each}
	</DropdownMenu.Content>
</DropdownMenu.Root>

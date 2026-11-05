<script lang="ts">
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Save, LoaderCircle, ChevronDown, MessageSquarePlus, SaveOff } from '@lucide/svelte';

	interface Props {
		/** Show the spinner and "Saving..." label. */
		saving: boolean;
		disabled?: boolean;
		onclick: () => void;
		/** Provide both to attach the "more save options" arrow to Save (desktop). */
		onsaveWithRemark?: () => void;
		onsaveWithoutSnapshot?: () => void;
	}

	let {
		saving,
		disabled = false,
		onclick,
		onsaveWithRemark,
		onsaveWithoutSnapshot
	}: Props = $props();

	const hasMore = $derived(!!onsaveWithRemark && !!onsaveWithoutSnapshot);
</script>

<!-- Button group: Save and the arrow share one rounded shape, split by a thin divider. -->
<div class="inline-flex items-center">
	<Button size="sm" class="h-8 gap-1.5 {hasMore ? 'rounded-r-none' : ''}" {onclick} {disabled}>
		{#if saving}
			<LoaderCircle class="h-4 w-4 animate-spin" />
			Saving...
		{:else}
			<Save class="h-4 w-4" />
			Save
		{/if}
	</Button>

	{#if hasMore}
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						size="icon"
						class="h-8 w-8 shrink-0 rounded-l-none border-l border-primary-foreground/30"
						{disabled}
					>
						<ChevronDown class="h-4 w-4" />
						<span class="sr-only">More save options</span>
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-52">
				<DropdownMenu.Item class="gap-2" onclick={onsaveWithRemark}>
					<MessageSquarePlus class="h-4 w-4" />
					Save with remark…
				</DropdownMenu.Item>
				<DropdownMenu.Item class="gap-2" onclick={onsaveWithoutSnapshot}>
					<SaveOff class="h-4 w-4" />
					Save without snapshot
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{/if}
</div>
